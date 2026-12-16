/* Only loads local audio after an explicit action; no autoplay or remote voice API. */
(() => {
  "use strict";
  const ids=/^\d{3}$/;
  const en=/^audio\/toeic600\/[a-z0-9]+(?:-[a-z0-9]+)*\.mp3$/;
  const data=/^data:audio\/mpeg;base64,[a-z0-9+/]+={0,2}$/i;
  const rows=new Map();
  for(const row of (Array.isArray(window.VOCA_AUDIO)?window.VOCA_AUDIO:[])){
    if(!ids.test(row?.id)||+row.id<1||+row.id>600||rows.has(row.id))continue;
    if(typeof row.en!=="string"||!en.test(row.en))continue;
    if(row.vi!==null&&row.vi!==undefined&&row.vi!=="audio/toeic600/vi/"+row.id+".mp3")continue;
    rows.set(row.id,Object.freeze({...row}));
  }
  const variantRows=new Map(), digest=/^[a-f0-9]{64}$/;
  for(const item of(Array.isArray(window.VOCA_STORYBOOK_VOICE)?window.VOCA_STORYBOOK_VOICE:[])){
    if(!rows.has(item?.id)||+item.id<=10||variantRows.has(item.id)||!digest.test(item.clipSha256||"")||!digest.test(item.guideSha256||""))continue;
    const expected="audio/toeic600/vi-storybook/"+item.id+"-"+item.clipSha256+".mp3";
    if(item.vi!==expected||["guideCue","guideAction","guideLocus","guideMeaning"].some(k=>typeof item[k]!=="string"))continue;
    variantRows.set(item.id,Object.freeze({...item}));
  }
  const original=new Map();
  const originalTag="original-picture-v1", originalIds=/^00[1-9]$|^010$/;
  const hash=/^[a-f0-9]{64}$/;
  const recipeKeys=["locus","meaning","cue","action"];
  function texts(x,max) { return typeof x==="string"&&x.trim().length>0&&x.length<=max; }
  function exactRecipe(a,b) {
    return a&&b&&recipeKeys.every(key=>a[key]===b[key]);
  }
  for(const item of (Array.isArray(window.VOCA_ORIGINAL_EDITION)?window.VOCA_ORIGINAL_EDITION:[])){
    if(!originalIds.test(item?.id)||item.edition!==originalTag||original.has(item.id))continue;
    const m=item.memory, guide=item.recording;
    if(!m||!recipeKeys.every(k=>texts(m[k],620))||!texts(item.reading,100)||!texts(item.soundNote,410))continue;
    const vi=guide?.vi;
    const allowedPath=hash.test(guide?.clipSha256??"")&&vi==="audio/toeic600/vi-original/"+item.id+"-"+guide.clipSha256+".mp3";
    original.set(item.id, Object.freeze({reading:item.reading,soundNote:item.soundNote,
      memory:Object.freeze({edition:originalTag,locus:m.locus,meaning:m.meaning,cue:m.cue,action:m.action}),
      vi:allowedPath&&hash.test(guide?.guideSha256??"")&&exactRecipe(guide.recipe,m)?vi:null}));
  }
  function originalEdition(id,locus,meaning) {
    const item=original.get(id);
    return item?.memory.locus===locus&&item.memory.meaning===meaning?item:null;
  }
  let current=null, seq=0;
  function file(id,language,memory) {
    const row=rows.get(id);
    if(!row)return null;
    if(language==="en")return row.en;
    if(language==="vi"&&memory){
      if(memory.edition){
        if(memory.edition!==originalTag)return null;
        const item=original.get(id);
        return exactRecipe(item?.memory,memory)?item.vi:null;
      }
      const same=(item)=>item?.vi&&item.guideCue===memory.cue&&item.guideAction===memory.action&&
        (item.guideMeaning===undefined||item.guideMeaning===memory.meaning)&&
        (item.guideLocus===undefined||item.guideLocus===memory.locus);
      const variant=variantRows.get(id);
      if(variant&&same(variant)&&variant.guideLocus===memory.locus&&variant.guideMeaning===memory.meaning)return variant.vi;
      if(same(row))return row.vi;
    }
    return null;
  }
  function legacyMemory(id,locus,meaning) {
    const row=rows.get(id);
    return row?.legacyGuide===true&&typeof row.guideCue==="string"&&typeof row.guideAction==="string" ?
      {locus,meaning,cue:row.guideCue,action:row.guideAction} : null;
  }
  function stop() {
    seq++;
    const old=current;current=null;
    if(!old)return;
    old.onended=null;old.onerror=null;
    old.pause();
    old.removeAttribute("src");
    old.load(); // abort buffering and pending play, without a new request
  }
  function play(id,language,memory,onFailure=()=>{}) {
    const src=file(id,language,memory);
    if(!src||typeof Audio!=="function")return false;
    stop();
    const clip=new Audio();
    clip.preload="none";
    const tick=seq;
    current=clip;
    function fail(){
      if(current!==clip||tick!==seq)return;
      stop();onFailure();
    }
    clip.onerror=fail;
    clip.onended=()=>{if(current===clip&&tick===seq)stop();};
    const embedded=window.VOCA_AUDIO_BYTES?.[src];
    clip.src=typeof embedded==="string"&&data.test(embedded)?embedded:src;
    try {const promise=clip.play();promise?.catch(fail);} catch {fail();}
    return true;
  }
  window.VocaAudio=Object.freeze({file,play,stop,legacyMemory,originalEdition});
})();

