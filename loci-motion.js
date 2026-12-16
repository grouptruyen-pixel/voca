/* One opt-in foreground reenactment, separate from unchanged gallery art. */
(() => {
  'use strict';
  const index = window.VOCA_LOCI_INDEX || {count:600,batchSize:20};
  const groups = Math.ceil(index.count / 10);
  const pad = (n,len=3) => String(n).padStart(len,'0');
  const bucket = id => pad(Math.floor((Number(id)-1)/index.batchSize)*index.batchSize+1);
  const pack = window.VOCA_LOCI_PACK ||= Object.create(null);
  const markPath = /^assets\/loci\/\d{3}(?:-[abr])?\.svg$/;
  const modes = {
    slide:'Di chuyển tới điểm', bounce:'Nhảy và chạm', pivot:'Xoay theo động tác',
    grow:'Thay đổi kích thước', follow:'Đi theo đường đến đích', reveal:'Mở ra / xuất hiện',
    join:'Hai vật gặp nhau', separate:'Hai vật tách ra', tap:'Chạm / gõ', pour:'Nghiêng và đổ',
  };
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
  const num = (n,f) => typeof n==='number' && Number.isFinite(n) ? n : f;
  const trans=(dx,dy,rot=0,scale=1)=>`translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${scale})`;
  const keyframe=(dx=0,dy=0,r=0,s=1,o=1)=>({transform:trans(dx,dy,r,s),opacity:o});

  function fallbackChoreography(row, width) {
    const u=width/100;
    const m=row.motion;
    const f=row.focus||{};
    const mid={x:clamp(num(f.x,50),26,74), y:clamp(num(f.y,73),24,77)};
    const x=clamp(num(row.travel?.x,24),-30,30)*u;
    const y=clamp(num(row.travel?.y,-13),-27,20)*u;
    const a=keyframe(), left=keyframe(-22*u,0),right=keyframe(22*u,0);
    if (row.id==='001') return {mid,mate:true,a:[keyframe(-22*u,-11*u,-26,.88),keyframe(7*u,-10*u,0),keyframe(8*u,4*u,4),keyframe(-20*u,7*u,8),keyframe(-19*u,7*u)],b:[keyframe(12*u,-5*u),keyframe(12*u,-5*u),keyframe(12*u,-5*u),keyframe(12*u,-5*u)]};
    if (row.id==='077') return {mid,mate:true,a:[keyframe(-22*u,-3*u,-9),keyframe(-11*u,-4*u,-3),keyframe(-6*u,0,5),keyframe(-13*u,1*u,0)],b:[keyframe(13*u,1*u),keyframe(13*u,1*u),keyframe(15*u,2*u,9),keyframe(17*u,3*u,4)]};
    if (row.id==='078') return {mid,mate:true,a:[{...keyframe(-24*u,0,-23),offset:0},{...keyframe(-11*u,0,8),offset:.4},{...keyframe(-8*u,0,17),offset:.49},{...keyframe(-8*u,0,17),offset:1}],b:[{...keyframe(18*u,3*u,0,.70,0),offset:0},{...keyframe(18*u,3*u,0,.70,0),offset:.53},{...keyframe(16*u,-4*u,0,.96,1),offset:.74},{...keyframe(16*u,-4*u,0,.96,1),offset:1}]};
    if (row.id==='103') return {mid,mate:true,a:[keyframe(-23*u,8*u),keyframe(-11*u,1*u,-5),keyframe(-7*u,-4*u,0)],b:[keyframe(23*u,8*u),keyframe(11*u,1*u,5),keyframe(7*u,-4*u,0)]};
    if (row.id==='104') return {mid,mate:true,a:[keyframe(-24*u,0,-25,.96),keyframe(-14*u,0,-9),keyframe(-8*u,0)],b:[keyframe(24*u,0,25,.96),keyframe(14*u,0,9),keyframe(8*u,0)]};
    if (row.id==='201') return {mid,mate:true,a:[keyframe(3*u,2*u,0,1.10),keyframe(3*u,2*u,0,1.10),keyframe(3*u,2*u,0,1.10)],b:[keyframe(-13*u,-18*u,0,.58),keyframe(-7*u,-20*u,0,.61),keyframe(0,-10*u,25,.56),keyframe(3*u,-3*u,80,.42,0)]};
    if (row.id==='258') return {mid:{x:57,y:55},mate:true,a:[{...keyframe(-8*u,-9*u,-13,.84),offset:0},{...keyframe(0,-21*u,-17,.91),offset:.24},{...keyframe(11*u,-16*u,-14),offset:.48},{...keyframe(17*u,1*u,17,.88),offset:.71},{...keyframe(10*u,3*u,20,.83),offset:1}],b:[keyframe(20*u,2*u),keyframe(20*u,2*u),keyframe(21*u,2*u,7),keyframe(20*u,2*u)]};
    if (row.id==='363') return {mid,mate:true,a:[keyframe(-24*u,0,7,1.13),keyframe(-13*u,-3*u,0,1.13),keyframe(-4*u,-1*u,-4,1.13),keyframe(-6*u,0,0,1.13)],b:[keyframe(24*u,3*u,-6,.76),keyframe(13*u,1*u,8,.78),keyframe(5*u,2*u,4,.78),keyframe(7*u,3*u,0,.78)]};
    switch(m){
      case 'join':return {mid,mate:true,a:[left,keyframe(-10*u,-4*u,-7), keyframe(-6*u,0,0,1.06),keyframe(-8*u,0)],b:[right,keyframe(10*u,-4*u,8),keyframe(6*u,0,0,.88),keyframe(9*u,0,0,.85)]};
      case 'separate':return {mid,mate:true,a:[keyframe(-4*u,0),keyframe(-11*u,-8*u,-12),left],b:[keyframe(4*u,0),keyframe(11*u,-8*u,12),right]};
      case 'bounce':return {mid,mate:!!(row.mate||row.accent),a:[keyframe(-12*u,6*u,-9,.94),keyframe(-5*u,-21*u,-15),keyframe(5*u,4*u,8,1.1),keyframe(10*u,-9*u,7),keyframe(15*u,3*u)],b:[keyframe(20*u,0),keyframe(20*u,1*u,9),keyframe(20*u,0)]};
      case 'pivot':return {mid,mate:!!(row.mate||row.accent),a:[keyframe(-11*u,0,-35),keyframe(-2*u,-5*u,12,1.04),keyframe(7*u,0,63),keyframe(7*u,0,52)],b:[keyframe(19*u,0),keyframe(20*u,0,7),keyframe(19*u,0)]};
      case 'grow':return {mid,mate:!!(row.mate||row.accent),a:[keyframe(-6*u,6*u,0,.46),keyframe(0,1*u,-7,.83),keyframe(2*u,-5*u,0,1.17),keyframe(2*u,-3*u,0,1.06)],b:[keyframe(22*u,0,0,.76),keyframe(22*u,0,0,.98)]};
      case 'follow':return {mid,mate:true,a:[keyframe(-21*u,1*u,-16,.86),keyframe(-12*u,-14*u,-18,.94),keyframe(0,-19*u,-13),keyframe(9*u,-9*u,17),keyframe(clamp(x,9*u,19*u),clamp(y,-8*u,5*u),24,.86)],b:[keyframe(20*u,7*u,0,.91),keyframe(20*u,7*u,0,.91),keyframe(20*u,7*u,9),keyframe(20*u,7*u,0)]};
      case 'reveal':return {mid,mate:true,a:[keyframe(-10*u,0,-10,.62,.06),keyframe(-5*u,-4*u,-3,.88,.57),keyframe(7*u,-12*u,10,1.03),keyframe(9*u,-3*u,0)],b:[keyframe(6*u,6*u),keyframe(1*u,6*u,-8),keyframe(-13*u,8*u,-10,.85)]};
      case 'tap':return {mid,mate:true,a:[keyframe(-18*u,-7*u,-17),keyframe(-6*u,1*u,7),keyframe(-12*u,-7*u,-15),keyframe(-4*u,2*u,9),keyframe(-11*u,-6*u,0)],b:[keyframe(14*u,2*u),keyframe(15*u,2*u,10,1.1),keyframe(14*u,2*u),keyframe(16*u,2*u,8,1.08),keyframe(14*u,2*u)]};
      case 'pour':return {mid,mate:true,a:[keyframe(-17*u,-6*u,-10),keyframe(-10*u,-12*u,34),keyframe(-7*u,-11*u,68),keyframe(-14*u,-4*u,20)],b:[keyframe(14*u,7*u),keyframe(14*u,7*u),keyframe(12*u,7*u,0,1.10),keyframe(12*u,6*u)]};
      default:return {mid,mate:!!(row.mate||row.accent),a:[keyframe(-clamp(Math.abs(x),15*u,23*u),0,-9,.9),keyframe(0,y*.38,-4),keyframe(clamp(Math.abs(x),10*u,22*u),y*.65,0)],b:[keyframe(-7*u,1*u,0,.82),keyframe(4*u,y*.25,4,.90),keyframe(0,y*.35,0,.94)]};
    }
  }
  function choreography(row,width) {
    const spec=fallbackChoreography(row,width);
    if(!row.beats&&!row.result)return spec;
    const track=(values,fallback)=>{
      if(!Array.isArray(values)||values.length<2)return fallback;
      return values.map(([offset,x,y,r,scale,opacity])=>{
        const pad=Math.min(17,11*scale+1);
        const dx=(clamp(spec.mid.x+x,pad,100-pad)-spec.mid.x)*width/100;
        const dy=(clamp(spec.mid.y+y,pad,100-pad)-spec.mid.y)*width/100;
        return {...keyframe(dx,dy,r,scale,opacity),offset};
      });
    };
    return {...spec,
      a:track(row.beats?.actor,spec.a), b:track(row.beats?.mate,spec.b),
      mate:spec.mate||!!row.beats?.mate||!!row.mate,
      result:!!row.result,
      c:track(row.beats?.result,[
        {...keyframe(width*.12,0,0,.84,0),offset:0},
        {...keyframe(width*.12,0,0,.84,0),offset:.65},
        {...keyframe(width*.12,0,0,.95,1),offset:1}
      ])
    };
  }

  function create({app, words, gallery, e, icon, link, noMatch, pronounce, stopSound, fold}) {
    const pics=new Map(gallery.map(g=>[g.id,g]));
    const cards=new Map(words.map(w=>[w.id,w]));
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    let actions=[], ticket=0, playTicket=0, current='', remembered=false, mutedMotion=false;
    let query='', page=1, row=null, word=null, mode='idle';
    const el=(sel)=>app.querySelector(sel);
    const button=(act,text,css='',attrs='')=>`<button class="btn ${css}" type="button" data-loci-action="${act}" ${attrs}>${text}</button>`;
    function clean() {
      playTicket++;
      for (const animation of actions) animation.cancel();
      actions=[];
      mode='idle';
    }
    function reset() {
      clean();ticket++;current='';remembered=false;row=null;word=null;
    }
    function changeMode(next, status='') {
      mode=next;
      const stage=el('#lociStage'), line=el('#lociStatus');
      if (stage) stage.dataset.state=next;
      if (line) line.textContent=status;
      const play=el('[data-loci-action=play]'), pause=el('[data-loci-action=pause]'), stop=el('[data-loci-action=stop]'), replay=el('[data-loci-action=replay]');
      if (play) {
        play.disabled=['loading','playing','paused'].includes(next);
        play.querySelector('span').textContent=media.matches||mutedMotion?'Xem hai tư thế':'Phát động tác';
      }
      if (pause) {
        pause.disabled=!['playing','paused'].includes(next);
        pause.textContent=next==='paused'?'Tiếp tục':'Tạm dừng';
      }
      if (stop) stop.disabled=next==='idle';
      if (replay) replay.disabled=next==='idle'||next==='loading';
    }
    function stop() {
      clean();
      const layer=el('.loci-canvas');
      if (layer) {layer.replaceChildren();layer.hidden=true;}
      const rail=el('.loci-motion-rail');if(rail)rail.hidden=true;
      changeMode('idle');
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
        <h1>LOCI động</h1><p>Nhìn mốc, phát động tác rồi tự nhớ. Mẹo gợi âm không thay cho audio và IPA.</p></div></div>
        <div class="loci-filters filters">
          <label class="search">${icon('search')}<input type="search" id="lociSearch" autocomplete="off" placeholder="Tìm từ, nghĩa hoặc số" aria-label="Tìm từ, nghĩa, địa điểm hoặc số mốc LOCI"></label>
          <label><span class="sr-only">Chọn trang LOCI</span><select id="lociPage" aria-label="Chọn trang LOCI">${Array.from({length:groups},(_,i)=>`<option value="${i+1}" ${n===i+1?'selected':''}>Trang ${pad(i+1,2)} · ${pad(i*10+1)}–${pad(Math.min(index.count,(i+1)*10))}</option>`).join('')}</select></label>
        </div>
        <p id="lociCount" class="loci-status" role="status"></p>
        <section id="lociItems" class="loci-grid" aria-label="Mốc LOCI theo trang"></section>
        <nav id="lociPagination" class="split pagination" aria-label="Phân trang LOCI"></nav></section>`;
      results();
    }
    function detailHead(w) {
      return `<div class="page-head"><div class="loci-breadcrumb">
        ${link(pageRoute(pageOf(w.id)),icon('prev')+' Danh sách','small ghost')}
        <span class="eyebrow">LOCI động · Mốc ${w.id}</span>
        ${!remembered && row?.cue ? `<p class="loci-topcue"><strong lang="en">${e(w.word)}</strong> · Gợi âm: ${e(row.cue.slice(0,85))}${row.cue.length>85?'…':''}</p>` : ''}</div>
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
      stopSound();stop();
      if (remembered) {
        app.innerHTML=`<section class="loci-detail">${detailHead(w)}
         <section class="panel loci-recall">
          <p class="eyebrow">${e(w.route||'Tuyến trí nhớ')} · Mốc ${w.id}</p><h1>${e(w.locus)}</h1>
          <p>Nhìn lại mốc trong đầu. Từ tiếng Anh, cách đọc và nghĩa của cảnh ở đây là gì?</p>
          <div class="actions">${button('reveal','Hiện lại cảnh và đáp án','primary')}</div>
         </section>${detailNav(w)}</section>`;
        return;
      }
      if (!p) {
        app.innerHTML=`<section class="loci-detail">${detailHead(w)}<p class="notice" role="status">Đang tải một nhóm mốc…</p></section>`;
        return;
      }
      const pic=pics.get(w.id);
      const cue=p.cue?.trim();
      app.innerHTML=`<section class="loci-detail">${detailHead(w)}
        <div class="loci-layout">
          <figure class="loci-figure panel">
            <div class="loci-stage" id="lociStage" data-state="idle" data-word="${w.id}" data-motion="${e(p.motion)}">
              <img class="loci-backdrop" decoding="async" width="640" height="640" src="${e(pic?.image)}" alt="${e(pic?.alt||'')}">
              <div class="loci-motion-rail" aria-hidden="true" hidden></div>
              <div class="loci-canvas" hidden aria-hidden="true"></div>
            </div>
            <figcaption>Tranh nền giữ nguyên. Phát để xem minh họa chuyển động: <strong>${e(p.actor)}</strong>${p.accent && (p.mate||['001','077','078','201'].includes(w.id))?' · '+e(p.accent):''}${p.resultName?' → '+e(p.resultName):''}.</figcaption>
            <div class="loci-controls actions">
              ${button('play',icon('play')+'<span>'+(media.matches||mutedMotion?'Xem hai tư thế':'Phát động tác')+'</span>','primary small')}
              ${button('pause','Tạm dừng','small','disabled')}
              ${button('replay',icon('replay')+' Phát lại','small','disabled')}
              ${button('stop','Dừng','small ghost','disabled')}
              ${button('toggle',mutedMotion?'Bật chuyển động':'Chỉ xem tĩnh','small ghost','aria-pressed="'+mutedMotion+'"')}
            </div>
            <p class="loci-status" id="lociStatus" role="status" aria-live="polite"></p>
          </figure>
          <article class="loci-notes panel">
            <span class="eyebrow">${e(w.pos)} · Mốc ${w.id}</span>
            <h1 lang="en">${e(w.word)}</h1><p><strong>${e(w.meaning)}</strong></p>
            <div class="loci-phonetics">
              <div class="loci-cue"><strong>Gợi âm tiếng Việt · không phải phiên âm chuẩn</strong>
              <p>${e(cue||'Không có móc âm tiếng Việt đủ sát. Ưu tiên nghe mẫu.')} </p>
              ${p.soundNote?`<p>${e(p.soundNote)}</p>`:''}<details><summary>Cách đọc mẹo gợi âm</summary><p>Chữ HOA gợi nhịp nhấn. Âm trong ngoặc cần giữ gọn, không thêm tiếng. Dấu của chữ Việt trong từ móc không phải thanh điệu tiếng Anh.</p></details></div>
              <div class="loci-sound"><strong>Phiên âm và mẫu nghe</strong>${pronounce(w)}</div>
            </div>
            <ol class="loci-recipe">
              <li class="loci-step"><strong>Đặt ở đâu?</strong><p>${e(w.locus)}${w.route?' · '+e(w.route):''}</p></li>
              <li class="loci-step"><strong>Điều gì xảy ra?</strong><p>${e(p.story)}</p></li>
              <li class="loci-step"><strong>Nối với nghĩa</strong><p><b>${e(w.meaning)}</b> · Nhìn mốc, tự gọi lại từ và nghĩa. Khi luyện phát âm, đối chiếu IPA và audio.</p></li>
            </ol>
            <div class="actions">${button('recall',icon('replay')+' Tự nhớ','small')}
              ${link('learn/'+w.id,icon('book')+' Thẻ học','small ghost')}</div>
          </article>
        </div>${detailNav(w)}</section>`;
      if (media.matches) changeMode('idle','Đang theo cài đặt giảm chuyển động của thiết bị.');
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
        if(!row || !modes[row.motion])throw Error('Missing or unsupported cue');
        detail();
      }).catch(()=>{
        if(thisTicket!==ticket || current!==sub)return;
        app.innerHTML=`<section class="loci-detail">${detailHead(word)}
          <p role="status" class="notice">Không tải được dữ liệu mốc này. Thử tải lại hoặc mở thẻ học.</p>
          <div class="actions">${button('retry','Tải lại mốc','primary small')}${link('learn/'+word.id,'Mở thẻ học','small')}</div>
          ${detailNav(word)}</section>`;
      });
    }
    function mark(uri,label,kind) {
      const nt=typeof uri==='string'&&markPath.test(uri)?uri:'';
      const art=nt && (window.VOCA_LOCI_MARKS?.[nt] || nt);
      const built=()=>window.VocaIcons?.draw(label,kind) || '<span class="loci-missing-shape">●</span>';
      if(!art) return built();
      return `<img draggable="false" src="${e(art)}" width="100" height="100" alt="">`;
    }
    function token(cls, x,y, html, ghost=false) {
      return `<div class="loci-token ${cls} ${ghost?'loci-ghost':''}" style="left:${x}%;top:${y}%">
        <div class="loci-sprite">${html}</div></div>`;
    }
    function overlayEffect(metric, mode) {
      if (row?.id==='258') return `<svg class="loci-effect loci-signal loci-fee-coin" viewBox="0 0 100 100" aria-hidden="true" style="left:${metric.x+18}%;top:${metric.y+7}%"><circle cx="50" cy="50" r="13" fill="#ffe07a" stroke="#563016" stroke-width="5"/><path d="M51 41l-5 15" stroke="#945f2b" stroke-width="4" stroke-linecap="round"/></svg>`;
      if (row?.id==='103') return `<svg class="loci-effect loci-signal loci-tray" viewBox="0 0 100 100" aria-hidden="true" style="left:${metric.x}%;top:${metric.y-7}%"><path d="M20 33h60v33H20Z" rx="5" fill="#f2bf6b" stroke="#334547" stroke-width="5"/><path d="M20 41h60m-30 1v24" stroke="#705236" stroke-width="3"/></svg>`;
      if (mode==='join' || mode==='separate') return `<svg class="loci-effect loci-signal" viewBox="0 0 100 100" aria-hidden="true" style="left:${metric.x}%;top:${metric.y}%"><path d="M50 12v16m27-7-11 12m22 18H73M20 21l12 11M11 51h17m48 27L65 66M49 87V73M23 79l10-11" fill="none" stroke="#fff9d9" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="51" r="9" fill="#f5a63f"/></svg>`;
      if (['077','078','201'].includes(row?.id)) return '';
      if (mode==='pour') return `<svg class="loci-effect loci-signal" viewBox="0 0 100 100" aria-hidden="true" style="left:${metric.x}%;top:${metric.y}%"><path d="M40 29q19 20 3 29q-14 2-13-10q1-7 10-19m20 22q16 17 4 24q-12 2-12-8q0-8 8-16" fill="#6bbcd8" stroke="#103f47" stroke-width="3"/></svg>`;
      return `<svg class="loci-effect loci-signal" viewBox="0 0 100 100" aria-hidden="true" style="left:${metric.x}%;top:${metric.y}%"><path d="M21 50h52L55 32m18 18L55 69" fill="none" stroke="#fff5cc" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    async function play() {
      if (!row || remembered)return;
      stop();
      const run=playTicket;
      const stage=el('#lociStage'), canvas=el('.loci-canvas'), rail=el('.loci-motion-rail');
      if(!stage||!canvas)return;
      const art=mark(row.mark,row.actor,'actor');
      const sphere='<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="#fff4db" stroke="#374145" stroke-width="4"/><circle class="loci-coated" cx="50" cy="50" r="36" fill="#e97152"/><path d="M28 44q1-13 15-17" fill="none" stroke="#fff6dd" stroke-width="6" stroke-linecap="round"/></svg>';
      const plate='<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#214f60" stroke-width="3.5" stroke-linejoin="round"><g class="loci-intact"><circle cx="48" cy="48" r="36" fill="#c9f2ee"/><circle cx="48" cy="48" r="26" fill="#f0fffa"/><path d="M28 44q4-12 14-15" stroke="#fff" fill="none"/></g><g class="loci-fragments" fill="#afdedc"><path d="M17 16l18 4 3 20-21-9Z"/><path d="M48 13l20 1-4 23-21 1Z"/><path d="M72 23l13 17-4 17-17-8Z"/><path d="M37 47l23-4 4 16-17 14-12-10Z"/><path d="M14 46l14 8 1 19-16-9Z"/><path d="M65 68l18-7-3 21-18 8Z"/><path d="M45 77l6 13-19 1 3-13Z"/></g></svg>';
      const tea='<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#59402e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M65 43q27-10 24 8q-1 15-23 16" fill="none"/><ellipse cx="47" cy="76" rx="39" ry="8" fill="#ead9b3"/><path d="M19 38h53q-1 35-25 37q-26-1-28-37Z" fill="#f3c275"/><ellipse cx="45" cy="38" rx="26" ry="5" fill="#9f633e"/><path d="M40 29q-10-10 2-14q8-4 3-10m8 21q14-7 8-16" fill="none" stroke="#fff6d9" stroke-width="5"/></svg>';
      const exactCoins=()=>window.VocaIcons?.draw('đồng xu','actor')||'';
      const partner=row.mate?mark(row.mate,row.accent||row.actor,'mate'):
        row.id==='001'?sphere:row.id==='077'?plate:row.id==='078'?tea:row.id==='201'?exactCoins():'';

      const spec=choreography(row,stage.getBoundingClientRect().width);
      const {mid}=spec;
      const outcome=spec.result?mark(row.result,row.resultName||'kết quả','result'):'', custom=!!row.beats;
      const make=(ghost)=>token('loci-actor',mid.x,mid.y,art,ghost)
        +(spec.mate&&partner?token('loci-mate',mid.x,mid.y,partner,ghost):'')
        +(spec.result?token('loci-result',mid.x,mid.y,outcome,ghost):'');
      const still=media.matches||mutedMotion||typeof Element.prototype.animate!=='function';
      const bgPath=/^assets\/loci\/(258|363)-bg\.svg$/.test(row.background||'') ? row.background : '';
      const cleanPlate=bgPath?(window.VOCA_LOCI_MARKS?.[bgPath]||bgPath):'';
      const backdrop=cleanPlate?`<img class="loci-play-bg" decoding="async" src="${e(cleanPlate)}" alt="" width="640" height="640">`:'';
      canvas.innerHTML=backdrop+(still?make(true):'')+make(false)+(custom&&spec.result?'':(['103','258','363'].includes(row.id)?overlayEffect(mid,row.motion):''));
      canvas.querySelector('.loci-play-bg')?.addEventListener('error',event=>event.target.remove(),{once:true});
      canvas.hidden=true;
      if (rail) {rail.hidden=true;rail.textContent='Minh họa động tác';}
      changeMode('loading','Đang tải hình cho riêng mốc này.');
      function ready(image) {
        if(typeof image.decode==='function') return image.decode();
        if(image.complete) return image.naturalWidth?Promise.resolve():Promise.reject(Error('Image unavailable'));
        return new Promise((done,fail)=>{image.addEventListener('load',done,{once:true});image.addEventListener('error',fail,{once:true});});
      }
      try {await Promise.all(Array.from(canvas.querySelectorAll('img'),ready));}
      catch {
        if(run===playTicket&&stage.isConnected) {
          stop();
          changeMode('idle','Không tải được lớp chuyển động của mốc. Tranh tĩnh vẫn có thể xem.');
        }
        return;
      }
      if(run!==playTicket||!stage.isConnected)return;
      canvas.hidden=false;
      if(rail)rail.hidden=false;
      const actor=canvas.querySelector('.loci-actor:not(.loci-ghost) .loci-sprite');
      const mate=canvas.querySelector('.loci-mate:not(.loci-ghost) .loci-sprite');
      const result=canvas.querySelector('.loci-result:not(.loci-ghost) .loci-sprite');
      function fallback(elm,label,kind) {
        const image=elm?.querySelector('img');
        if(image) image.addEventListener('error',()=>{
          if(!stage.isConnected)return;
          stop();
          changeMode('idle','Không tải được một lớp chuyển động của mốc. Bạn vẫn có thể xem tranh tĩnh.');
        },{once:true});
      }
      for(const n of canvas.querySelectorAll('.loci-actor .loci-sprite')) fallback(n,row.actor,'actor');
      for(const n of canvas.querySelectorAll('.loci-mate .loci-sprite'))fallback(n,row.accent||row.actor,'mate');
      for(const n of canvas.querySelectorAll('.loci-result .loci-sprite'))fallback(n,row.resultName||'kết quả','result');
      if(still) {
        const final=(node,frames,k)=>{if(node){node.style.transform=frames[k].transform;node.style.opacity=frames[k].opacity;}};
        const ghostA=canvas.querySelector('.loci-ghost.loci-actor .loci-sprite');
        const ghostB=canvas.querySelector('.loci-ghost.loci-mate .loci-sprite');
        final(ghostA,spec.a,0);final(ghostB,spec.b,0);
        const ghostC=canvas.querySelector('.loci-ghost.loci-result .loci-sprite');
        if(spec.result){final(ghostC,spec.c,0);final(result,spec.c,spec.c.length-1);}
        final(actor,spec.a,spec.a.length-1);final(mate,spec.b,spec.b.length-1);
        const paint0=ghostB?.querySelector('.loci-coated');if(paint0)paint0.style.opacity='0';
        const shard0=ghostB?.querySelector('.loci-fragments'), intact1=mate?.querySelector('.loci-intact');
        if(shard0)shard0.style.opacity='0';
        if(intact1)intact1.style.opacity='0';
        changeMode('complete','Đang xem tĩnh: hình mờ là tư thế đầu, hình rõ là tư thế cuối.');
        return;
      }
      const duration=2400;
      const options={duration,fill:'both',iterations:1,easing:'cubic-bezier(.30,.02,.25,1)'};
      actions.push(actor.animate(spec.a,options));
      if(mate)actions.push(mate.animate(spec.b,options));
      if(result)actions.push(result.animate(spec.c,options));
      const intact=mate?.querySelector('.loci-intact'), shards=mate?.querySelector('.loci-fragments');
      if(intact && shards) {
        actions.push(intact.animate([{opacity:1},{opacity:1,offset:.66},{opacity:0,offset:.70},{opacity:0}],options));
        actions.push(shards.animate([{opacity:0,transform:'scale(.7)'},{opacity:0,transform:'scale(.7)',offset:.66},{opacity:1,transform:'scale(1.15)',offset:.79},{opacity:1,transform:'scale(1)'}],options));
      }
      const coating=mate?.querySelector('.loci-coated');
      if(coating)actions.push(coating.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 100% 0 0)',offset:.25},{clipPath:'inset(0 45% 0 0)',offset:.58},{clipPath:'inset(0 0 0 0)'}],options));
      const signal=canvas.querySelector('.loci-signal');
      if(signal) {
        const isFee=signal.classList.contains('loci-fee-coin');
        const isTray=signal.classList.contains('loci-tray');
        const keyframes = isFee ? [{opacity:0,translate:'2px -36px'},{opacity:0,translate:'2px -36px',offset:.73},{opacity:1,translate:'2px -30px',offset:.80},{opacity:1,translate:'0 2px',offset:.94},{opacity:1,translate:'0 5px'}] :
          isTray ? [{opacity:1,translate:'0 14px'},{opacity:1,translate:'0 14px',offset:.35},{opacity:1,translate:'0 -5px'}] :
          [{opacity:0},{opacity:0,offset:.43},{opacity:1,offset:.70},{opacity:0}];
        actions.push(signal.animate(keyframes,options));
      }
      const running=actions[0];
      running.addEventListener('finish',()=>{
        if (actions[0]!==running || !stage.isConnected)return;
        for(const a of actions) {
          try {a.commitStyles();} catch {}
          a.cancel();
        }
        actions=[];
        changeMode('complete',row.resultName?'Đã phát xong: '+row.resultName+'. Bạn có thể thử tự nhớ.':'Đã phát xong. Bạn có thể phát lại hoặc thử tự nhớ.');
      },{once:true});
      changeMode('playing','Đang phát một lần: '+modes[row.motion]+'.');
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
        case 'play': case 'replay': play();break;
        case 'pause':
          if(mode==='playing'){actions.forEach(a=>a.pause());changeMode('paused','Đã tạm dừng.');}
          else if(mode==='paused'){actions.forEach(a=>a.play());changeMode('playing','Đang tiếp tục.');}
          break;
        case 'stop': stopSound();stop();break;
        case 'toggle':
          mutedMotion=!mutedMotion;stopSound();stop();
          control.setAttribute('aria-pressed',String(mutedMotion));
          control.textContent=mutedMotion?'Bật chuyển động':'Chỉ xem tĩnh';
          changeMode('idle',mutedMotion?'Bạn đã chọn xem tĩnh cho lượt mở này.':(media.matches?'Thiết bị vẫn đang giảm chuyển động.':'Đã cho phép phát động tác.'));
          break;
        case 'recall': remembered=true;detail();el('.loci-recall h1')?.setAttribute('tabindex','-1');el('.loci-recall h1')?.focus();break;
        case 'reveal': remembered=false;detail();el('.loci-notes h1')?.setAttribute('tabindex','-1');el('.loci-notes h1')?.focus();break;
        case 'retry': show(current);break;
        case 'prev-results': page--;results();el('#lociCount')?.scrollIntoView({block:'nearest'});break;
        case 'next-results': page++;results();el('#lociCount')?.scrollIntoView({block:'nearest'});break;
      }
    });
    media.addEventListener?.('change',()=>{if(current){stopSound();stop();if(media.matches)changeMode('idle','Đang theo cài đặt giảm chuyển động của thiết bị.');}});
    const deactivate=()=>{if(current){stopSound();stop();}};
    window.addEventListener('pagehide',deactivate);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)deactivate();});
    return { reset, stop, show };
  }
  window.VocaMotion={create,allowed,pageOkay,modes};
})();
