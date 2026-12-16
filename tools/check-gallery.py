"""Validate the complete gallery and offline export input (standard library)."""
from pathlib import Path
from xml.etree import ElementTree as ET
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = tuple(f"{i:03d}" for i in range(11, 601))
NS = "{http://www.w3.org/2000/svg}"
ELEMENTS = set(("svg g defs path rect circle ellipse polygon polyline line use title desc "
    "linearGradient radialGradient stop clipPath pattern marker mask filter feFlood "
    "feDropShadow feBlend feGaussianBlur feOffset feComposite feMerge feMergeNode "
    "feColorMatrix").split())


def validate_art(raw, id):
    assert 1000 < len(raw) < 500_000, (id, len(raw))
    src = raw.decode("utf-8-sig")
    assert not re.search(r'(?i)<!DOCTYPE|<!ENTITY|<\?(?!xml\s)|@import|expression\s*\(|javascript\s*:', src), id
    root = ET.fromstring(src)
    assert root.tag == NS+"svg", id
    view = root.attrib['viewBox'].split()
    assert len(view) == 4 and float(view[0]) == float(view[1]) == 0 and 0 < float(view[2]) == float(view[3]), (id, view)
    for el in root.iter():
        assert el.tag.startswith(NS) and el.tag[len(NS):] in ELEMENTS, (id, el.tag)
        for k,v in el.attrib.items():
            local = k.rsplit("}",1)[-1].lower()
            assert not local.startswith("on") and local not in ("style","src","base"), (id,k)
            if local == "href":
                assert re.fullmatch(r'#[a-zA-Z0-9_.:-]+',v), (id,k,v)
            urls = re.findall(r'url\s*\(([^)]*)\)',v,re.I)
            assert all(re.fullmatch(r'#[a-zA-Z0-9_.:-]+',u.strip()) for u in urls), (id,k,v)
    return hashlib.sha256(raw).hexdigest()


def js(rows):
    return 'window.VOCA_ILLUSTRATED = '+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+';\n'


def check(base=ROOT):
    reader = lambda p: (base/p).read_text(encoding='utf-8-sig')
    rows = json.loads(reader('data/illustrated-gallery.json'))
    assert tuple(r['id'] for r in rows) == EXPECTED
    assert reader('data/illustrated-gallery.js') == js(rows)
    assert len(js(rows).encode('utf-8')) <= 262144, 'Gallery browse manifest is oversized'
    old = json.loads(reader('data/original-gallery.json'))
    assert [r['id'] for r in old] == [f'{i:03d}' for i in range(1,11)]
    course = json.loads(reader('data/toeic600.json'))
    assert all(course[int(r['id'])-1]['id']==r['id'] for r in rows)
    art = {}
    for row in rows:
        id = row['id']
        uri = f"assets/illustrated/{id}.svg"
        assert set(row) == {'id','image','alt'} and row['image'] == uri, (id,row)
        assert 20 <= len(row['alt']) <= 340 and '\ufffd' not in row['alt'], (id,row['alt'])
        raw = (base/uri).read_bytes()
        digest = validate_art(raw,id)
        assert digest not in art.values(), f"Duplicated SVG: {id}"
        art[id] = digest
    actual = sorted(p.stem for p in (base/'assets/illustrated').iterdir())
    assert actual == list(EXPECTED)
    return art


if __name__ == '__main__':
    art = check()
    print(f"{len(art)} square SVGs validated and unique, ID 011–600; original IDs 001–010")
