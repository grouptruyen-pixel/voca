/* Original-art animation, with a real pause and resume. */
(() => {
  'use strict';
  const index = window.VOCA_LOCI_INDEX || {count:600,batchSize:20};
  const groups = Math.ceil(index.count / 10);
  const pad = (n,len=3) => String(n).padStart(len,'0');
  const bucket = id => pad(Math.floor((Number(id)-1)/index.batchSize)*index.batchSize+1);
  const pack = window.VOCA_LOCI_PACK ||= Object.create(null);
  const allowed = id => /^\d{3}$/.test(id) && Number(id)>0 && Number(id)<=index.count;
  const pageOkay = n => /^\d{1,2}$/.test(n) && Number(n)>0 && Number(n)<=groups;
  const pageRoute = n => n===1 ? 'loci' : 'loci/page/'+pad(n,2);
  const pageOf = id => Math.ceil(Number(id)/10);
  const fetches = new Map();
  function loadRows(id) {
    const key=bucket(id);
    if (Array.isArray(pack[key])) return Promise.resolve(pack[key]);
    if (!fetches.has(key)) {
      const job=new Promise((done,fail)=>{
        const script=document.createElement('script');
        script.src='data/loci/'+key+'.js';
        script.async=true;
        script.onload=()=>{
          script.remove();
          Array.isArray(pack[key]) ? done(pack[key]) : fail(Error('Missing cue data'));
        };
        script.onerror=()=>{script.remove();fail(Error('Cannot load cue data'));};
        document.head.append(script);
      });
      // Retain the pending load; permit a retry only after a verified failure.
      fetches.set(key, job);
      job.catch(()=>{if(fetches.get(key)===job) fetches.delete(key);});
    }
    return fetches.get(key);
  }
  const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n));
  function create({app, words, gallery, e, icon, link, noMatch, pronounce, stopSound, fold, memoryFor, guideButtons, swipeHint, setLociMemory}) {
    const pics=new Map(gallery.map(g=>[g.id,g]));
    const cards=new Map(words.map(w=>[w.id,w]));
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    let actions=[], ticket=0, current='', remembered=false;
    let query='', page=1, row=null, word=null, mode='idle';
    let manualPaused=false, allowedReduced=false, run=null;
    const el=(sel)=>app.querySelector(sel);
    const button=(act,text,css='',attrs='')=>`<button class="btn ${css}" type="button" data-loci-action="${act}" ${attrs}>${text}</button>`;
    function stop() {
      run?.abort();run=null;
      for(const animation of actions)animation.cancel();
      actions=[];
      el('.loci-native-svg')?.remove();
      el('.loci-poster')?.removeAttribute('hidden');
      mode='idle';
    }
    function reset() {
      stop();ticket++;current='';remembered=false;row=null;word=null;
      setLociMemory('',null);
      manualPaused=false;allowedReduced=false;
    }
    function changeMode(next,status='') {
      mode=next;
      const stage=el('#lociStage'),line=el('#lociStatus'),toggle=el('[data-loci-action=native-toggle]');
      if(stage)stage.dataset.state=next;
      if(line && line.textContent!==status)line.textContent=status;
      if(toggle){
        const willStop=next==='playing'||(next==='loading'&&!manualPaused);
        toggle.textContent=willStop?'Dừng':(next==='failed'?'Thử lại':'Tiếp tục');
        toggle.setAttribute('aria-label',willStop?'Dừng chuyển động':(next==='failed'?'Thử tải lại chuyển động':'Tiếp tục chuyển động'));
      }
    }
    function sync() {
      if(!row||remembered||!el('#lociStage')) return;
      if(media.matches&&!allowedReduced){
        if(actions.length||run)stop();
        changeMode('still','Đang xem tranh tĩnh theo cài đặt giảm chuyển động. Bấm Tiếp tục nếu muốn xem tranh động.');
        return;
      }
      if(manualPaused||document.hidden){
        if(actions.length) {
          const phase=actions[0].currentTime??0;
          for(const anim of actions){anim.pause();anim.currentTime=phase;}
        }
        changeMode('paused',manualPaused?'Đã dừng tại khung hình hiện tại.':'Đã dừng khi trang không hiển thị.');
        return;
      }
      if(actions.length){
        const phase=actions[0].currentTime??0, now=document.timeline?.currentTime;
        for(const anim of actions){
          anim.play();
          if(typeof now==='number')anim.startTime=now-phase;
        }
        changeMode('playing');
      }else if(!run)mount();
      else changeMode('loading','Đang mở tranh động.');
    }
    async function mount(){
      const stage=el('#lociStage');
      if(!stage||remembered||document.hidden||manualPaused)return;
      if(!window.VocaNative||typeof Element.prototype.animate!=='function'){
        changeMode('failed','Trình duyệt này vẫn xem được tranh tĩnh nhưng chưa hỗ trợ chuyển động.');
        return;
      }
      const active=new AbortController();run=active;
      changeMode('loading','Đang mở tranh động.');
      try{
        const storybook=Boolean(pics.get(current)?.storybook);
        const poster=stage.querySelector('.loci-poster');
        if(storybook&&typeof poster?.decode==='function'){
          // Prioritize the actual study still over the larger moving rig on cold connections.
          // A Safari/older-driver decode failure must still allow the motion path to recover.
          await poster.decode().catch(()=>{});
          if(active.signal.aborted||!stage.isConnected)return;
          if(manualPaused||document.hidden){run=null;sync();return;}
        }
        const motion=await window.VocaNative.load(current,storybook);
        if(active.signal.aborted||!stage.isConnected)return;
        const prepared=await window.VocaNative.prepare(stage,current,motion,active.signal,storybook);
        if(active.signal.aborted||!stage.isConnected){prepared.forEach(a=>a.cancel());return;}
        actions=prepared;run=null;
        if(!actions.length)throw Error('No native movement');
        stage.querySelector('.loci-poster')?.setAttribute('hidden','');
        sync();
      }catch{
        if(active.signal.aborted||!stage.isConnected)return;
        stop();
        changeMode('failed','Chưa tải được chuyển động. Tranh gốc vẫn có thể xem.');
      }
    }
    function staticThumb(w) {
      const g=pics.get(w.id);
      return g?.thumb || g?.image || '';
    }
    function filterRows() {
      const q=fold(query);
      return q ? words.filter(w=>/^\d{1,3}$/.test(q)?+w.id===+q:
        [w.word,w.meaning,w.locus,w.route,w.id].some(t=>fold(t).includes(q))) : words;
    }
    function results() {
      const set=filterRows(), count=el('#lociCount'), grid=el('#lociItems'), bar=el('#lociPagination');
      if(!grid||!bar||!count)return;
      const last=Math.max(1,Math.ceil(set.length/10));
      page=clamp(page,1,last);
      count.textContent=`${set.length} mốc · Trang ${page}/${last}`;
      const rows=set.slice((page-1)*10,page*10);
      grid.innerHTML=rows.map(w=>`<a class="loci-card" href="#loci/${w.id}">
         <img loading="lazy" decoding="async" width="640" height="640" src="${e(staticThumb(w))}" alt="">
         <div><p class="eyebrow">Mốc ${w.id} · ${e(w.locus)}</p><h3 lang="en">${e(w.word)}</h3><p>${e(w.meaning)}</p></div></a>`).join('')
         || '<p class="notice">Không tìm thấy mốc phù hợp.</p>';
      const move=(n,label,blocked)=>query ? button(n<page?'prev-results':'next-results',label,'small',blocked?'disabled':'') :
        blocked ? '<span></span>' : link(pageRoute(n),label,'small');
      bar.innerHTML=move(page-1,icon('prev')+' Trang trước',page<=1)+'<span class="muted">Trang '+page+' / '+last+'</span>'+move(page+1,'Trang sau '+icon('next'),page>=last);
    }
    function listView(n) {
      page=n;query='';
      app.innerHTML=`<section class="loci-view"><div class="page-head"><div><p class="eyebrow">TOEIC 600 · Đi từng điểm nhớ</p>
        <h1>LOCI động</h1><p>Xem cảnh tự chuyển động, rồi thử tự nhớ. Mẹo gợi âm không thay cho audio và IPA.</p></div></div>
        <div class="loci-filters filters">
          <label class="search">${icon('search')}<input type="search" id="lociSearch" autocomplete="off" placeholder="Tìm từ, nghĩa hoặc số" aria-label="Tìm từ, nghĩa, địa điểm hoặc số mốc LOCI"></label>
          <label><span class="sr-only">Chọn trang LOCI</span><select id="lociPage" aria-label="Chọn trang LOCI">${Array.from({length:groups},(_,i)=>`<option value="${i+1}" ${n===i+1?'selected':''}>Trang ${pad(i+1,2)} · ${pad(i*10+1)}–${pad(Math.min(index.count,(i+1)*10))}</option>`).join('')}</select></label>
        </div>
        <p id="lociCount" class="loci-status" role="status"></p>
        <section id="lociItems" class="loci-grid" aria-label="Mốc LOCI theo trang"></section>
        <nav id="lociPagination" class="split pagination" aria-label="Phân trang LOCI"></nav></section>`;
      results();
    }
    function displayedMemory(w,p) {
      const first=window.VocaAudio?.originalEdition?.(w.id,w.locus,w.meaning);
      if(first) return {memory:first.memory,cue:first.reading,hook:first.memory.cue,soundNote:first.soundNote,first:true};
      const memory=memoryFor(w,p), art=pics.get(w.id);
      if (!art?.storybook) return {memory,cue:p.cue?.trim(),hook:''};
      // Art cues may be semantic (notably word roots). Never relabel them as phonetics.
      const named={'258':'phi — chỉ gợi âm /fiː/, không đọc theo thanh điệu tiếng Việt',
        '363':'mít — gợi âm /miːt/, giữ âm /t/ cuối'};
      const written=typeof memory.pronunciationCue==='string'?memory.pronunciationCue.trim():'';
      const cue=written||named[w.id]||p.cue?.trim();
      return {memory,cue,hook:memory.cue?.trim()||''};
    }
    function detailHead(w) {
      const shown = !remembered&&row ? displayedMemory(w,row) : null;
      const cue = shown?.cue || '';
      return `<div class="page-head"><div class="loci-breadcrumb">
        ${link(pageRoute(pageOf(w.id)),icon('prev')+' Danh sách','small ghost')}
        <span class="eyebrow">LOCI động · Mốc ${w.id}</span>
        ${cue ? `<p class="loci-topcue"><strong lang="en">${e(w.word)}</strong> · ${shown?.first?'Gợi âm gần đúng':'Gợi âm'}: ${e(cue.slice(0,85))}${cue.length>85?'…':''}</p>` : ''}</div>
        <div class="actions">${remembered?'':button('recall',icon('replay')+' Tự nhớ','small')}</div></div>`;
    }
    function detailNav(w) {
      return `<nav class="loci-nav split pagination" aria-label="Mốc LOCI liền kề">
        ${+w.id>1?link('loci/'+pad(+w.id-1),icon('prev')+' Mốc trước','small'):'<span></span>'}
        <span class="muted">${+w.id} / ${index.count}</span>
        ${+w.id<index.count?link('loci/'+pad(+w.id+1),'Mốc sau '+icon('next'),'small'):link('loci','Danh sách','small')}
      </nav>`;
    }
    function detail() {
      const w=word, p=row;
      if(!w)return;
      const shown=p?displayedMemory(w,p):null;
      stopSound();stop();
      setLociMemory(w.id,!remembered?shown?.memory??null:null);
      if (remembered) {
        app.innerHTML=`<section class="loci-detail">${detailHead(w)}
         <section class="panel loci-recall" data-voca-swipe>
          <p class="eyebrow">${e(w.route||'Tuyến trí nhớ')} · Mốc ${w.id}</p><h1>${e(w.locus)}</h1>
          <p>Nhìn lại mốc trong đầu. Từ tiếng Anh, cách đọc và nghĩa của cảnh ở đây là gì?</p>
          <div class="actions">${button('reveal','Hiện lại cảnh và đáp án','primary')}</div>
         </section>${detailNav(w)}${swipeHint}</section>`;
        return;
      }
      if (!p) {
        app.innerHTML=`<section class="loci-detail">${detailHead(w)}<p class="notice" role="status">Đang tải một nhóm mốc…</p></section>`;
        return;
      }
      const pic=pics.get(w.id);
      const {memory,cue,hook,first}=shown;
      const soundNote=shown.soundNote??p.soundNote;
      app.innerHTML=`<section class="loci-detail">${detailHead(w)}
        <div class="loci-layout" data-voca-swipe>
          <figure class="loci-figure panel">
            <div class="loci-stage" id="lociStage" data-state="idle" data-word="${w.id}" role="img" aria-label="${e(pic?.alt||'Tranh của mốc LOCI')}">
              <img class="loci-poster" decoding="async" fetchpriority="high" width="640" height="640" src="${e(pic?.image)}" alt="" draggable="false">
            </div>
            <figcaption>${pic?.storybook?"Chuyển động trực tiếp trên tranh mới của mốc.":"Chuyển động trực tiếp trên tranh gốc của mốc."}</figcaption>
            <div class="loci-controls actions">
              ${button('native-toggle',media.matches?'Tiếp tục':'Dừng','primary small','aria-controls="lociStage" aria-label="'+(media.matches?'Tiếp tục':'Dừng')+' chuyển động"')}
              <p class="loci-status loci-motion-status" id="lociStatus" role="status" aria-live="polite"></p>
            </div>
          </figure>
          <article class="loci-notes panel">
            <span class="eyebrow">${e(w.pos)} · Mốc ${w.id}</span>
            <h1 lang="en">${e(w.word)}</h1><p><strong>${e(w.meaning)}</strong></p>
            <div class="loci-phonetics">
              <div class="loci-cue"><strong>Gợi âm tiếng Việt · không phải phiên âm chuẩn</strong>
              <p>${e(cue||'Không có móc âm tiếng Việt đủ sát. Ưu tiên nghe mẫu.')} </p>
               ${soundNote?`<p>${e(soundNote)}</p>`:''}<details><summary>Cách đọc mẹo gợi âm</summary><p>Chữ HOA gợi nhịp nhấn. Âm trong ngoặc cần giữ gọn, không thêm tiếng. Dấu của chữ Việt trong từ móc không phải thanh điệu tiếng Anh.</p></details></div>
              <div class="loci-sound"><strong>Phiên âm và mẫu nghe</strong>${pronounce(w)}</div>
            </div>
            <ol class="loci-recipe">
              <li class="loci-step"><strong>Đặt ở đâu?</strong><p>${e(w.locus)}${w.route?' · '+e(w.route):''}</p></li>
              <li class="loci-step"><strong>Điều gì xảy ra?</strong><p>${e(memory.action)}</p>
               ${hook?`<p class="loci-mnemonic"><strong>${first?'Móc nhớ trong tranh gốc:':'Móc nhớ:'}</strong> ${e(hook)}</p>`:''}</li>
              <li class="loci-step"><strong>Nối với nghĩa</strong><p><b>${e(w.meaning)}</b> · Nhìn mốc, tự gọi lại từ và nghĩa. Khi luyện phát âm, đối chiếu IPA và audio.</p></li>
            </ol>
            ${guideButtons(w,memory)}
            <div class="actions">${button('recall',icon('replay')+' Tự nhớ','small')}
              ${link('learn/'+w.id,icon('book')+' Thẻ học','small ghost')}</div>
          </article>
        </div>${detailNav(w)}${swipeHint}</section>`;
      sync();
    }
    function show(sub) {
      const carry=remembered && allowed(current) && allowed(sub);
      reset();
      current=sub;remembered=carry;
      if (!sub || sub.startsWith('page/')) return listView(sub?+sub.slice(5):1);
      word=cards.get(sub);
      if(!word)return noMatch();
      detail();
      const thisTicket=ticket;
      loadRows(sub).then(set=>{
        if(thisTicket!==ticket || current!==sub)return;
        row=set.find(r=>r.id===sub);
        if(!row || row.id!==sub)throw Error('Missing mnemonic');
        detail();
      }).catch(()=>{
        if(thisTicket!==ticket || current!==sub)return;
        app.innerHTML=`<section class="loci-detail">${detailHead(word)}
          <p role="status" class="notice">Không tải được dữ liệu mốc này. Thử tải lại hoặc mở thẻ học.</p>
          <div class="actions">${button('retry','Tải lại mốc','primary small')}${link('learn/'+word.id,'Mở thẻ học','small')}</div>
          ${detailNav(word)}</section>`;
      });
    }
    app.addEventListener('input',event=>{
      if(event.target.id!=='lociSearch')return;
      query=event.target.value.trim();page=1;results();
    });
    app.addEventListener('change',event=>{
      if(event.target.id!=='lociPage')return;
      const n=String(event.target.value);
      if(pageOkay(n)) {
        if(!query)location.hash='#'+pageRoute(+n);
        else {query='';const s=el('#lociSearch');if(s)s.value='';location.hash='#'+pageRoute(+n);page=+n;results();}
      }
    });
    app.addEventListener('click',event=>{
      const control=event.target.closest('[data-loci-action]');
      if(!control||control.disabled)return;
      switch(control.dataset.lociAction) {
        case 'native-toggle':
          if(mode==='playing'||mode==='loading'){manualPaused=true;}
          else {manualPaused=false;if(media.matches)allowedReduced=true;}
          sync();
          break;
        case 'recall': remembered=true;detail();el('.loci-recall h1')?.setAttribute('tabindex','-1');el('.loci-recall h1')?.focus();break;
        case 'reveal': remembered=false;manualPaused=false;allowedReduced=false;detail();el('.loci-notes h1')?.setAttribute('tabindex','-1');el('.loci-notes h1')?.focus();break;
        case 'retry': show(current);break;
        case 'prev-results': page--;results();el('#lociCount')?.scrollIntoView({block:'nearest'});break;
        case 'next-results': page++;results();el('#lociCount')?.scrollIntoView({block:'nearest'});break;
      }
    });
    media.addEventListener?.('change',()=>{
      allowedReduced=false;
      if(current&&!remembered)sync();
    });
    window.addEventListener('pagehide',()=>{if(current){stopSound();stop();}});
    window.addEventListener('pageshow',event=>{if(event.persisted&&current)sync();});
    document.addEventListener('visibilitychange',()=>{if(current){if(document.hidden)stopSound();sync();}});
    return { reset, stop, show };
  }
  window.VocaMotion={create,allowed,pageOkay};
})();
