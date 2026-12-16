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
  let current=null, seq=0;
  function file(id,language,memory) {
    const row=rows.get(id);
    if(!row)return null;
    if(language==="en")return row.en;
    if(language==="vi"&&memory){
      const same=(item)=>item?.vi&&item.guideCue===memory.cue&&item.guideAction===memory.action&&
        (item.guideMeaning===undefined||item.guideMeaning===memory.meaning)&&
        (item.guideLocus===undefined||item.guideLocus===memory.locus);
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
  window.VocaAudio=Object.freeze({file,play,stop,legacyMemory});
})();

