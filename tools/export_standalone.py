#!/usr/bin/env python3
"""Create a single offline HTML copy of Voca. Standard library only (Python 3.10+)."""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import re
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = {
    "data/toeic600.js", "data/original-gallery.js", "data/original-guide.js",
    "data/illustrated-gallery.js", "voca-core.js", "app.js",
    "data/loci-index.js", "loci-native.js", "loci-motion.js",
    "data/storybook-index.js", "data/audio-index.js", "data/original-loci-edition.js", "data/storybook-voice.js", "voca-audio.js", "voca-swipe.js",
}
SCRIPT_RE = re.compile(r"""<script\b[^>]*?\bsrc=(["'])(?:\./)?([^"']+)\1[^>]*>\s*</script>""", re.I)
STYLE_RE = re.compile(r"""<link\b[^>]*?\bhref=(["'])(?:\./)?styles\.css(?:\?v=([a-f0-9]{16}))?\1[^>]*>""", re.I)
FONT_RE = re.compile(r"""url\(\s*(['"]?)(?:\./)?(assets/fonts/[A-Za-z0-9_.-]+\.woff2)\1\s*\)""")
PICTURE_RE = re.compile(r"""(?:\./)?assets/original/\d{3}(?:-thumb)?\.webp""")


def read(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8-sig")


def inline(rel: str, mime: str) -> str:
    raw = (ROOT / rel).read_bytes()
    if not raw:
        raise ValueError(f"Empty asset: {rel}")
    return f"data:{mime};base64," + base64.b64encode(raw).decode("ascii")


def validate() -> None:
    runpy.run_path(str(ROOT / "tools/check-gallery.py"))["check"]()
    words = json.loads(read("data/toeic600.json"))
    if [str(x["id"]).zfill(3) for x in words] != [f"{i:03}" for i in range(1, 601)]:
        raise ValueError("Expected 600 ordered course IDs, including repeated word forms.")
    gallery = json.loads(read("data/original-gallery.json"))
    if sorted(str(x["id"]).zfill(3) for x in gallery) != [f"{i:03}" for i in range(1, 11)]:
        raise ValueError("Expected original picture IDs 001–010.")
    for row in gallery:
        for key in ("image", "thumb"):
            rel = row[key]
            if not PICTURE_RE.fullmatch(rel) or (ROOT / rel).read_bytes()[8:12] != b"WEBP":
                raise ValueError(f"Invalid WebP: {rel}")
    for rel, magic in [("10-tu-dau.pdf", b"%PDF"), ("10-tranh.zip", b"PK")]:
        with (ROOT / "assets" / "original" / rel).open("rb") as f:
            if f.read(len(magic)) != magic:
                raise ValueError(f"Invalid original file: {rel}")


def index_rows(file: str, variable: str):
    original = read(file).strip()
    start = "window." + variable + "="
    if not original.startswith(start) or not original.endswith(";"):
        raise ValueError(f"Invalid local index: {file}")
    rows = json.loads(original[len(start):-1])
    if not isinstance(rows, list) or any(not isinstance(row,dict) or not re.fullmatch(r"\d{3}",row.get("id","")) for row in rows):
        raise ValueError(f"Invalid records in {file}")
    return rows


def storybook_inline() -> str:
    inputs=index_rows("data/storybook-index.js","VOCA_STORYBOOK")
    pictures={}
    arts={}
    chunks={}
    for item in inputs:
        id=item["id"]
        if not 11<=int(id)<=600 or id in arts or item.get("image")!="assets/storybook/"+id+".webp":
            raise ValueError("Unsafe duplicate or unknown storybook poster")
        pictures[id]=inline(item["image"],"image/webp")
        arts[id]=read(f"assets/storybook-motion/{id}.svg")
        key=f"{((int(id)-1)//20)*20+1:03d}"
        if key not in chunks:
            prefix='(window.VOCA_STORYBOOK_ROWS||=Object.create(null))["'+key+'"]='
            body=read(f"data/storybook-motion/{key}.js").strip()
            if not body.startswith(prefix) or not body.endswith(";"):
                raise ValueError("Unexpected storybook motion scope "+key)
            chunks[key]=json.loads(body[len(prefix):-1])
        if chunks[key].get(id,{}).get("id")!=id:
            raise ValueError("Missing storybook motion "+id)
    return "".join("window."+key+"="+json.dumps(value,ensure_ascii=False,separators=(",",":"))+";\n" for key,value in (
        ("VOCA_STORYBOOK",inputs),("VOCA_STORYBOOK_IMAGES",pictures),("VOCA_STORYBOOK_ART",arts),("VOCA_STORYBOOK_ROWS",chunks)
    ))


def audio_inline() -> str:
    inputs=index_rows("data/audio-index.js","VOCA_AUDIO"); audio={}
    for row in inputs:
        id=row["id"]
        if not 1<=int(id)<=600 or not re.fullmatch(r"audio/toeic600/[a-z0-9]+(?:-[a-z0-9]+)*\.mp3",row.get("en","")):
            raise ValueError("Unsafe English clip path")
        vi=row.get("vi")
        if vi is not None and vi!=f"audio/toeic600/vi/{id}.mp3":
            raise ValueError("Unexpected Vietnamese clip path")
        if "storybook" in row:
            raise ValueError("Legacy voices must stay in their own namespace")
        for clip in filter(None,(row["en"],vi)):
            if clip not in audio:audio[clip]=inline(clip,"audio/mpeg")
    story=index_rows("data/storybook-voice.js","VOCA_STORYBOOK_VOICE")
    lessons={x["id"]:x["mnemonic"] for x in index_rows("data/storybook-index.js","VOCA_STORYBOOK")}
    for row in story:
        id=row["id"]; digest=row.get("clipSha256",""); clip=row.get("vi")
        m=lessons.get(id)
        if (not m or not re.fullmatch(r"[a-f0-9]{64}",digest) or
            clip!=f"audio/toeic600/vi-storybook/{id}-{digest}.mp3" or clip in audio or
            hashlib.sha256((ROOT/clip).read_bytes()).hexdigest()!=digest or
            any(row.get("guide"+k.title())!=m[k] for k in ("cue","action","locus","meaning")) or
            row.get("guideSha256")!=hashlib.sha256(json.dumps(m,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode("utf8")).hexdigest()):
            raise ValueError("Unexpected storybook narration asset or learning recipe")
        audio[clip]=inline(clip,"audio/mpeg")
    original=index_rows("data/original-loci-edition.js","VOCA_ORIGINAL_EDITION")
    canon={row["id"]:row for row in json.loads(read("data/toeic600.json"))[:10]}
    if [r["id"] for r in original]!=list(canon):
        raise ValueError("Original-picture voice index expects precisely mốc 001–010")
    for item in original:
        id=item["id"]; row=canon[id]; m=item["memory"]; voice=item["recording"]
        digest=voice.get("clipSha256",""); path=voice.get("vi","")
        if (item.get("edition")!="original-picture-v1" or m!=voice.get("recipe") or
            m["locus"]!=row["locus"] or m["meaning"]!=row["meaning"] or
            voice.get("guideSha256")!=hashlib.sha256(json.dumps(m,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode("utf-8")).hexdigest() or
            not re.fullmatch(r"[a-f0-9]{64}",digest) or path!=f"audio/toeic600/vi-original/{id}-{digest}.mp3" or
            hashlib.sha256((ROOT/path).read_bytes()).hexdigest()!=digest or path in audio):
            raise ValueError("Original-picture audio: unpaired transcript or altered file: "+id)
        audio[path]=inline(path,"audio/mpeg")
    return ("window.VOCA_AUDIO="+json.dumps(inputs,ensure_ascii=False,separators=(",",":"))+";\n"+
            "window.VOCA_AUDIO_BYTES="+json.dumps(audio,ensure_ascii=False,separators=(",",":"))+";\n")


def build() -> str:
    validate()
    chapters, _ = runpy.run_path(str(ROOT / "tools/check-loci.py"))["check"]()
    motion, art = runpy.run_path(str(ROOT / "tools/check-native.py"))["check"]()
    html = read("index.html")
    css = FONT_RE.sub(lambda m: 'url("' + inline(m[2], "font/woff2") + '")', read("styles.css"))
    notices = sorted((ROOT / "assets" / "fonts").glob("*-OFL.txt"))
    if not notices:
        raise ValueError("Missing bundled font licenses")
    for license_file in notices:
        license_text = license_file.read_text(encoding="utf-8-sig").replace("*/", "* /")
        css += f"\n/* {license_file.name}\n{license_text}\n*/\n"
    def bundled_style(link):
        revision=link[2]
        if revision and hashlib.sha256((ROOT/"styles.css").read_bytes()).hexdigest()[:16]!=revision:
            raise ValueError("Stale local stylesheet revision")
        return "<style>\n" + css + "\n</style>"
    html, linked = STYLE_RE.subn(bundled_style, html)
    if linked != 1:
        raise ValueError("Expected one local stylesheet")
    def known_script(url):
        if "?" not in url:return url
        path,sep,revision=url.partition("?")
        if not re.fullmatch(r"v=[a-f0-9]{16}", revision):raise ValueError("Unexpected local script revision")
        if path not in SCRIPTS or hashlib.sha256((ROOT/path).read_bytes()).hexdigest()[:16]!=revision[2:]:
            raise ValueError("Stale local script revision: "+path)
        return path
    scripts = [known_script(m[2]) for m in SCRIPT_RE.finditer(html)]
    if set(scripts) != SCRIPTS or len(scripts) != len(SCRIPTS):
        raise ValueError(f"Enable inlining only for known local scripts: {scripts}")
    # Linked scripts defer until parsing; place their inline equivalents after the markup.

    html = SCRIPT_RE.sub("", html)
    # The portable file has no companion downloads. Use only full-sized pictures;
    # reusing each as its thumbnail avoids duplicating image data in the HTML.
    html = re.sub(r'<a href="assets/original/10-tu-dau.pdf">[^<]*</a>', '',
                  html)
    html = re.sub(r'src="assets/original/(\d{3})(?:-thumb)?\.webp"',
                  r'data-picture="\1"', html)
    code = ["window.VOCA_FILES = {pdf: null, zip: null};"]
    for rel in scripts:
        if rel == "data/original-gallery.js":
            rows = json.loads(read("data/original-gallery.json"))
            for row in rows:
                row["image"] = inline(row["image"], "image/webp")
                row.pop("thumb")
            gallery = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
            body = "window.VOCA_GALLERY = " + gallery + ";" + '''
for (const picture of window.VOCA_GALLERY) {
    picture.thumb = picture.image;
    for (const root of [document, ...Array.from(document.querySelectorAll('template'), t => t.content)]) {
        for (const img of root.querySelectorAll('[data-picture="' + picture.id + '"]')) {
            img.src = picture.image;
        }
    }
}'''
        elif rel == "data/illustrated-gallery.js":
            rows = json.loads(read("data/illustrated-gallery.json"))
            for row in rows:
                row["image"] = inline(row["image"], "image/svg+xml")
            body = "window.VOCA_ILLUSTRATED = " + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";"
        elif rel == "data/loci-index.js":
            body = read(rel)
            body += "window.VOCA_LOCI_PACK=" + json.dumps(chapters, ensure_ascii=False, separators=(",", ":")) + ";"
            body += "\nwindow.VOCA_NATIVE_ROWS=" + json.dumps(motion, ensure_ascii=False, separators=(",", ":")) + ";"
            body += "\nwindow.VOCA_NATIVE_ART=" + json.dumps(art, ensure_ascii=False, separators=(",", ":")) + ";"
        elif rel == "data/storybook-index.js":
            body=storybook_inline()
        elif rel == "data/audio-index.js":
            body=audio_inline()
        else:
            body = read(rel)
        code.append(re.sub(r"</script", lambda _: r"<\/script", body, flags=re.I))
    payload = "\n".join(f"<script>\n{part}\n</script>" for part in code)
    if html.count("</body>") != 1:
        raise ValueError("Expected one closing body tag")
    html = html.replace("</body>", payload + "\n</body>")
    if "assets/fonts/" in css or "data:font/woff2;" not in css:
        raise ValueError("Check font URLs")
    if html.count("data:image/webp;base64,") < 10 or PICTURE_RE.search(html):
        raise ValueError("Check picture references")
    if html.count("data:image/svg+xml;base64,") != 590 or "assets/illustrated/" in html:
        raise ValueError("Check supplemental picture references")
    return html


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, nargs="?", help="New standalone HTML filename; omit to check only")
    args = parser.parse_args()
    result = build().encode("utf-8")
    if args.output:
        if args.output.suffix.lower() != ".html" or args.output.resolve() == ROOT / "index.html":
            parser.error("Choose a new .html filename, not the source entrypoint.")
        with args.output.open("xb") as target:
            target.write(result)
    print(f"OK: 600 study cards, 600 illustrations and 600 LOCI motion scenes, {len(result):,} bytes")
