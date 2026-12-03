"""Fill in the live domain everywhere Google needs it. Run once the domain is bought:

    python scripts/set_domain.py cobaltcowork.pk

Sets the canonical link, og:url, absolute share image, schema url/@id fields,
writes website/sitemap.xml, and turns on the Sitemap line in robots.txt and llms.txt.
Safe to run again with a new domain.
"""
import re
import sys
from datetime import date
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / "website"


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: python scripts/set_domain.py yourdomain.pk")
    host = re.sub(r"^https?://", "", sys.argv[1].strip()).strip("/")
    if not re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}", host, re.I):
        sys.exit(f"not a domain: {host}")
    base = f"https://{host}/"

    p = WEB / "index.html"
    s = p.read_text(encoding="utf-8")
    s = re.sub(r'\s*<link rel="canonical"[^>]*>', "", s)
    s = re.sub(r'\s*<meta property="og:url"[^>]*>', "", s)
    s = re.sub(r"<!-- Once the domain is live.*?-->", f'<link rel="canonical" href="{base}">', s, flags=re.S)
    if '<link rel="canonical"' not in s:
        s = s.replace('<meta property="og:type"', f'<link rel="canonical" href="{base}">\n<meta property="og:type"', 1)
    s = s.replace('<meta property="og:type"', f'<meta property="og:url" content="{base}">\n<meta property="og:type"', 1)
    s = re.sub(r'(<meta property="og:image" content=")(?:https://[^/"]+/)?(img/[^"]+")', rf"\g<1>{base}\2", s)
    s = re.sub(r'("(?:image|logo)": ")(?:https://[^/"]+/)?(img/[^"]+")', rf"\g<1>{base}\2", s)
    s = re.sub(r'"@id": "(?:https://[^/"]+/)?#', f'"@id": "{base}#', s)
    if '"url": "' + base + '"' not in s:
        s = re.sub(r'\s*"url": "https://[^/"]+/",\n', "\n", s)      # drop an older domain
        s = s.replace(f'"@id": "{base}#website",', f'"@id": "{base}#website",\n      "url": "{base}",', 1)
        s = s.replace(f'"@id": "{base}#cobalt",', f'"@id": "{base}#cobalt",\n      "url": "{base}",', 1)
    p.write_text(s, encoding="utf-8")

    (WEB / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"  <url><loc>{base}</loc><lastmod>{date.today().isoformat()}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n"
        f"  <url><loc>{base}llms.txt</loc><lastmod>{date.today().isoformat()}</lastmod></url>\n"
        "</urlset>\n", encoding="utf-8")

    r = WEB / "robots.txt"
    t = r.read_text(encoding="utf-8")
    t = re.sub(r"(?m)^#? ?Sitemap: .*$", f"Sitemap: {base}sitemap.xml", t).replace("# Add once the domain is live:\n", "")
    r.write_text(t, encoding="utf-8")

    l = WEB / "llms.txt"
    l.write_text(re.sub(r"(?m)^- Website: .*$", f"- Website: {base}", l.read_text(encoding="utf-8")), encoding="utf-8")
    print(f"Done: {base} set in index.html, sitemap.xml, robots.txt, llms.txt")


if __name__ == "__main__":
    main()
