#!/usr/bin/env python3
"""Build takeoffalertapp.com into _site/.

No dependencies. Run:  python3 build.py
Pages live in src/ as HTML fragments whose first line is
  <!-- title: ... | description: ... | path: /about/ | class: ... -->
Placeholders:
  {{key}}               a value from data/app.json
  {{versionHistory}}    data/version-history.json
  {{clearedNote}}       rendered only when non-empty
  {{year}}              the current year
Every placeholder must resolve or the build fails, so a typo never ships.
"""
import datetime, html, json, os, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).parent
OUT = ROOT / "_site"
data = json.loads((ROOT / "data/app.json").read_text())
history = json.loads((ROOT / "data/version-history.json").read_text())

# Old WordPress addresses -> page. The page paths themselves (/how-to-support/,
# /privacy/, /eula/, /about/, /contact/) are unchanged from the old site on purpose:
# the App Store listing and the app link to them.
REDIRECTS = {
    "/home/": "/",
    "/support/": "/how-to-support/",
}
# GitHub Pages answers /privacy with privacy.html when it exists. The App Store's privacy
# link and the app's EULA link use those extensionless forms, so serve the full page
# there (canonical still points at the /privacy/ form), never a redirect stub.
FULL_COPIES = {"/privacy/": "privacy.html", "/eula/": "eula.html"}
NAV = {"nav_home": "/", "nav_support": "/how-to-support/", "nav_about": "/about/", "nav_contact": "/contact/"}

esc = html.escape
# GitHub Pages serves a preview under /<repo>; the Action passes that prefix.
BASE = os.environ.get("BASE_PATH", "").rstrip("/")


def rebase(text):
    return re.sub(r'((?:href|src|content|data-src)="|url=)/(?!/)', lambda m: m.group(1) + BASE + "/", text) if BASE else text


def version_history():
    out = []
    for r in history:
        notes = "".join(f"<li>{esc(n)}</li>" for n in r["notes"])
        out.append(f'<div class="release"><h3>{esc(r["version"])}</h3><ul>{notes}</ul></div>')
    return "\n".join(out)


def fill(text):
    def rep(m):
        key = m.group(1)
        if key == "versionHistory":
            return version_history()
        if key == "clearedNote":
            return f'<p class="cleared-note">{esc(data["clearedNote"])}</p>' if data["clearedNote"] else ""
        if key == "year":
            return str(datetime.date.today().year)
        if key not in data:
            sys.exit(f"build failed: unknown placeholder {{{{{key}}}}}")
        return esc(str(data[key]))
    return re.sub(r"\{\{([\w:]+)\}\}", rep, text)


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    shutil.copytree(ROOT / "assets", OUT / "assets")
    layout = (ROOT / "src/_layout.html").read_text()
    for src in sorted((ROOT / "src").glob("*.html")):
        if src.name.startswith("_"):
            continue
        text = src.read_text()
        m = re.match(r"<!--(.*?)-->\n", text)
        if not m:
            sys.exit(f"build failed: {src.name} has no header comment")
        meta = {k.strip(): v.strip() for k, v in (p.split(":", 1) for p in m.group(1).split("|"))}
        path = meta["path"]
        page = layout.replace("{{content}}", text[m.end():])
        page = page.replace("{{pageTitle}}", esc(meta["title"]))
        page = page.replace("{{pageDescription}}", esc(meta["description"]))
        page = page.replace("{{canonical}}", data["siteUrl"] + path)
        page = page.replace("{{robots}}", '<meta name="robots" content="noindex">' if data["preview"] else "")
        page = page.replace("{{bodyClass}}", meta.get("class", ""))
        for k, v in NAV.items():
            page = page.replace("{{" + k + "}}", ' aria-current="page"' if path == v else "")
        dest = OUT / path.strip("/") / "index.html" if path != "/" else OUT / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(rebase(fill(page)))
        print("built", path)
    for old, new in REDIRECTS.items():
        dest = OUT / (old.strip("/") + ("/index.html" if old.endswith("/") else ""))
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(rebase(
            f'<!DOCTYPE html><meta charset="utf-8"><title>Moved</title>'
            f'<link rel="canonical" href="{new}"><meta http-equiv="refresh" content="0; url={new}">'
            f'<a href="{new}">This page has moved.</a>\n'))
        print("redirect", old, "->", new)
    for path, name in FULL_COPIES.items():
        shutil.copyfile(OUT / path.strip("/") / "index.html", OUT / name)
        print("copy", path, "->", "/" + name)
    if not data["preview"]:
        (OUT / "CNAME").write_text(data["customDomain"] + "\n")
    nf = OUT / "not-found" / "index.html"
    if nf.exists():
        (OUT / "404.html").write_text(nf.read_text())
        shutil.rmtree(nf.parent)


if __name__ == "__main__":
    main()
