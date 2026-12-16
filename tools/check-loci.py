#!/usr/bin/env python3
'''Validate the shipped motion chapters and fully local, static marker assets.'''
import re,json
from pathlib import Path
from xml.etree import ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
NS=set('slide bounce pivot grow follow reveal join separate tap pour'.split())
NS='{http://www.w3.org/2000/svg}'
ELEMENTS=set('svg g path rect circle ellipse polygon polyline line defs linearGradient radialGradient stop clipPath pattern mask title desc use symbol marker'.split())

def parse_svg(b,uri):
    assert 90<len(b)<170_000,(uri,len(b))
    src=b.decode('utf-8-sig')
    assert not re.search(r'<!DOCTYPE|<!ENTITY|<\?(?!xml\s)|@import|javascript\s*:',src,re.I),uri
    root=ET.fromstring(src)
    assert root.tag==NS+'svg',uri
    assert any(n.tag in {NS+q for q in ('path','rect','circle','ellipse','polygon','polyline','line','use')} for n in root.iter()),(uri,'no artwork')
    assert [float(x) for x in re.split(r'[\s,]+',root.get('viewBox','').strip())]==([0,0,640,640] if uri.endswith('-bg.svg') else [0,0,100,100]),(uri,root.get('viewBox'))
    for el in root.iter():
        assert el.tag.startswith(NS) and el.tag[len(NS):] in ELEMENTS,(uri,el.tag)
        for k,v in el.attrib.items():
            n=k.rsplit('}',1)[-1].lower()
            assert not n.startswith('on') and n not in ('base','style','src'),(uri,k)
            if n=='href': assert re.fullmatch(r'#[A-Za-z0-9_.:-]+',v),(uri,k,v)
            for u in re.findall(r'url\s*\(([^)]*)\)',v,re.I):
                assert re.fullmatch(r'#[A-Za-z0-9_.:-]+',u.strip("'"+'" ')),(uri,k,v)


def check_beats(row,id):
    beats=row.get('beats') or {}
    assert isinstance(beats,dict) and set(beats)<= {'actor','mate','result'},(id,'beats')
    for k,frames in beats.items():
        assert isinstance(frames,list) and 2<=len(frames)<=8,(id,k,'beats length')
        prev=-1
        for frame in frames:
            assert isinstance(frame,list) and len(frame)==6 and all(type(v) in (int,float) for v in frame),(id,k,frame)
            t,x,y,rot,scale,opacity=frame
            assert 0<=t<=1 and t>prev and abs(x)<=32 and abs(y)<=32 and abs(rot)<=90 and .25<=scale<=1.45 and 0<=opacity<=1,(id,k,frame)
            prev=t
        assert frames[0][0]==0 and frames[-1][0]==1,(id,k,'missing endpoints')
        if k=='result': assert row.get('result') and max(frame[-1] for frame in frames)>=.6,(id,'result timing or asset')
        if k=='mate': assert row.get('mate'),(id,'mate track without authored image')
    if row.get('result'):
        assert row.get('resultName'),(id,'missing resultName')

def check():
    chapters={}
    referenced=set()
    modes=set('slide bounce pivot grow follow reveal join separate tap pour'.split())
    for n in range(1,601,20):
        key=f'{n:03}'
        p=ROOT/f'data/loci/{key}.js'
        prefix=f'(window.VOCA_LOCI_PACK ||= Object.create(null))["{key}"]='
        s=p.read_text(encoding='utf-8').strip()
        assert s.startswith(prefix) and s.endswith(';') and len(s.encode('utf-8'))<32_000,p
        rows=json.loads(s[len(prefix):-1])
        assert [w['id'] for w in rows]==[f'{i:03}' for i in range(n,n+20)],p
        for w in rows:
            assert w['motion'] in modes,w['id']
            assert all(isinstance(w[k],str) and w[k].strip() for k in ('cue','story','actor')),w['id']
            check_beats(w,w['id'])
            for key2 in ('mark','mate','background','result'):
                if key2 not in w:
                    assert key2 in ('mate','background','result'),w['id']
                    continue
                uri=w[key2]
                assert (uri==f"assets/loci/{w['id']}-bg.svg" if key2=='background' else (uri==f"assets/loci/{w['id']}-r.svg" if key2=='result' else re.fullmatch(r'assets/loci/'+w['id']+r'(?:-[ab])?\.svg',uri))),(w['id'],uri)
                if uri not in referenced:
                    b=(ROOT/uri).read_bytes()
                    parse_svg(b,uri)
                    referenced.add(uri)
        chapters[key]=rows
    assert set(p.name for p in (ROOT/'data/loci').glob('*.js'))=={k+'.js' for k in chapters}
    assert {p.relative_to(ROOT).as_posix() for p in (ROOT/'assets/loci').glob('*.svg')}==referenced
    return chapters, sorted(referenced)
if __name__=='__main__':
    c,a=check()
    print(f'{sum(map(len,c.values()))} motion scenes, {len(c)} lazy cue chapters, {len(a)} safe local marker SVGs')
