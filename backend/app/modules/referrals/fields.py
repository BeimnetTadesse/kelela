"""Field allow-list (FR-38, FR-47). The payload is built ONLY from these keys.

No free text, no images, no third-party names, no narrative, no precise location. Every value
is either an enumerated choice or a short constrained string. Unknown keys are rejected.
"""
import re

CONSENT_TEXT_VERSION = "2026-12-v1"
PURPOSE = "contact_request"

CONTACT_METHODS = ("phone_call", "sms", "in_person")
WINDOWS = ("morning", "afternoon", "evening", "any_time")
LANGS = ("en", "am", "om", "ti")

# key -> kind ("enum", options) | ("alias",) | ("detail",) | ("region",)
BASE: dict[str, tuple] = {
    "contact_method": ("enum", CONTACT_METHODS),
    "contact_window": ("enum", WINDOWS),
    "contact_detail": ("detail",),
    "language": ("enum", LANGS),
    "region": ("region",),
    "alias": ("alias",),
}
EXTRA: dict[str, dict[str, tuple]] = {
    "osc": {"pre_arrival_window": ("enum", ("today", "within_few_days", "unsure"))},
    "legal_aid": {"case_type": ("enum", ("family", "violence", "property", "other"))},
    "counselling": {"appointment_slot": ("enum", ("weekday_morning", "weekday_afternoon", "evening", "weekend"))},
}
REQUIRED = ("contact_method", "contact_window")
DETAIL_RE = re.compile(r"^[0-9+ ]{5,20}$")
ALIAS_RE = re.compile(r"^[A-Za-zሀ-፿' -]{1,40}$")


def allowed_fields(category: str) -> dict[str, tuple]:
    return {**BASE, **EXTRA.get(category, {})}


def validate_field_keys(category: str, keys: list[str]) -> bool:
    allowed = allowed_fields(category)
    return (len(set(keys)) == len(keys) and all(k in allowed for k in keys)
            and all(r in keys for r in REQUIRED))


def validate_payload(category: str, payload: dict, consented: list[str], regions: set[str],
                     safe_contact: list[str]) -> bool:
    """True only if the payload has exactly the consented keys, each with a valid value."""
    allowed = allowed_fields(category)
    if set(payload) != set(consented) or not set(payload) <= set(allowed):
        return False
    for k, v in payload.items():
        kind = allowed[k]
        if not isinstance(v, str):
            return False
        if kind[0] == "enum" and v not in kind[1]:
            return False
        if kind[0] == "region" and v not in regions:
            return False
        if kind[0] == "alias" and not ALIAS_RE.match(v):
            return False
        if kind[0] == "detail" and not DETAIL_RE.match(v):
            return False
    method = payload.get("contact_method")
    if method not in safe_contact:
        return False  # the service must actually support that way of being reached
    if method in ("phone_call", "sms") and "contact_detail" not in payload:
        return False
    if method == "in_person" and "contact_detail" in payload:
        return False
    return True
