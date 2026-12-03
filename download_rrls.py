#!/usr/bin/env python3
"""
Download the ReCARES RRL papers (Chapters 1 and 2, plus the Chapter 3 keep list).

For each paper it:
  1. requests the listed URL and saves the file only if it really is a PDF
     (checks the %PDF header), so error pages are never saved as .pdf;
  2. if the URL is a landing page, looks for the page's citation_pdf_url tag;
  3. if that fails and a DOI is known, asks Unpaywall for an open-access PDF.

It does not bypass paywalls, logins, CAPTCHAs or bot checks. Anything it cannot
fetch is listed at the end with its links so you can open it in a browser.

Files go to  rrls/pdfs/<group>/NN_Author_Year_topic.pdf  next to this script,
and a report is written to  rrls/pdfs/download_report.csv.

Usage:
    python download_rrls.py                      download everything
    python download_rrls.py --dry-run            list what would be fetched
    python download_rrls.py --only philippines_core
    python download_rrls.py --only international_core international_supporting

Groups: international_core, international_supporting, philippines_core, chapter3_keep

Requires: requests
"""

import argparse
import csv
import os
import re
import sys
import time
from pathlib import Path
from urllib.parse import urljoin

import requests

# Contact email for Unpaywall. The EMAIL environment variable overrides it.
EMAIL = os.environ.get("EMAIL", "2221611@ub.edu.ph")

OUT_DIR = Path(__file__).resolve().parent / "rrls" / "pdfs"
DELAY = 1.5            # seconds between papers
RETRIES = 2            # extra attempts on 429 / 5xx / network errors
BACKOFF = 2.0
TIMEOUT = (10, 30)     # (connect, read) seconds per socket operation
DEADLINE = 90          # max wall-clock seconds for one download attempt
MAX_BYTES = 80 * 1024 * 1024
HTML_LIMIT = 2 * 1024 * 1024

# (group, number, filename stem, url, doi)
PAPERS = [
    # ---- International, core 10 ----
    ("international_core", 1, "delaRosaMoreno_2018_accessible-egov-transactional-services",
     "http://hdl.handle.net/10810/71291", "10.1016/j.csi.2018.01.003"),
    ("international_core", 2, "Luciani_2026_nairobi-digital-accessibility-baseline",
     "https://journals.eanso.org/index.php/eajass/article/download/5244/5622", "10.37284/eajass.9.3.5244"),
    ("international_core", 3, "Paul_2022_wcag21-indian-egov",
     "https://pmc.ncbi.nlm.nih.gov/articles/PMC8743096/pdf/", "10.1007/s10209-021-00861-9"),
    ("international_core", 4, "Csontos_2025_hungarian-gov-websites-five-years",
     "https://link.springer.com/content/pdf/10.1007/s10209-025-01223-5.pdf", "10.1007/s10209-025-01223-5"),
    ("international_core", 5, "AlSakran_2021_saudi-mobile-egov",
     "https://ieeexplore.ieee.org/ielx7/6287639/9312710/09386057.pdf", "10.1109/access.2021.3068917"),
    ("international_core", 6, "Abdulreda_2024_mobile-web-accessibility-visual-impairment",
     "https://dl.acm.org/doi/pdf/10.1145/3696593.3696651", "10.1145/3696593.3696651"),
    ("international_core", 7, "Manzoor_2018_digital-technologies-social-inclusion",
     "https://link.springer.com/content/pdf/10.1007%2Fs12553-018-0239-1.pdf", "10.1007/s12553-018-0239-1"),
    ("international_core", 8, "Auditia_2018_egov-accessibility-disability-indonesia",
     "https://ijds.ub.ac.id/index.php/ijds/article/download/103/76", "10.21776/ub.ijds.2018.005.02.7"),
    ("international_core", 9, "Bastani_2019_lda-consumer-complaints",
     "https://arxiv.org/pdf/1807.07468", "10.1016/j.eswa.2019.03.001"),
    ("international_core", 10, "Olivos_2022_citizen-complaints-topic-modeling",
     "https://osf.io/m6zke/download", "10.1177/00224278221101119"),

    # ---- International, supporting ----
    ("international_supporting", 1, "Krol_2020_local-gov-websites-poland",
     "https://www.mdpi.com/2076-3387/10/2/22/pdf?version=1585638716", "10.3390/admsci10020022"),
    ("international_supporting", 2, "Fuchs_2022_support-tickets-machine-learning",
     "https://doi.org/10.24251/hicss.2022.238", "10.24251/hicss.2022.238"),
    ("international_supporting", 3, "Luciani_2026_kenya-dpi-pwd-seniors",
     "https://journals.eanso.org/index.php/eajass/article/download/4965/5374", "10.37284/eajass.9.2.4965"),
    ("international_supporting", 4, "Karpanen_2025_cognitive-accessibility-tools-guidelines",
     "https://helda.helsinki.fi/server/api/core/bitstreams/7c84fb32-4836-4dc8-9d2a-53f7e9ecf1ac/content",
     "10.1007/978-3-031-93848-1_8"),
    ("international_supporting", 5, "vanToorn_2024_digital-citizenship-disability",
     "https://journals.sagepub.com/doi/pdf/10.1177/14614448231201650", "10.1177/14614448231201650"),

    # ---- Philippines, core 10 ----
    ("philippines_core", 1, "Bokingkito_2025_ph-egov-accessibility",
     "https://www.mdpi.com/2227-9709/12/2/41/pdf?version=1744780620", "10.3390/informatics12020041"),
    ("philippines_core", 2, "Agtang_2025_ph-state-universities-accessibility",
     "https://jisem-journal.com/index.php/journal/article/download/8289/3766", "10.52783/jisem.v10i43s.8289"),
    ("philippines_core", 3, "Lagura_2025_ph-city-websites-governance-divide",
     "https://so18.tci-thaijo.org/index.php/JCDR-HS/article/download/717/568", "10.69650/jcdrhs.2025.717"),
    ("philippines_core", 4, "Khalid_2019_ph-local-egov-maturity",
     "https://www.sciencedirect.com/science/article/pii/S1877050919318149/pdf", "10.1016/j.procs.2019.11.104"),
    ("philippines_core", 5, "Andaya_2025_ph-digital-governance-scoping-review",
     "https://www.jescae.com/index.php/gssr/article/download/1204/375", "10.56556/gssr.v4i1.1204"),
    ("philippines_core", 6, "Urbina_2017_ph-citizen-centric-egov-adoption",
     "https://academic-publishing.org/index.php/ejeg/article/view/641", ""),
    ("philippines_core", 7, "Cabaobao_2024_ph-workflow-automation-gov-agency",
     "https://journals.researchsynergypress.com/index.php/ijeass/article/download/2749/1623",
     "10.31098/ijeass.v4i2.2749"),
    ("philippines_core", 8, "Aglibar_2023_ph-ticketing-system",
     "https://stepacademic.net/ijcsr/article/download/297/123/", "10.25147/ijcsr.2017.001.1.90"),
    ("philippines_core", 9, "Osio_2026_ph-lgu-web-system-iso25010",
     "https://ijerip.erio.org.ph/index.php/articles/article/download/200/117/255", "10.5281/zenodo.18896774"),
    ("philippines_core", 10, "WorldBank_2020_ph-digital-economy-report",
     "https://doi.org/10.1596/34606", "10.1596/34606"),

    # ---- Keep for Chapter 3 ----
    ("chapter3_keep", 1, "Chiou_2021_keyboard-accessibility-failures",
     "https://dl.acm.org/doi/pdf/10.1145/3468264.3468581", "10.1145/3468264.3468581"),
    ("chapter3_keep", 2, "Pilski_2026_wcag-assessment-methods",
     "https://czasopisma.uph.edu.pl/studiainformatica/article/download/4282/3925", "10.34739/si.2025.33.03"),
    ("chapter3_keep", 3, "Katta_2025_reactjs-accessibility",
     "https://eajournals.org/ejcsit/wp-content/uploads/sites/21/2025/05/ReactJS-and-Accessibility.pdf",
     "10.37745/ejcsit.2013/vol13n3199109"),
    ("chapter3_keep", 4, "NIST_SP800-63A_identity-proofing",
     "https://doi.org/10.6028/nist.sp.800-63a-4", "10.6028/nist.sp.800-63a-4"),
    ("chapter3_keep", 5, "NIST_SP800-63B_authentication",
     "https://doi.org/10.6028/nist.sp.800-63b", "10.6028/nist.sp.800-63b"),
    ("chapter3_keep", 6, "Kencana_2026_design-science-iso25010-land-information",
     "https://figshare.com/articles/journal_contribution/Requirement_Reconstruction_Design_Science_Development_and_ISO_IEC_25010_Evaluation_of_a_Government_Land_Information_System/32973227",
     "10.6084/m9.figshare.32973227"),
]

session = requests.Session()
session.headers.update({
    "User-Agent": f"recares-rrl-downloader/1.0 (mailto:{EMAIL})",
    "Accept": "application/pdf,text/html;q=0.9,*/*;q=0.8",
})

_META_PATTERNS = [
    re.compile(r'<meta[^>]+name=["\']citation_pdf_url["\'][^>]*content=["\']([^"\']+)', re.I),
    re.compile(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]*name=["\']citation_pdf_url["\']', re.I),
]


def fetch(url):
    """Return ('pdf', bytes) | ('html', text, final_url) | ('error', reason)."""
    last = "unknown error"
    for attempt in range(RETRIES + 1):
        t0 = time.monotonic()
        try:
            resp = session.get(url, stream=True, timeout=TIMEOUT, allow_redirects=True)
            code = resp.status_code
            if code in (401, 402, 403):
                resp.close()
                return ("error", f"HTTP {code} (access blocked, open manually)")
            if code == 404:
                resp.close()
                return ("error", "HTTP 404 (not found)")
            if code == 429 or code >= 500:
                resp.close()
                last = f"HTTP {code}"
            elif code != 200:
                resp.close()
                return ("error", f"HTTP {code}")
            else:
                chunks, size = [], 0
                head = b""
                for chunk in resp.iter_content(65536):
                    if not chunk:
                        continue
                    if time.monotonic() - t0 > DEADLINE:
                        resp.close()
                        return ("error", f"timed out after {DEADLINE}s (slow server, open manually)")
                    if not head:
                        head = chunk[:8]
                        is_pdf = head.startswith(b"%PDF")
                    size += len(chunk)
                    limit = MAX_BYTES if is_pdf else HTML_LIMIT
                    if size > limit:
                        resp.close()
                        return ("error", "file too large" if is_pdf else "page too large")
                    chunks.append(chunk)
                data = b"".join(chunks)
                if data.startswith(b"%PDF"):
                    return ("pdf", data)
                text = data.decode(resp.encoding or "utf-8", errors="replace")
                return ("html", text, resp.url)
        except (requests.RequestException, OSError) as exc:
            last = type(exc).__name__
        if attempt < RETRIES:
            time.sleep(BACKOFF * (2 ** attempt))
    return ("error", last)


def pdf_url_from_html(html, base):
    for pat in _META_PATTERNS:
        m = pat.search(html)
        if m:
            return urljoin(base, m.group(1).strip())
    return None


def unpaywall_urls(doi):
    if not doi:
        return []
    try:
        resp = session.get(f"https://api.unpaywall.org/v2/{doi}",
                           params={"email": EMAIL}, timeout=TIMEOUT)
        if resp.status_code != 200:
            return []
        data = resp.json()
    except (requests.RequestException, ValueError):
        return []
    urls = []
    locs = [data.get("best_oa_location")] + (data.get("oa_locations") or [])
    for loc in locs:
        if loc and loc.get("url_for_pdf") and loc["url_for_pdf"] not in urls:
            urls.append(loc["url_for_pdf"])
    return urls


def try_download(url, doi):
    """Return (pdf_bytes or None, note)."""
    tried = []
    res = fetch(url)
    if res[0] == "pdf":
        return res[1], "direct link"
    if res[0] == "html":
        alt = pdf_url_from_html(res[1], res[2])
        if alt:
            r2 = fetch(alt)
            if r2[0] == "pdf":
                return r2[1], "found via page citation_pdf_url"
            tried.append(f"page pdf tag: {r2[1] if r2[0] == 'error' else 'not a PDF'}")
        else:
            tried.append("landing page, no PDF tag")
    else:
        tried.append(res[1])

    # PubMed Central articles: Europe PMC serves open-access PDFs through its own API.
    m = re.search(r"/articles/(PMC\d+)", url)
    if m:
        r4 = fetch(f"https://europepmc.org/backend/ptpmcrender.fcgi?accid={m.group(1)}&blobtype=pdf")
        if r4[0] == "pdf":
            return r4[1], "found via Europe PMC"

    for alt in unpaywall_urls(doi):
        r3 = fetch(alt)
        time.sleep(0.5)
        if r3[0] == "pdf":
            return r3[1], "found via Unpaywall"
    return None, "; ".join(tried) or "failed"


def main():
    ap = argparse.ArgumentParser(description="Download the ReCARES RRL PDFs.")
    ap.add_argument("--dry-run", action="store_true", help="list papers, download nothing")
    ap.add_argument("--only", nargs="+", metavar="GROUP",
                    help="limit to groups: international_core international_supporting "
                         "philippines_core chapter3_keep")
    args = ap.parse_args()

    try:
        sys.stdout.reconfigure(errors="replace")
    except Exception:
        pass

    groups = {p[0] for p in PAPERS}
    if args.only:
        bad = [g for g in args.only if g not in groups]
        if bad:
            sys.exit(f"Unknown group(s): {', '.join(bad)}. Choose from: {', '.join(sorted(groups))}")
    papers = [p for p in PAPERS if not args.only or p[0] in args.only]

    if args.dry_run:
        for g, n, stem, url, doi in papers:
            print(f"{g}/{n:02d}_{stem}.pdf  <-  {url}")
        print(f"\n{len(papers)} papers (dry run, nothing downloaded)")
        return

    report, failed = [], []
    ok = skipped = 0
    for g, n, stem, url, doi in papers:
        folder = OUT_DIR / g
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / f"{n:02d}_{stem}.pdf"
        label = f"{g}/{n:02d}_{stem}"
        if path.exists() and path.stat().st_size > 0:
            print(f"[skip] {label} (already saved)")
            skipped += 1
            report.append([g, n, stem, "already saved", str(path.name), url, doi, ""])
            continue
        try:
            data, note = try_download(url, doi)
        except KeyboardInterrupt:
            print("\n[stopped] interrupted by user, writing report for what was done")
            break
        except Exception as exc:  # one bad paper must not stop the rest
            data, note = None, f"unexpected error: {type(exc).__name__}"
        if data:
            path.write_bytes(data)
            ok += 1
            print(f"[ ok ] {label}  ({len(data) / 1024 / 1024:.1f} MB, {note})")
            report.append([g, n, stem, "downloaded", path.name, url, doi, note])
        else:
            failed.append((label, url, doi, note))
            print(f"[FAIL] {label}  ({note})")
            report.append([g, n, stem, "failed", "", url, doi, note])
        time.sleep(DELAY)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(OUT_DIR / "download_report.csv", "w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh)
        w.writerow(["group", "number", "name", "status", "file", "url", "doi", "note"])
        w.writerows(report)

    print("\nSummary")
    print(f"  Downloaded:    {ok}")
    print(f"  Already there: {skipped}")
    print(f"  Failed:        {len(failed)}")
    if failed:
        print("\nOpen these manually (try the DOI link if the first one fails):")
        for label, url, doi, note in failed:
            print(f"  - {label}\n      {url}")
            if doi:
                print(f"      https://doi.org/{doi}")
    print(f"\nFiles: {OUT_DIR}")
    print(f"Report: {OUT_DIR / 'download_report.csv'}")


if __name__ == "__main__":
    main()
