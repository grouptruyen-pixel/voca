#!/usr/bin/env python3
"""Verify final native-motion source paths, inert markup and tracks."""
import copy, json, re
import xml.etree.ElementTree as ET
from pathlib import Path
BASE = Path(__file__).resolve().parents[1]
SITE = BASE
GALLERY = SITE / "assets/illustrated"
NS = "{http://www.w3.org/2000/svg}"
XLINK = "{http://www.w3.org/1999/xlink}href"
TAGS = set("svg title desc defs g path circle ellipse rect line polygon polyline linearGradient radialGradient stop marker pattern mask clipPath image use".split())
ATTRS = set("id role aria-labelledby aria-describedby aria-label aria-hidden viewBox preserveAspectRatio width height fill stroke stroke-width stroke-linejoin stroke-linecap stroke-dasharray stroke-dashoffset stroke-miterlimit fill-rule clip-rule fill-opacity stroke-opacity opacity d points transform x y dx dy cx cy r rx ry x1 x2 y1 y2 fx fy fr offset stop-color stop-opacity marker-start marker-mid marker-end markerWidth markerHeight refX refY orient markerUnits patternUnits patternContentUnits patternTransform gradientUnits gradientTransform spreadMethod mask maskUnits maskContentUnits clip-path clipPathUnits vector-effect display visibility overflow href data-part".split())
PART = re.compile(r"[mr][1-9]\d?$")
COLOR = re.compile(r"#[a-f0-9]{3,8}|[a-z][a-z0-9-]{0,35}|[45]|(?:rgba?|hsla?)\([0-9.+% ,/-]{1,55}\)", re.I)
REF = re.compile(r"url\(#([A-Za-z_][A-Za-z0-9_.-]{0,95})\)")
DECL = re.compile(rb"<!(DOCTYPE|ENTITY)|<\?(?!xml\s)", re.I)
DATA = re.compile(r"data:image/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}")
IDENT = re.compile(r"[A-Za-z_][A-Za-z0-9_.-]{0,95}")
PAINT = {"fill","stroke","stop-color"}; REFERENCES = {"mask","clip-path","marker-start","marker-mid","marker-end"}

def source_tree(node):
    attrs=tuple(sorted((k,v) for k,v in node.attrib.items() if k!="data-part"))
    kids=tuple(x for child in node for x in source_tree(child)); text=(node.text or "").strip()
    if node.tag==NS+"g" and not attrs and not text:
        return kids
    if node.tag==NS+"path" and ((node.get("fill")=="none" and node.get("stroke")) or node.get("d")=="M231 203L288 211V307L231 317ZM509 202L450 211V307L509 318Z" or node.get("d") in {"M231 203L288 211V307L231 317Z","M509 202L450 211V307L509 318Z"}):
        d=node.get("d","").strip()
        # #429 report bars: the original relative moves are four disjoint strokes.
        if d=="M21 126h85m-75-2V98m24 25V87m24 36V73m24 50V64":
            branches=["M21 126h85","M31 124V98","M55 123V87","M79 123V73","M103 123V64"]
        elif d=="M-47-15v37m21-37v37m22-37v37m22-37v37m-77-2 92-32":
            branches=["M-47 -15v37","M-26 -15v37","M-4 -15v37","M18 -15v37","M-59 20l92 -32"]
        else:
            branches=[x.strip() for x in re.split(r"(?=M[-0-9.])",d) if x.strip()]
        return tuple((node.tag, tuple((k,branch if k=="d" else v) for k,v in attrs), text, kids) for branch in branches)
    return ((node.tag, attrs, text, kids),)

def original_geometry(n,root):
    if n!=182 or not list(root.iter(NS+"use")):
        return source_tree(root)
    # #182: five exact source views share one cake drawing. The four visible
    # slices partition the source only after original art is hidden.
    root=copy.deepcopy(root)
    definitions=root.find(NS+"defs")
    if definitions is None:raise ValueError("missing native cake source")
    drawing=next((x for x in definitions if x.get("id")=="g2-182-cake" and x.tag==NS+"g"),None)
    clips={g.get("id"):g for g in definitions if re.fullmatch(r"g2-182-q[1-4]",g.get("id",""))}
    if drawing is None or set(drawing.attrib)!={"id"} or len(clips)!=4:
        raise ValueError("bad sliced cake geometry")
    parents={c:par for par in root.iter() for c in par}
    uses=list(root.iter(NS+"use"))
    if len(uses)!=5 or len({parents[u] for u in uses})!=1 or not all(u.get("href")=="#g2-182-cake" and u.get("data-part") for u in uses):
        raise ValueError("invalid exact cake parts")
    owner=parents[uses[0]]
    idx=list(owner).index(uses[0])
    if list(owner)[idx:idx+5]!=uses or uses[0].get("opacity") not in (None,"1") or "clip-path" in uses[0].attrib:
        raise ValueError("inactive native cake definition")
    if {u.get("clip-path") for u in uses[1:]}!={f"url(#{c})" for c in clips} or any(u.get("opacity")!="0" for u in uses[1:]):
        raise ValueError("bad exact cake slice overlay")
    if any(set(u.attrib)-{"data-part","href","clip-path","opacity"} or len(u)>0 for u in uses):
        raise ValueError("non-neutral cake source reference")
    for c,clip in clips.items():
        if clip.tag!=NS+"clipPath" or len(clip)!=1 or clip[0].tag!=NS+"rect" or set(clip[0].attrib)-{"x","y","width","height"}:raise ValueError("bad slice clip "+c)
        definitions.remove(clip)
    definitions.remove(drawing)
    front=ET.Element(NS+"g")
    front.extend(drawing)
    for u in uses:owner.remove(u)
    owner.insert(idx,front)
    return source_tree(root)

def part_track(frames,alpha):
    if not isinstance(frames,list) or not 2<=len(frames)<=30:return False
    def base(f,at):
        return f[:6]==[at,0,0,0,1,alpha] and (len(f)==6 or f[6]==1)
    if not base(frames[0],0) or not base(frames[-1],1):return False
    last=-1
    for frame in frames:
        if not isinstance(frame,list) or len(frame) not in (6,7) or any(type(v) not in (int,float) for v in frame):return False
        t,x,y,r,s,a=frame[:6]
        if not (last<t<=1 and abs(x)<=640 and abs(y)<=640 and abs(r)<=540 and .05<=s<=4 and 0<=a<=1 and (len(frame)==6 or .05<=frame[6]<=4)):return False
        last=t
    return any(not base(frame,frame[0]) for frame in frames[1:-1])

def check_asset(n, path, row):
    blob=path.read_bytes(); artid=f"{n:03}"
    if len(blob)>(4200000 if n<11 else 265000) or DECL.search(blob):raise ValueError("unsafe declaration/size")
    root=ET.fromstring(blob)
    if root.tag!=NS+"svg" or not re.fullmatch(r"\s*0\s+0\s+\d+(?:\.\d+)?\s+\d+(?:\.\d+)?\s*",root.get("viewBox","")):raise ValueError("root/viewBox")
    nodes=list(root.iter()); ids=set(); parts=set(); endpoint_alpha={}
    if len(nodes)>4500:raise ValueError("too much SVG")
    for node in nodes:
        tid=node.get("id")
        if tid:
            if not IDENT.fullmatch(tid) or tid in ids:raise ValueError("duplicate/invalid #"+tid)
            ids.add(tid)
    for node in nodes:
        name=node.tag.removeprefix(NS)
        if node.tag!=NS+name or name not in TAGS or (name=="svg" and node is not root) or (name=="use" and n!=182):raise ValueError("tag "+str(node.tag))
        for key,val in node.attrib.items():
            prop="href" if key==XLINK else key
            if prop not in ATTRS or "\\" in val or re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f]",val):raise ValueError("attribute "+prop)
            if prop=="href" and not (n==182 and name=="use" and key=="href" and val=="#g2-182-cake" and "g2-182-cake" in ids) and (n>10 or name!="image" or not DATA.fullmatch(val)):raise ValueError("non-local SVG media")
            if prop=="data-part":
                if not PART.fullmatch(val) or val in parts:raise ValueError("invalid/repeated part "+val)
                parts.add(val)
                endpoint_alpha[val]=0 if (n<=10 or n==182 and name=="use") and node.get("opacity")=="0" else 1
            if prop in {"aria-labelledby","aria-describedby"} and not set(val.split())<=ids:raise ValueError("missing metadata ID")
            if prop in (PAINT|REFERENCES):
                ref=REF.fullmatch(val)
                if not (ref and ref[1] in ids) and not (prop in PAINT and COLOR.fullmatch(val)) and not (prop in REFERENCES and val=="none"):
                    raise ValueError(f"unsafe {prop}={val}")
    for defs in [x for x in nodes if x.tag in {NS+"defs",NS+"title",NS+"desc"}]:
        if any(x.get("data-part") for x in defs.iter()):raise ValueError("non-rendered part")
    tracks=row["tracks"]
    if type(row.get("duration")) is not int or not 2000<=row["duration"]<=8500 or not 1<=len(tracks)<=40 or set(tracks)!=parts or not all(part_track(f,endpoint_alpha[key]) for key,f in tracks.items()):raise ValueError("track validation")
    if n>10 and original_geometry(n,root)!=source_tree(ET.parse(GALLERY/f"{artid}.svg").getroot()):raise ValueError("native source geometry/paint order mismatch")
    if n<=10 and any(x.get("opacity")!="0" for x in nodes if x.get("data-part","").startswith("r")):raise ValueError("repair layer t=0")
    if n<=10 and len(list(root.iter(NS+"image")))<2:raise ValueError("raster must use original pixel segments")
    return blob


SCRIPT = re.compile(r'\(window\.VOCA_NATIVE_ROWS\|\|=Object\.create\(null\)\)\["(\d{3})"\]=(.+);\s*\Z')

def check():
    receiver = globals()["check_asset"]
    data, native = {}, {}
    folder=BASE / "data/native"
    names={f"{i:03}.js" for i in range(1,601,20)}
    if {item.name for item in folder.glob("*.js")} != names:
        raise ValueError("Expected 30 sorted native motion script chunks")
    for u in range(1,601,20):
        key=f"{u:03}"
        m=SCRIPT.fullmatch((folder/f"{key}.js").read_text(encoding="utf-8-sig"))
        if m is None or m[1]!=key: raise ValueError("Unexpected motion script "+key)
        part=json.loads(m[2]);expected={f"{i:03}" for i in range(u,u+20)}
        if set(part)!=expected: raise ValueError("Unexpected native IDs "+key)
        data[key]=part
        for id,row in part.items():
            if row.get("id")!=id or set(row)!={"id","duration","tracks"}:
                raise ValueError("Unexpected motion data "+id)
            native[id]=receiver(int(id),BASE/"assets/native"/f"{id}.svg",row).decode("utf-8")
    if {f.name for f in (BASE/"assets/native").iterdir()}!={id+".svg" for id in native}:
        raise ValueError("Unexpected native motion assets")
    return data,native

if __name__=="__main__":
    motion,art=check()
    print(f"OK: {len(art)} native source scenes in {len(motion)} blocks")
