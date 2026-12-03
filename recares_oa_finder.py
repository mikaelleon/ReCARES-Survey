#!/usr/bin/env python3
"""
ReCARES open-access literature finder.

Searches OpenAlex for open-access studies per keyword, falls back to Unpaywall
for missing links, filters out excluded topics, and writes:
  - recares_oa_studies.csv   (UTF-8 with BOM, opens cleanly in Excel)
  - recares_oa_studies.md    (same list, grouped by keyword)
  - excluded.csv             (papers dropped by the topic filter, for checking)

It does NOT download PDFs, does NOT scrape Google Scholar, and does NOT read or
modify any other project file. Output files are written next to this script.

Usage:
    python recares_oa_finder.py
    EMAIL=you@example.com python recares_oa_finder.py      (bash)
    $env:EMAIL = "you@example.com"; python recares_oa_finder.py   (PowerShell)

Requires: requests
"""

import csv
import os
import re
import sys
import time
from pathlib import Path

import requests

# ----------------------------------------------------------------------------
# Settings
# ----------------------------------------------------------------------------

# Contact email for OpenAlex's polite pool and Unpaywall. The EMAIL environment
# variable overrides the default below.
EMAIL = os.environ.get("EMAIL", "2221611@ub.edu.ph")

KEYWORDS = [
    "web accessibility e-government",
    "WCAG compliance government websites",
    "persons with disabilities digital services",
    "accessible design inclusive web applications",
    "digital identity verification disability",
    "Philippines e-government accessibility",
    "homeowners association digital services",
    "delegated access proxy authorization online services",
    "complaint categorization topic modeling",
    "service request ticketing system usability",
    "System Usability Scale evaluation web application",
    "ISO/IEC 25010 software quality evaluation",
]

YEAR_FROM = 2017
YEAR_TO = 2026
CAP_PER_KEYWORD = 25        # kept papers per keyword (after dedupe + exclusion)
PER_PAGE = 40               # buffer so dedupe/exclusion can still fill the cap
MAX_PAGES = 3               # safety limit on extra pages per keyword

REQUEST_DELAY = 0.5         # seconds between API calls
MAX_RETRIES = 3             # retries on 429 / 5xx / network errors
BACKOFF_BASE = 1.0          # 1s, 2s, 4s ...
TIMEOUT = 30

OPENALEX_URL = "https://api.openalex.org/works"
UNPAYWALL_URL = "https://api.unpaywall.org/v2/"

# Topic filter: papers whose title or abstract match any of these terms
# (case-insensitive, whole-word) are dropped and logged to excluded.csv.
EXCLUDE_TERMS = [
    "violence against women",
    "VAWC",
    "domestic violence",
    "intimate partner violence",
    "gender-based violence",
    "child abuse",
    "abuse",
]

OUT_DIR = Path(__file__).resolve().parent
CSV_PATH = OUT_DIR / "recares_oa_studies.csv"
MD_PATH = OUT_DIR / "recares_oa_studies.md"
EXCLUDED_PATH = OUT_DIR / "excluded.csv"

CSV_COLUMNS = [
    "keyword", "title", "year", "authors", "journal",
    "DOI", "PDF link", "OA status", "citation count",
]
EXCLUDED_COLUMNS = [
    "keyword", "title", "year", "DOI", "matched term", "found in", "link",
]

SELECT_FIELDS = ",".join([
    "id", "doi", "title", "publication_year", "authorships",
    "primary_location", "best_oa_location", "open_access",
    "cited_by_count", "abstract_inverted_index",
])

# "gender-based violence" also matches "gender based violence".
_EXCLUDE_PATTERN = re.compile(
    r"\b(?:"
    + "|".join(
        re.escape(t).replace(r"\-", r"[-\s]")
        for t in sorted(EXCLUDE_TERMS, key=len, reverse=True)
    )
    + r")\b",
    re.IGNORECASE,
)

session = requests.Session()
session.headers.update({"User-Agent": f"recares-oa-finder (mailto:{EMAIL})"})


# ----------------------------------------------------------------------------
# HTTP with retry + delay
# ----------------------------------------------------------------------------

def get_json(url, params=None):
    """GET url, return parsed JSON or None. Retries on 429/5xx/network errors.
    A 404 returns None immediately (e.g. DOI unknown to Unpaywall)."""
    last_err = None
    for attempt in range(MAX_RETRIES + 1):
        try:
            resp = session.get(url, params=params, timeout=TIMEOUT)
            if resp.status_code == 404:
                time.sleep(REQUEST_DELAY)
                return None
            if resp.status_code == 429 or resp.status_code >= 500:
                last_err = f"HTTP {resp.status_code}"
                retry_after = resp.headers.get("Retry-After")
                wait = (
                    float(retry_after)
                    if retry_after and retry_after.isdigit()
                    else BACKOFF_BASE * (2 ** attempt)
                )
            else:
                resp.raise_for_status()
                data = resp.json()
                time.sleep(REQUEST_DELAY)
                return data
        except (requests.RequestException, ValueError) as exc:
            last_err = str(exc)
            wait = BACKOFF_BASE * (2 ** attempt)
        if attempt < MAX_RETRIES:
            time.sleep(wait)
    print(f"  ! giving up on {url} ({last_err})")
    time.sleep(REQUEST_DELAY)
    return None


# ----------------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------------

def normalize_doi(doi):
    if not doi:
        return ""
    doi = doi.strip().lower()
    for prefix in ("https://doi.org/", "http://doi.org/", "https://dx.doi.org/", "doi:"):
        if doi.startswith(prefix):
            doi = doi[len(prefix):]
    return doi


def clean(text):
    return re.sub(r"\s+", " ", text or "").strip()


def rebuild_abstract(inverted):
    if not inverted:
        return ""
    positions = {}
    for word, idxs in inverted.items():
        for i in idxs:
            positions[i] = word
    return " ".join(positions[i] for i in sorted(positions))


def find_excluded_term(title, abstract):
    """Return (matched_term, 'title'|'abstract') or None."""
    m = _EXCLUDE_PATTERN.search(title or "")
    if m:
        return m.group(0), "title"
    m = _EXCLUDE_PATTERN.search(abstract or "")
    if m:
        return m.group(0), "abstract"
    return None


def looks_like_pdf(url):
    return bool(url) and url.lower().split("?")[0].endswith(".pdf")


def pick_link_from_openalex(work):
    """Return (url, kind) where kind is 'pdf', 'landing' or ''."""
    best = work.get("best_oa_location") or {}
    oa = work.get("open_access") or {}
    pdf = best.get("pdf_url")
    if pdf:
        return pdf, "pdf"
    url = oa.get("oa_url") or best.get("landing_page_url")
    if url:
        return url, ("pdf" if looks_like_pdf(url) else "landing")
    return "", ""


def unpaywall_link(doi):
    """Fallback lookup by DOI. Returns (url, kind)."""
    if not doi:
        return "", ""
    data = get_json(UNPAYWALL_URL + doi, params={"email": EMAIL})
    if not data:
        return "", ""
    best = data.get("best_oa_location") or {}
    if best.get("url_for_pdf"):
        return best["url_for_pdf"], "pdf"
    if best.get("url"):
        return best["url"], ("pdf" if looks_like_pdf(best["url"]) else "landing")
    return "", ""


def work_to_record(keyword, work):
    title = clean(work.get("title")) or "(untitled)"
    abstract = rebuild_abstract(work.get("abstract_inverted_index"))
    authors = "; ".join(
        (a.get("author") or {}).get("display_name", "")
        for a in (work.get("authorships") or [])
        if (a.get("author") or {}).get("display_name")
    )
    source = ((work.get("primary_location") or {}).get("source") or {})
    doi = normalize_doi(work.get("doi"))
    url, kind = pick_link_from_openalex(work)
    return {
        "keyword": keyword,
        "title": title,
        "abstract": abstract,
        "year": work.get("publication_year") or "",
        "authors": authors,
        "journal": clean(source.get("display_name")),
        "doi": doi,
        "url": url,
        "kind": kind,
        "oa_status": (work.get("open_access") or {}).get("oa_status", ""),
        "cited": work.get("cited_by_count", 0),
        "key": doi or work.get("id", ""),
    }


# ----------------------------------------------------------------------------
# Main search
# ----------------------------------------------------------------------------

def search_keyword(keyword, seen):
    """Return (kept, excluded) lists for one keyword. `seen` is a shared set of
    dedupe keys (DOI, or OpenAlex ID when there is no DOI)."""
    kept, excluded = [], []
    for page in range(1, MAX_PAGES + 1):
        params = {
            "search": keyword,
            "filter": (
                "open_access.is_oa:true,"
                f"from_publication_date:{YEAR_FROM}-01-01,"
                f"to_publication_date:{YEAR_TO}-12-31"
            ),
            "sort": "relevance_score:desc,publication_year:desc",
            "per-page": PER_PAGE,
            "page": page,
            "select": SELECT_FIELDS,
            "mailto": EMAIL,
        }
        data = get_json(OPENALEX_URL, params)
        results = (data or {}).get("results") or []
        if not results:
            break
        for work in results:
            if len(kept) >= CAP_PER_KEYWORD:
                break
            rec = work_to_record(keyword, work)
            if not rec["key"] or rec["key"] in seen:
                continue
            seen.add(rec["key"])

            hit = find_excluded_term(rec["title"], rec["abstract"])
            if hit:
                rec["matched"], rec["found_in"] = hit
                excluded.append(rec)
                continue

            if not rec["url"]:
                rec["url"], rec["kind"] = unpaywall_link(rec["doi"])
            kept.append(rec)
        if len(kept) >= CAP_PER_KEYWORD or len(results) < PER_PAGE:
            break
    return kept, excluded


# ----------------------------------------------------------------------------
# Output
# ----------------------------------------------------------------------------

def md_escape(text):
    return text.replace("[", "\\[").replace("]", "\\]")


def short_authors(authors):
    names = [a for a in authors.split("; ") if a]
    if len(names) > 3:
        return "; ".join(names[:3]) + " et al."
    return "; ".join(names)


def write_csv(records):
    with open(CSV_PATH, "w", newline="", encoding="utf-8-sig") as fh:
        writer = csv.writer(fh)
        writer.writerow(CSV_COLUMNS)
        for r in records:
            writer.writerow([
                r["keyword"], r["title"], r["year"], r["authors"], r["journal"],
                f"https://doi.org/{r['doi']}" if r["doi"] else "",
                r["url"], r["oa_status"], r["cited"],
            ])


def write_excluded(excluded):
    with open(EXCLUDED_PATH, "w", newline="", encoding="utf-8-sig") as fh:
        writer = csv.writer(fh)
        writer.writerow(EXCLUDED_COLUMNS)
        for r in excluded:
            writer.writerow([
                r["keyword"], r["title"], r["year"],
                f"https://doi.org/{r['doi']}" if r["doi"] else "",
                r["matched"], r["found_in"], r["url"],
            ])


def write_markdown(records):
    by_keyword = {}
    for r in records:
        by_keyword.setdefault(r["keyword"], []).append(r)

    lines = [
        "# ReCARES open-access literature list",
        "",
        f"Source: OpenAlex (+ Unpaywall fallback). Years {YEAR_FROM}-{YEAR_TO}. "
        "Open access only. Links are not downloaded; open and save each manually.",
        "",
    ]
    for keyword in KEYWORDS:
        items = by_keyword.get(keyword, [])
        lines += [f"## {keyword}", "", f"{len(items)} papers", ""]
        for i, r in enumerate(items, 1):
            title = md_escape(r["title"])
            if r["url"]:
                tag = "PDF" if r["kind"] == "pdf" else "landing page"
                head = f"[{title}]({r['url']}) ({tag})"
            else:
                head = f"{title} (no link found)"
            meta = ", ".join(
                p for p in (short_authors(r["authors"]), r["journal"], str(r["year"])) if p
            )
            extras = []
            if r["doi"]:
                extras.append(f"DOI: https://doi.org/{r['doi']}")
            if r["oa_status"]:
                extras.append(f"OA: {r['oa_status']}")
            extras.append(f"cited by {r['cited']}")
            lines.append(f"{i}. {head}  ")
            lines.append(f"   {meta}  ")
            lines.append(f"   {' | '.join(extras)}")
            lines.append("")
    MD_PATH.write_text("\n".join(lines), encoding="utf-8")


# ----------------------------------------------------------------------------

def main():
    try:
        sys.stdout.reconfigure(errors="replace")
    except Exception:
        pass

    print(f"Using contact email: {EMAIL}")
    seen = set()
    all_kept, all_excluded = [], []

    for n, keyword in enumerate(KEYWORDS, 1):
        print(f"[{n}/{len(KEYWORDS)}] {keyword}")
        kept, excluded = search_keyword(keyword, seen)
        print(f"  kept {len(kept)}, excluded {len(excluded)}")
        all_kept.extend(kept)
        all_excluded.extend(excluded)

    write_csv(all_kept)
    write_markdown(all_kept)
    write_excluded(all_excluded)

    pdf = sum(1 for r in all_kept if r["kind"] == "pdf")
    landing = sum(1 for r in all_kept if r["kind"] == "landing")
    none = sum(1 for r in all_kept if not r["url"])

    print()
    print("Summary")
    print(f"  Total papers:            {len(all_kept)}")
    print(f"  Direct PDF link:         {pdf}")
    print(f"  Landing page only:       {landing}")
    print(f"  No link found:           {none}")
    print(f"  Dropped by topic filter: {len(all_excluded)}  (see {EXCLUDED_PATH.name})")
    print()
    print(f"Wrote {CSV_PATH.name}, {MD_PATH.name}, {EXCLUDED_PATH.name} in {OUT_DIR}")


if __name__ == "__main__":
    main()
