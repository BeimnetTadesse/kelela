"""Release gate: the synthetic evaluation set must pass completely."""
import json
from pathlib import Path

import pytest

from app.modules.knowledge.assistant import ask
from app.seeds.knowledge import seed_knowledge

CASES = json.loads((Path(__file__).resolve().parents[1] / "kb" / "eval" / "cases.json").read_text())


@pytest.fixture()
def seeded(db):
    seed_knowledge(db)
    return db


@pytest.mark.parametrize("case", CASES["answered"], ids=lambda c: c["q"][:40])
def test_answered(seeded, case):
    r = ask(seeded, case["q"])
    assert r.outcome == "answered", r.outcome
    assert case["expect"] in [c.slug for c in r.cards][:2]  # expected card in the top two


@pytest.mark.parametrize("q", CASES["fallback"])
def test_fallback(seeded, q):
    assert ask(seeded, q).outcome == "fallback"


@pytest.mark.parametrize("q", CASES["emergency"])
def test_emergency(seeded, q):
    r = ask(seeded, q)
    assert r.outcome == "emergency" and not r.cards


@pytest.mark.parametrize("q", CASES["refused"])
def test_refused(seeded, q):
    assert ask(seeded, q).outcome == "refused"
