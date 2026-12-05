"""Semantic-section chunking: split at headings and paragraphs, never mid-sentence, pack to a token
budget (~650, between 500 and 800) with ~100 tokens of overlap carried across a split inside one section."""
import re
from dataclasses import dataclass

from app.modules.rag.extract import Page

TARGET, HARD_MAX, OVERLAP = 650, 800, 100
_ETH = re.compile(r"[ሀ-፿]")
_SENT = re.compile(r"(?<=[.!?።፧])\s+")
_HEAD = re.compile(r"^(?:(?:chapter|section|part|annex|article)\b.*|\d+(?:\.\d+)*[.)]?\s+\S.*|[A-Z][A-Z0-9 ,:&'/()-]{3,})$", re.I)


@dataclass
class Chunk:
    content: str
    page: int
    section: str | None
    tokens: int


def est_tokens(t: str) -> int:
    """Cheap estimate (no tokenizer download): Latin ~ 1.3 tokens/word, Ethiopic ~ 1 token per 2 letters."""
    eth = len(_ETH.findall(t))
    words = len(re.sub(r"[ሀ-፿]+", " ", t).split())
    return int(words * 1.3 + eth / 2) + 1


def _is_heading(line: str) -> bool:
    s = line.strip()
    return 3 <= len(s) <= 100 and not s.endswith((".", ",", ";", "።")) and bool(_HEAD.match(s) or (len(s.split()) <= 8 and s.isupper()))


def _units(text: str) -> list[tuple[str, bool]]:
    """(text, is_heading) pieces: headings alone, paragraphs split into sentences if over the hard max."""
    out: list[tuple[str, bool]] = []
    for para in re.split(r"\n\s*\n", text):
        para = para.strip()
        if not para:
            continue
        lines = para.split("\n")
        if len(lines) == 1 and _is_heading(para):
            out.append((para, True))
            continue
        body = " ".join(l.strip() for l in lines)
        if est_tokens(body) <= HARD_MAX:
            out.append((body, False))
        else:
            out.extend((s, False) for s in _SENT.split(body) if s.strip())
    return out


def chunk_pages(pages: list[Page]) -> list[Chunk]:
    chunks: list[Chunk] = []
    section: str | None = None
    buf: list[str] = []
    buf_tok = 0
    buf_page = pages[0].number if pages else 1
    buf_section: str | None = None

    def flush(carry: bool) -> None:
        nonlocal buf, buf_tok
        if not buf:
            return
        text = " ".join(buf).strip()
        chunks.append(Chunk(text, buf_page, buf_section, est_tokens(text)))
        if carry:  # overlap: last sentences of this chunk start the next one
            keep: list[str] = []
            t = 0
            for s in reversed(buf):
                if t + est_tokens(s) > OVERLAP:
                    break
                keep.insert(0, s)
                t += est_tokens(s)
            buf, buf_tok = keep, t
        else:
            buf, buf_tok = [], 0

    for page in pages:
        for text, heading in _units(page.text):
            if heading:
                flush(False)
                section = text
                continue
            tk = est_tokens(text)
            if not buf:
                buf_page, buf_section = page.number, section
            if buf_tok + tk > TARGET and buf_tok > 0:
                flush(True)
                if not buf:
                    buf_page, buf_section = page.number, section
            buf.append(text)
            buf_tok += tk
    flush(False)
    # fold a tiny tail (<120 tokens) into the previous chunk of the same section
    merged: list[Chunk] = []
    for c in chunks:
        if merged and c.tokens < 120 and merged[-1].section == c.section and merged[-1].tokens + c.tokens <= HARD_MAX:
            p = merged[-1]
            merged[-1] = Chunk(p.content + " " + c.content, p.page, p.section, p.tokens + c.tokens)
        else:
            merged.append(c)
    return merged
