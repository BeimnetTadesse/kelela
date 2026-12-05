"""Text extraction that keeps page numbers. PDF uses poppler's `pdftotext` (handles Ethiopic text),
DOCX uses python-docx, TXT and CSV are read directly."""
import csv
import re
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path


@dataclass
class Page:
    number: int
    text: str


def clean(text: str) -> str:
    """Fix extraction artefacts without changing meaning: join words hyphenated across lines, drop
    form feeds and lone page numbers, collapse runs of blank lines and spaces."""
    t = text.replace("\f", "\n").replace("­", "")
    t = re.sub(r"(\w)-\n(\w)", r"\1\2", t)
    t = "\n".join(l for l in (ln.rstrip() for ln in t.split("\n")) if not re.fullmatch(r"\s*\d{1,3}\s*", l))
    t = re.sub(r"[ \t]+", " ", t)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def pdf_pages(path: Path) -> list[Page]:
    if not shutil.which("pdftotext") or not shutil.which("pdfinfo"):
        raise RuntimeError("poppler (pdftotext) is required to read PDFs. Windows: install poppler and add it to PATH.")
    info = subprocess.run(["pdfinfo", str(path)], capture_output=True, text=True, check=True).stdout
    n = int(re.search(r"Pages:\s+(\d+)", info).group(1))
    out = []
    for i in range(1, n + 1):
        t = subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), str(path), "-"], capture_output=True, text=True, check=True).stdout
        t = clean(t)
        if t:
            out.append(Page(i, t))
    return out


def extract(path: Path) -> list[Page]:
    ext = path.suffix.lower()
    if ext == ".pdf":
        pages = pdf_pages(path)
    elif ext == ".docx":
        from docx import Document

        paras = [p.text for p in Document(str(path)).paragraphs if p.text.strip()]
        pages = [Page(1, clean("\n\n".join(paras)))]
    elif ext in (".txt", ".md"):
        pages = [Page(1, clean(path.read_text(encoding="utf-8")))]
    elif ext == ".csv":
        with path.open(newline="", encoding="utf-8") as fh:
            rows = ["; ".join(f"{k}: {v}" for k, v in r.items() if v) for r in csv.DictReader(fh)]
        pages = [Page(1, "\n\n".join(rows))]
    else:
        raise ValueError(f"unsupported file type {ext!r} (use PDF, DOCX, TXT or CSV)")
    if not pages or not any(p.text for p in pages):
        raise ValueError("no text could be extracted (scanned image PDF? it needs OCR first)")
    return pages
