"""Server-side Gemini calls through the official Google Gen AI SDK. The key is read from the
environment only. Nothing here logs prompts, questions or answers."""
import math

from app.core.config import settings


class GeminiError(Exception):
    """Raised for anything that stops a call; `code` is safe to show: unavailable | rate_limited | timeout | not_configured | bad_response."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


_clients: dict[str, object] = {}


def _get(key: str | None = None):
    key = key or settings.gemini_api_key
    if not key or not settings.gemini_chat_model:
        raise GeminiError("not_configured")
    if key not in _clients:
        from google import genai
        from google.genai import types

        _clients[key] = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=settings.gemini_timeout_seconds * 1000))
    return _clients[key]


def configured() -> bool:
    return bool(settings.gemini_api_key and settings.gemini_chat_model)


def _wrap(exc: Exception) -> GeminiError:
    status = getattr(exc, "code", None) or getattr(exc, "status_code", None)
    name = type(exc).__name__.lower()
    if status == 429:
        # A per-DAY quota will not recover by waiting a minute: report it separately so nothing retries in a loop.
        return GeminiError("quota_exhausted" if "per day" in str(exc).lower() else "rate_limited")
    if "timeout" in name or status == 504:
        return GeminiError("timeout")
    return GeminiError("unavailable")


def _unit(v: list[float]) -> list[float]:
    n = math.sqrt(sum(x * x for x in v)) or 1.0
    return [x / n for x in v]


def _keys(first: str | None = None) -> list[str]:
    ks = [k for k in (first or settings.gemini_api_key, settings.gemini_api_key_2) if k]
    return list(dict.fromkeys(ks))


def _with_failover(call, first: str | None = None):
    """Run call(client); if a key's quota is used up, try the next configured key. Other errors are not retried."""
    import time

    last: GeminiError | None = None
    for k in _keys(first) or [None]:
        for attempt in range(3):  # temporary overload (503) and timeouts: wait briefly and retry the same key
            try:
                return call(_get(k))
            except GeminiError as e:
                last = e
                if e.code in ("unavailable", "timeout") and attempt < 2:
                    time.sleep(3 * (attempt + 1))
                    continue
                if e.code not in ("quota_exhausted", "rate_limited"):
                    raise
                break
    raise last or GeminiError("not_configured")


def embed_for_ingest(texts: list[str], task: str) -> list[list[float]]:
    """Same model and dimension as embed(), but with the separate ingestion key when one is set."""
    return embed(texts, task, key=settings.gemini_ingest_api_key or None)


def embed(texts: list[str], task: str, key: str | None = None) -> list[list[float]]:
    """task: RETRIEVAL_DOCUMENT for chunks, RETRIEVAL_QUERY for questions. One Content per text:
    gemini-embedding-2 merges a plain list of strings into ONE embedding."""
    from google.genai import types

    if not texts:
        return []
    def call(client):
        try:
            return client.models.embed_content(
                model=settings.gemini_embedding_model,
                contents=[types.Content(parts=[types.Part(text=t)]) for t in texts],
                config=types.EmbedContentConfig(output_dimensionality=settings.gemini_embedding_dimension, task_type=task))
        except Exception as exc:  # noqa: BLE001
            raise _wrap(exc) from exc

    r = _with_failover(call, key)
    out = [_unit(list(e.values)) for e in (r.embeddings or [])]
    if len(out) != len(texts) or any(len(v) != settings.gemini_embedding_dimension for v in out):
        raise GeminiError("bad_response")
    return out


def generate(system: str, prompt: str) -> str:
    from google.genai import types

    def call(client):
        try:
            return client.models.generate_content(
                model=settings.gemini_chat_model, contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system, temperature=0.2, max_output_tokens=2500,
                    thinking_config=types.ThinkingConfig(thinking_level="minimal")))  # thinking tokens count against the cap
        except Exception as exc:  # noqa: BLE001
            raise _wrap(exc) from exc

    r = _with_failover(call)
    text = (r.text or "").strip()
    reason = str(getattr(r.candidates[0], "finish_reason", "")) if r.candidates else ""
    if not text or "STOP" not in reason:  # never show an answer that was cut off or blocked
        raise GeminiError("bad_response")
    return text


def transcribe(audio: bytes, mime: str, language: str) -> str:
    """Speech to text with Gemini. Output is only the words spoken; the person reviews it before it is used."""
    from google.genai import types

    hint = {"am": "The speech is Amharic.", "en": "The speech is English."}.get(language, "The speech is Amharic or English, possibly mixed.")
    def call(client):
        try:
            return client.models.generate_content(
                model=settings.gemini_chat_model,
                contents=[types.Part.from_bytes(data=audio, mime_type=mime),
                          f"Transcribe this recording exactly as spoken, in its own script (Amharic in Ethiopic script). {hint} Output only the transcript, nothing else. If you cannot hear speech, output nothing."],
                config=types.GenerateContentConfig(temperature=0.0, max_output_tokens=800, thinking_config=types.ThinkingConfig(thinking_level="minimal")))
        except Exception as exc:  # noqa: BLE001
            raise _wrap(exc) from exc

    r = _with_failover(call)
    return (r.text or "").strip()


def speak(text: str) -> bytes:
    """Text to speech (WAV). Used when a device has no voice for the language. Nothing is stored or logged."""
    import base64
    import json
    import urllib.error
    import urllib.request

    keys = _keys()
    if not keys:
        raise GeminiError("not_configured")
    body = json.dumps({"model": settings.gemini_tts_model,
                       "input": [{"type": "user_input", "content": [{"type": "text", "text": text}]}],
                       "response_format": {"type": "audio"},
                       "generation_config": {"speech_config": [{"voice": settings.gemini_tts_voice}]}}).encode()
    last = GeminiError("unavailable")
    for key in keys:  # a second key is tried when the first is out of quota
        req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions", data=body,
                                     headers={"x-goog-api-key": key, "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                reply = json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise GeminiError("unavailable") from e
            last = GeminiError("rate_limited")
            continue
        except (OSError, ValueError) as e:
            raise GeminiError("unavailable") from e
        audio = [c for s in reply.get("steps", []) for c in (s.get("content") or []) if c.get("type") == "audio"]
        if not audio:
            raise GeminiError("bad_response")
        return base64.b64decode(audio[-1]["data"])
    raise last
