/* Native, opt-in to stop: auto-animated views of the original authored card. */
(function () {
  "use strict";
  const svgNS="http://www.w3.org/2000/svg";
  const xmlNS="http://www.w3.org/2000/xmlns/";
  const tags=new Set("svg title desc defs g path circle ellipse rect line polygon polyline linearGradient radialGradient stop marker pattern mask clipPath image use".split(" "));
  const attrs=new Set("id role aria-labelledby aria-describedby aria-label aria-hidden viewBox preserveAspectRatio width height fill stroke stroke-width stroke-linejoin stroke-linecap stroke-dasharray stroke-dashoffset stroke-miterlimit fill-rule clip-rule fill-opacity stroke-opacity opacity d points transform x y dx dy cx cy r rx ry x1 x2 y1 y2 fx fy fr offset stop-color stop-opacity marker-start marker-mid marker-end markerWidth markerHeight refX refY orient markerUnits patternUnits patternContentUnits patternTransform gradientUnits gradientTransform spreadMethod mask maskUnits maskContentUnits clip-path clipPathUnits vector-effect display visibility overflow href data-part".split(" "));
  const paints=new Set(["fill","stroke","stop-color"]);
  const references=new Set(["mask","clip-path","marker-start","marker-mid","marker-end"]);
  const idRE=/^[A-Za-z_][A-Za-z0-9_.-]{0,95}$/;
  const motionPart=/^[mr][1-9]\d?$/;
  const imageData=/^data:image\/(?:png|webp);base64,[a-z0-9+/]+={0,2}$/i;
  const paintValue=/^(?:#[a-f0-9]{3,8}|[a-z][a-z0-9-]{0,35}|[45]|(?:rgba?|hsla?)\([0-9.+% ,/-]{1,55}\))$/i;
  const localUrl=/^url\(#([A-Za-z_][A-Za-z0-9_.-]{0,95})\)$/;

  const limit=(id,storybook)=>storybook?2450000:(Number(id)<=10?4200000:265000);
  function readSvg(text,id,storybook=false,poster="") {
    if(typeof text!=="string" || text.length>limit(id,storybook) ||
      /<!DOCTYPE|<!ENTITY|<\?/i.test(text.replace(/^\s*<\?xml version=['"]1\.0['"](?: encoding=['"](?:UTF-8|utf-8)['"])?\s*\?>/,""))) throw Error("Unsafe SVG size or declaration");
    const parsed=new DOMParser().parseFromString(text,"image/svg+xml");
    const root=parsed.documentElement;
    if(root.localName!=="svg" || root.namespaceURI!==svgNS || parsed.querySelector("parsererror") || !/^\s*0\s+0\s+\d+(?:\.\d+)?\s+\d+(?:\.\d+)?\s*$/.test(root.getAttribute("viewBox")||"")) throw Error("Invalid native SVG");
    const ids=new Set(), elements=[root,...root.querySelectorAll("*")];
    const prefix="voca-native-"+id+"-";
    if(elements.length>4500) throw Error("SVG too complex");
    for(const node of elements) {
      if(node.namespaceURI!==svgNS || !tags.has(node.localName) || (node!==root && node.localName==="svg") || (node.localName==="use"&&(id!=="182"||storybook))) throw Error("SVG tag denied");
      const key=node.getAttribute("id");
      if(key){if(!idRE.test(key)||ids.has(key))throw Error("SVG ID denied");ids.add(key);}
    }
    let sharedPoster=false;
    for(const node of elements) for(const {name,localName,namespaceURI,value} of Array.from(node.attributes)) {
      if(namespaceURI===xmlNS) {
        if(name!=="xmlns" && !(name==="xmlns:xlink" && value==="http://www.w3.org/1999/xlink")) throw Error("SVG namespace denied");
        continue;
      }
      if(namespaceURI && !(namespaceURI==="http://www.w3.org/1999/xlink" && localName==="href")) throw Error("SVG namespaced attribute denied");
      if(!attrs.has(localName) || /[\x00-\x08\x0b\x0c\x0e-\x1f\\]/.test(value)) throw Error("SVG attribute denied");
      if(localName==="href") {
        if(storybook && node.localName==="image" && value==="../storybook/"+id+".webp"){
          const exact=new URL("assets/storybook/"+id+".webp",document.baseURI);
          const valid=poster===exact.href&&exact.origin===location.origin ||
            /^data:image\/webp;base64,[a-z0-9+/]+={0,2}$/i.test(poster);
          if(!valid||sharedPoster||node.hasAttribute("data-part"))throw Error("Invalid shared poster");
          if(namespaceURI)node.setAttributeNS(namespaceURI,name,poster);
          else node.setAttribute(name,poster);
          sharedPoster=true;
          continue;
        }
        if(!storybook && id==="182" && node.localName==="use" && namespaceURI===null && value==="#g2-182-cake" && ids.has("g2-182-cake")) {
          node.setAttribute("href","#"+prefix+"g2-182-cake");continue;
        }
        if(node.localName!=="image" || (!storybook&&Number(id)>10) || !imageData.test(value)) throw Error("SVG link denied");
        continue;
      }
      if(localName==="id"){node.setAttribute(name,prefix+value);continue;}
      if(localName==="aria-labelledby" || localName==="aria-describedby"){
        const parts=value.trim().split(/\s+/);
        if(!parts.every(part=>ids.has(part)))throw Error("SVG stray metadata reference");
        node.setAttribute(name,parts.map(part=>prefix+part).join(" "));continue;
      }
      if(localName==="data-part" && !motionPart.test(value)) throw Error("Invalid native part");
      if(paints.has(localName)||references.has(localName)){
        const link=localUrl.exec(value);
        if(link&&ids.has(link[1]))node.setAttribute(name,"url(#"+prefix+link[1]+")");
        else if(!((paints.has(localName)&&paintValue.test(value)) || (references.has(localName)&&value==="none")))throw Error("SVG paint reference denied");
      }
    }
    if(storybook&&!sharedPoster)throw Error("Missing shared poster");
    root.removeAttribute("role");
    root.removeAttribute("aria-labelledby");
    root.removeAttribute("aria-describedby");
    root.setAttribute("aria-hidden","true");
    root.setAttribute("focusable","false");
    root.setAttribute("class","loci-native-svg");
    return document.importNode(root,true);
  }

  const alphaBase=(id,node,storybook)=>node?.getAttribute("opacity")==="0"&&(storybook||+id<=10||(id==="182"&&node.localName==="use"))?0:1;
  const validMotion=(row,id,parts,storybook=false)=>{
    if(row?.id!==id || !Number.isInteger(row.duration) || row.duration<2000 || row.duration>8500 ||
      !row.tracks || Array.isArray(row.tracks) || typeof row.tracks!=="object") return false;
    const tracks=Object.entries(row.tracks);
    const initial=(frame,at,opacity)=>frame[0]===at&&frame[1]===0&&frame[2]===0&&frame[3]===0&&frame[4]===1&&frame[5]===opacity&&(frame[6]??1)===1;
    const alpha=(name)=>alphaBase(id,parts?.get(name),storybook);
    return tracks.length>0 && tracks.length<=40 && tracks.every(([name,frames])=>
      motionPart.test(name)&&Array.isArray(frames)&&frames.length>=2&&frames.length<=30 &&
      frames.every((f,i)=>Array.isArray(f)&&(f.length===6||f.length===7)&&f.every(Number.isFinite) && f[0]>=0&&f[0]<=1&&
        (!i||f[0]>frames[i-1][0]) && Math.abs(f[1])<=640&&Math.abs(f[2])<=640&&Math.abs(f[3])<=540&&f[4]>=.05&&f[4]<=4&&f[5]>=0&&f[5]<=1&&(f.length===6||(f[6]>=.05&&f[6]<=4)))&&
      initial(frames[0],0,alpha(name))&&initial(frames[frames.length-1],1,alpha(name))&&frames.slice(1,-1).some((f)=>!initial(f,f[0],alpha(name))));
  };
  async function prepare(stage, id, row, signal, storybook=false) {
    if(!/^\d{3}$/.test(id)||+id<1||+id>600||row?.id!==id||!row.tracks)throw Error("Missing animation track");
    if(storybook&&+id<=10)throw Error("Original raster ID protected");
    const inline=storybook?window.VOCA_STORYBOOK_ART?.[id]:window.VOCA_NATIVE_ART?.[id];
    const url=(storybook?"assets/storybook-motion/":"assets/native/")+id+".svg";
    const xml=inline||await (async()=>{
      const result=await fetch(url,{signal,mode:"same-origin",credentials:"omit",redirect:"error"});
      if(!result.ok||result.url!==new URL(url,document.baseURI).href) throw Error("Native asset unavailable");
      const cap=limit(id,storybook);
      const length=+result.headers.get("content-length");
      if(length>cap)throw Error("Native asset too large");
      return result.text();
    })();
    // Raster originals are rebuilt from their original pixel segments. Do not
    // replace the poster until their local bitmaps all decode.
    const poster=storybook?(stage.querySelector(".loci-poster")?.src||""):"";
    const art=readSvg(xml,id,storybook,poster), parts=new Map();
    for(const n of art.querySelectorAll("[data-part]")) {
      const name=n.getAttribute("data-part");
      if(parts.has(name)||!Object.hasOwn(row.tracks,name)||n.closest("defs,title,desc")) throw Error("Invalid native target");
      parts.set(name,n);
    }
    if(parts.size!==Object.keys(row.tracks).length||!validMotion(row,id,parts,storybook))throw Error("Invalid animation tracks");
    await Promise.all(Array.from(art.querySelectorAll("image"), n=>{
      const image=new Image();image.src=n.getAttribute("href")||n.getAttributeNS("http://www.w3.org/1999/xlink","href");
      return image.decode?image.decode():new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;});
    }));
    if(signal.aborted||!stage.isConnected) return [];
    const subjects=[];
    for(const [name,node] of parts) {
      const group=document.createElementNS(svgNS,"g");
      group.setAttribute("data-native-target",name);
      group.style.transformBox="fill-box";
      group.style.transformOrigin="center";
      node.replaceWith(group);
      group.append(node);
      if(alphaBase(id,node,storybook)===0)node.removeAttribute("opacity");
      subjects.push([group,row.tracks[name]]);
    }
    stage.append(art);
    const timeline=subjects.map(([group,frames])=>group.animate(frames.map(([offset,x,y,r,s,o,sy=s])=>({
      offset, transform:"translate("+x+"px,"+y+"px) rotate("+r+"deg) scale("+s+","+sy+")",opacity:o,easing:"ease-in-out"
    })),{duration:row.duration,iterations:Infinity,fill:"both",easing:"linear"}));
    for(const anim of timeline){anim.pause();anim.currentTime=0;}
    return timeline;
  }

  const nativePack=window.VOCA_NATIVE_ROWS ||= Object.create(null);
  const storyPack=window.VOCA_STORYBOOK_ROWS ||= Object.create(null);
  const versions=new Map((document.querySelector("script[data-storybook-track-versions]")?.dataset.storybookTrackVersions || "")
    .slice(0,700).split(",").filter(item=>/^[0-9]{3}:[0-9a-f]{16}$/.test(item)).map(item=>item.split(":")));
  const pending=new Map();
  const nativeBatch=id=>String(Math.floor((+id-1)/20)*20+1).padStart(3,"0");
  function load(id,storybook=false) {
    const key=nativeBatch(id), scope=storybook?"story-"+key:key;
    const pack=storybook?storyPack:nativePack;
    if(pack[key])return Promise.resolve(pack[key][id]);
    const stamp=storybook?versions.get(key):null;
    if(storybook&&!stamp)return Promise.reject(Error("Storybook track version unavailable"));
    if(!pending.has(scope)){
      const job=new Promise((resolve,reject)=>{
        const src=document.createElement("script");
        src.src=(storybook?"data/storybook-motion/":"data/native/")+key+".js"+(stamp?"?v="+stamp:"");
        src.async=true;
        src.onload=()=>{src.remove();pack[key]?resolve(pack[key]):reject(Error("Missing native track chunk"));};
        src.onerror=()=>{src.remove();reject(Error("Native track chunk unavailable"));};
        document.head.append(src);
      });
      pending.set(scope,job);
      job.catch(()=>{if(pending.get(scope)===job)pending.delete(scope);});
    }
    return pending.get(scope).then(chapter=>chapter[id]);
  }
  window.VocaNative={load,prepare,readSvg,validMotion};
})();


