/* Voca | Vietnamese learner UI. No external APIs, trackers, or server required. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const C = window.VocaCore;
  const words = window.VOCA_WORDS;
  if (!C || !Array.isArray(words) || words.length !== 600 ||
      words.some((w,i) => w.id !== String(i + 1).padStart(3, '0'))) {
    app.innerHTML = '<section class="panel empty"><h1>Không tải được khóa học</h1><p>Hãy giải nén trọn bộ Voca, rồi mở lại trang.</p></section>';
    return;
  }
  const e = C.escape;
  const two = n => String(n).padStart(2, '0');
  const byId = new Map(words.map(w => [w.id, w]));
  const gallery = window.VOCA_GALLERY || [];
  const guides = window.VOCA_GUIDE || [];
  const legacyIllustrated = Array.isArray(window.VOCA_ILLUSTRATED) ? window.VOCA_ILLUSTRATED : [];
  const storybook = new Map();
  for (const entry of (Array.isArray(window.VOCA_STORYBOOK)?window.VOCA_STORYBOOK:[])) {
    const w=byId.get(entry?.id), m=entry?.mnemonic, path="assets/storybook/"+entry?.id+".webp";
    if(!w || +w.id<=10 || storybook.has(w.id) || entry.image!==path ||
       typeof entry.alt!=="string" || !entry.alt.trim() || entry.alt.length>420 ||
       !m || m.locus!==w.locus || m.meaning!==w.meaning ||
       typeof m.cue!=="string" || m.cue.length>300 ||
       typeof m.action!=="string" || !m.action.trim() || m.action.length>620)continue;
    const raw=window.VOCA_STORYBOOK_IMAGES?.[w.id];
    const image=typeof raw==="string"&&/^data:image\/webp;base64,[a-z0-9+/]+=*$/i.test(raw)?raw:path;
    storybook.set(w.id,{id:w.id,image,alt:entry.alt,mnemonic:m,storybook:true});
  }
  const illustrated = legacyIllustrated.map(old=>storybook.has(old.id)?{...old,...storybook.get(old.id)}:old);
  const recallMemory=(w,fallback)=>storybook.get(w.id)?.mnemonic || (!fallback&&window.VocaAudio?.legacyMemory(w.id,w.locus,w.meaning)) || {
    locus:w.locus,meaning:w.meaning,cue:fallback?.cue??w.cue,action:fallback?.story??w.scene
  };
  const afterAnswerMemory = w => storybook.get(w.id)?.mnemonic
    || window.VocaAudio?.originalEdition(w.id,w.locus,w.meaning)?.memory || {action:w.scene};
  const swipeHint = '<p class="swipe-hint muted">Vuốt trái để tới mốc sau, vuốt phải để quay lại.</p>';
  const newById = new Map(illustrated.map(entry => [entry.id,entry]));
  const galleryPageCount = 1 + Math.ceil(illustrated.length/10);
  const galleryHref = page => page === 1 ? 'gallery' : 'gallery/page/' + two(page);
  const files = { pdf: 'assets/original/10-tu-dau.pdf', zip:'assets/original/10-tranh.zip', ...window.VOCA_FILES };
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const action = (id, label, cls = '', attrs = '') =>
    `<button type="button" class="btn ${cls}" data-action="${id}" ${attrs}>${label}</button>`;
  const link = (hash, label, cls = '') => `<a class="btn ${cls}" href="#${hash}">${label}</a>`;
  const head = (title, subtitle, controls = '') =>
    `<div class="page-head"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="actions">${controls}</div></div>`;
  const notFound = () => `<section class="empty panel"><h1>Không tìm thấy mục này</h1>${link('words','Về danh sách từ','primary')}</section>`;
  let memoryOnly = false, timer;
  let state = C.blankState();
  let view = '', sub = '', hidden = false, quiz = null, review = null;
  let filters = { status:'', group:'', query:'', page:0 };
  let quizSettings = {group:'', count:10, direction:'en'};
  const perPage = 20;
  const synth = window.speechSynthesis;
  let utterance = null, visibleLociMemory=null;

  function notify(message) {
    const t = $('#toast');
    if (!t) return;
    clearTimeout(timer);
    t.hidden = false;
    t.textContent = message;
    timer = setTimeout(() => { t.hidden = true; t.textContent = ''; }, 3300);
  }
  function stopSound() {
    if (utterance) { utterance = null; synth?.cancel(); }
    window.VocaAudio?.stop();
  }
  function speak(w, guide = false, memory = recallMemory(w)) {
    stopSound();
    if (!synth || !window.SpeechSynthesisUtterance) return notify('Thiết bị chưa hỗ trợ giọng máy. Hãy dùng liên kết từ điển.');
    const voices = synth.getVoices();
    const code = guide ? 'vi' : 'en';
    const matching = voices.filter(v => v.localService===true && v.lang.toLowerCase().split(/[-_]/)[0] === code);
    const voice = matching.find(v => v.lang.toLowerCase() === (guide ? 'vi-vn' : 'en-us')) || matching[0];
    if (!voice) return notify(guide ? 'Chưa có giọng tiếng Việt ngoại tuyến trên thiết bị.' : 'Chưa có giọng tiếng Anh. Hãy nghe từ điển.');
    const text = guide ? [memory.locus, memory.cue, memory.action, 'Nghĩa cần nhớ: '+memory.meaning].filter(Boolean).join('. ') : (w.speech || w.word);
    const msg = new SpeechSynthesisUtterance(text);
    msg.lang = voice.lang;
    msg.voice = voice;
    msg.rate = guide ? 0.99 : 0.88;
    msg.onerror = () => {
      if (utterance === msg) { utterance = null; notify('Không phát được giọng máy. Hãy thử nghe từ điển.'); }
    };
    msg.onend = () => { if (utterance === msg) utterance = null; };
    utterance = msg;
    try { synth.speak(msg); } catch { msg.onerror(); }
  }
  function storageWarning() {
    memoryOnly = true;
    if (!$('#storage-warning')) {
      const node = document.createElement('p');
      node.id = 'storage-warning';
      node.className = 'notice';
      node.setAttribute('role','status');
      node.textContent = 'Không thể lưu vào trình duyệt này. Tiến độ mới chỉ có trong lần mở này.';
      app.before(node);
    }
  }
  function refresh() {
    if (memoryOnly) return;
    try { state = C.parseState(localStorage.getItem(C.KEY)); }
    catch { storageWarning(); }
  }
  function change(fn) {
    refresh();
    const result = fn(state);
    if (!memoryOnly) {
      try { localStorage.setItem(C.KEY, JSON.stringify(state)); }
      catch { storageWarning(); }
    }
    return result;
  }
  const stats = () => ({
    known:words.filter(w => C.card(state, w.id).known).length,
    saved:words.filter(w => C.card(state,w.id).saved).length,
    due:C.dueList(words, state).length
  });
  const text = (selector, value) => { const el = $(selector); if (el) el.textContent = value; };
  function home() {
    app.replaceChildren($('#home-template').content.cloneNode(true));
    const w = byId.get(state.last) || words[0];
    const progress = stats();
    $('#continue').href = '#learn/' + w.id;
    text('#startLabel', state.last ? 'Học tiếp' : 'Bắt đầu học');
    text('#resumeWord', w.word);
    text('#resumeGroup', two(w.group));
    text('#resumeId', w.id);
    text('#resumeIPA', w.ipaUS || w.ipaUK);
    text('#homePoint', w.locus);
    text('#homeMeaning', w.meaning);
    text('#learned', progress.known);
    text('#due', progress.due);
    text('#saved', progress.saved);
    $('#homeProgress').value = progress.known;
    $('#homeStrip').innerHTML = words.filter(x => x.group === w.group).map(x =>
      `<a href="#learn/${x.id}" class="${x.id === w.id ? 'current' : ''} ${C.card(state,x.id).known ? 'done' : ''}"
        aria-label="Mốc ${x.id}: ${e(x.word)}" title="${e(x.word)}">
        <span>${two(x.point || ((Number(x.id)-1)%10 + 1))}</span><strong lang="en">${e(x.word)}</strong></a>`
    ).join('');
  }
  const groupOptions = (value, placeholder='Tất cả nhóm') => `<option value="">${placeholder}</option>` +
    words.filter((w,i) => i % 10 === 0).map(w => `<option value="${w.group}" ${Number(value) === w.group ? 'selected' : ''}>Nhóm ${two(w.group)} · ${w.id}–${String(Number(w.id)+9).padStart(3,'0')}</option>`).join('');
  function saveButton(w, short = false) {
    const saved = !!C.card(state, w.id).saved;
    const label = saved ? 'Bỏ lưu' : 'Lưu từ';
    return action('save', icon('bookmark') + (short ? '' : saved ? 'Đã lưu' : 'Lưu từ'),
      (short ? 'icon-btn ' : 'small ') + (saved ? 'saved' : ''),
      `data-id="${w.id}" aria-pressed="${saved}" aria-label="${label} ${e(w.word)}" title="${label}"`);
  }
  function list() {
    app.innerHTML = head('Danh sách từ','TOEIC 600 · 60 nhóm, mỗi nhóm 10 mốc.',
      link('learn/' + (byId.get(state.last)?.id || '001'), icon('book') + (state.last ? 'Học tiếp' : 'Bắt đầu học'), 'primary')) +
      `<div class="filters">
        <label class="search">${icon('search')}<input id="search" type="search" autocomplete="off" value="${e(filters.query)}" aria-label="Tìm từ, nghĩa, mốc hoặc số" placeholder="Tìm từ, nghĩa, mốc hoặc số"></label>
        <select id="groupFilter" aria-label="Chọn nhóm">${groupOptions(filters.group)}</select>
        <select id="stateFilter" aria-label="Trạng thái">
          ${[['','Tất cả từ'],['saved','Đã lưu'],['known','Đã nhớ'],['due','Đến hạn ôn'],['new','Chưa đánh giá']].map(([value,label]) =>
            `<option value="${value}" ${value === filters.status ? 'selected' : ''}>${label}</option>`).join('')}
        </select>
      </div><div class="split"><p id="count" aria-live="polite" class="muted"></p>
      ${action('clear-filters','Xóa lọc','small ghost')}</div><div id="results"></div>`;
    fillResults();
  }
  function fillResults() {
    const rows = C.filter(words,state,filters.status,filters.group,filters.query);
    const pages = Math.max(1,Math.ceil(rows.length/perPage));
    filters.page = Math.max(0,Math.min(pages-1,filters.page));
    const offset = filters.page * perPage;
    const slice = rows.slice(offset,offset+perPage);
    text('#count',rows.length ? `${offset+1}–${offset+slice.length} trong ${rows.length} mốc` : 'Không có kết quả');
    const row = w => `<article class="word-row">
        <span class="num">#${w.id}</span><div><h3><a href="#learn/${w.id}" lang="en">${e(w.word)}</a></h3><span class="muted">${e(w.pos)}</span></div>
        <div class="pron">${e(w.ipaUS || w.ipaUK)}</div><p>${e(w.meaning)}</p>
        <div class="actions">${saveButton(w,true)}${link('learn/'+w.id,icon('next')+`<span class="sr-only">Học ${e(w.word)}</span>`,'icon-btn')}</div>
      </article>`;
    $('#results').innerHTML = rows.length
      ? `<div class="word-list">${slice.map(row).join('')}</div>` + (pages > 1 ?
      `<div class="split pagination">${action('back-page',icon('prev')+' Trước','',filters.page === 0 ? 'disabled':'')}
      <span>${filters.page+1} / ${pages}</span>${action('next-page','Sau '+icon('next'),'',filters.page+1===pages ? 'disabled':'')}</div>` : '')
      : `<div class="panel empty"><h2>Chưa có từ phù hợp</h2><p>${filters.status==='saved'?'Chạm vào biểu tượng đánh dấu bên cạnh từ bạn cần lưu.':'Thử từ khóa khác hoặc xóa bộ lọc.'}</p>
      ${action('clear-filters','Xem tất cả từ','primary')}</div>`;
  }
  function pageNav(section, row, items, final, label) {
    const i = items.findIndex(x => x.id === row.id);
    return `<div class="split pagination">
      ${i>0 ? link(section+'/'+items[i-1].id,icon('prev')+' Trước') : link(section==='learn'?'words':'gallery',icon('prev')+' Danh sách')}
      <span class="muted">${i+1} / ${items.length}</span>
      ${i+1<items.length ? link(section+'/'+items[i+1].id,'Tiếp '+icon('next'),'primary') : link(final,label+' '+icon('next'),'primary')}</div>`;
  }
  function sourceButton(w) {
    if (!/^https:\/\//i.test(w.source)) return '';
    const sense = w.id === '103' ? ' · tính từ /s/' : w.id === '104' ? ' · động từ /z/' : '';
    return `<a class="btn small" href="${e(w.source)}" rel="noopener noreferrer" target="_blank">${icon('external')}Nghe từ điển${sense}</a>`;
  }
  function memoryLine(w) {
    return `<p class="eyebrow">Nhóm ${two(w.group)} · Mốc ${w.id}</p><h2>${e(w.locus)}</h2>
      ${w.route ? `<p class="muted">${w.locusSuggested ? 'Tuyến gợi ý: ' : 'Tuyến: '}${e(w.route)}</p>` : ''}`;
  }
  function scheduleText(w) {
    const c = C.card(state, w.id);
    if (!Number.isFinite(c.due)) return '';
    return C.isDue(state,w.id) ? 'Cần ôn lại' : 'Ôn lại ' + new Date(c.due).toLocaleDateString('vi-VN');
  }
  function moreSources(w) {
    const reading = [...new Set([...(w.ipaSources || []), ...(w.homophoneSources || [])])]
      .filter(url => url !== w.source && /^https:\/\//i.test(url));
    if (!reading.length) return '';
    return `<details><summary>Nguồn nghe bổ sung</summary><div class="actions">${reading.map(href => {
      const source = new URL(href);
      const label = source.pathname.split('/').filter(Boolean).pop()?.replace(/-/g,' ');
      const accent = source.pathname.startsWith('/us/') ? ' · Mỹ' : '';
      return `<a class="btn small" href="${e(href)}" target="_blank" rel="noopener noreferrer">${icon('external')}${e(label)}${accent} · ${source.hostname.includes('oxford')?'Oxford':'Cambridge'}</a>`;
    }).join('')}</div></details>`;
  }
  function englishAudio(w) {
    return window.VocaAudio?.file(w.id,"en") ?
      action("listen-local",icon("sound")+" Nghe từ tiếng Anh · MP3","small",`data-id="${w.id}" data-lang="en"`) :
      action("speak",icon("sound")+" Nghe từ tiếng Anh · giọng máy","small",`data-id="${w.id}"`);
  }
  function guideButtons(w, memory=recallMemory(w)) {
    const saved=window.VocaAudio?.file(w.id,"vi",memory);
    return `<div class="actions voca-audio"><button type="button" class="btn small" data-action="${saved?'listen-local':'guide'}" data-lang="vi" data-id="${w.id}">${icon("sound")} Nghe cách nhớ · ${saved?'MP3':'giọng máy'}</button>${action("stop-sound","Dừng nghe","small ghost")}</div>`;
  }
  function playbackMemory(w) {
    if(view==="loci")return visibleLociMemory?.id===w.id?visibleLociMemory.memory:null;
    if(view==="learn")return !hidden&&sub===w.id?recallMemory(w):null;
    if(view==="review")return review?.revealed&&review.queue[review.index]?.id===w.id?recallMemory(w):null;
    if(view==="words"||view==="gallery")return recallMemory(w);
    return null;
  }
  function playFile(w,language,memory) {
    stopSound();
    if(!memory||!["en","vi"].includes(language))return;
    const failed=()=>notify('Không phát được tệp MP3. Hãy tải lại trang hoặc nghe mẫu từ điển.');
    if(!window.VocaAudio?.play(w.id,language,memory,failed))return failed();
    notify(language==="vi"?"Đang mở bản thu giọng máy hướng dẫn cách nhớ.":"Đang mở mẫu phát âm giọng máy.");
  }
  function pronounce(w) {
    return `<div class="pron"><p>US · ${e(w.ipaUS)}</p><p>UK · ${e(w.ipaUK)}</p></div>
       <div class="actions">${englishAudio(w)}${sourceButton(w)}</div>
        ${window.VocaAudio?.file(w.id,"en") ? '<p class="muted audio-credit">MP3 là giọng máy Anh–Mỹ. <a href="audio/CREDITS.md" target="_blank" rel="noopener noreferrer">Nguồn giọng máy</a></p>' : ''}
       ${w.ipaScope && !w.ipaScope.startsWith('Từ đơn;') ? `<p class="muted">${e(w.ipaScope)}</p>` : ''}
       ${w.notes ? `<p class="muted">${e(w.notes)}</p>` : ''}
       ${moreSources(w)}`;
  }
  function learn(w) {
    if (!w) return notFound();
    const memory=recallMemory(w), picture=storybook.get(w.id);
    const detail = hidden ?
      `<div class="panel word-face recall" data-voca-swipe>${memoryLine(w)}<h3>Ở đây có gì?</h3><p>Tưởng tượng lại hành động. Nói từ tiếng Anh, cách đọc và nghĩa trước khi mở thẻ.</p>
      ${action('reveal',icon('replay')+' Xem đáp án','primary')}</div>` :
      `<div class="learn-grid" data-voca-swipe>
        <div class="word-face panel">
          <div class="split"><span class="eyebrow">TOEIC 600 · #${w.id}</span>${saveButton(w)}</div>
          <h1 lang="en">${e(w.word)}</h1><span class="badge">${e(w.pos)}</span><h2>${e(w.meaning)}</h2>
          ${pronounce(w)}
          <div class="actions review-schedule">
            ${action('mark-again',icon('replay')+' Cần ôn lại','small')}
            ${action('mark-known',icon('check')+' Đã nhớ','primary small')}
          </div>
          <p class="muted" id="schedule" role="status">${scheduleText(w)}</p>
        </div>
        <div class="word-back panel">
          ${memoryLine(w)}
          <h3>${e(w.method || 'Cách nhớ')}</h3>
          ${picture?`<figure class="learn-storybook"><img decoding="async" width="640" height="640" src="${e(picture.image)}" alt="${e(picture.alt)}"><figcaption>${link("loci/"+w.id,icon("motion")+" Xem tranh chuyển động","small ghost")}</figcaption></figure>`:""}
           <p>${e(memory.cue)}</p><p>${e(memory.action)}</p>
          ${w.homophone ? `<p><strong>Đồng âm:</strong> ${e(w.homophone)}</p>` : ''}
                     ${guideButtons(w,memory)}
<blockquote><span lang="en">${e(w.example)}</span><small>${e(w.exampleVi)}</small></blockquote>
          ${gallery.some(x => x.id === w.id) ? link('gallery/'+w.id,icon('gallery')+' Xem tranh gốc · bản 1','small') :
            newById.has(w.id) ? link('gallery/'+w.id,icon('gallery')+' Xem tranh minh họa','small') : ''}
        </div></div>`;
    return `<section class="learn"><div class="page-head">${link('words',icon('prev')+' Danh sách','small ghost')}
       ${hidden ? '<span class="badge">Đang tự nhớ</span>' : action('recall',icon('replay')+' Tự nhớ · Ẩn đáp án','small')}</div>
       ${detail}${pageNav('learn',w,words,'review','Ôn tập')}${swipeHint}</section>`;
  }

  function reviewScreen() {
    if (!review) {
      const {due,saved,known} = stats();
      const date = words.map(w => C.card(state,w.id).due).filter(t => t > Date.now()).sort((a,b)=>a-b)[0];
      return head('Ôn tập','Tự gọi lại từ, cách đọc và nghĩa trước khi lật thẻ.') +
        `<section class="focus-panel panel"><span class="eyebrow">TOEIC 600 · Hôm nay</span>
          <h2>${due ? `${due} thẻ đến hạn ôn` : 'Chưa có thẻ đến hạn'}</h2>
          <p>${due ? 'Ôn những thẻ cũ nhất trước. Mỗi lượt tối đa 10 thẻ.' :
            date ? `Lượt ôn tiếp theo: ${new Date(date).toLocaleDateString('vi-VN')}.` :
            'Học một thẻ rồi chọn “Đã nhớ” hoặc “Cần ôn lại” để tạo lịch ôn của bạn.'}</p>
          <div class="actions">
          ${due ? action('start-review','Ôn ngay '+icon('next'),'primary') : link('learn/'+(byId.get(state.last)?.id || '001'),'Tiếp tục học','primary')}
          ${saved ? action('review-saved',icon('bookmark')+` Ôn từ đã lưu (${saved})`) : ''}
          ${known ? action('review-known',icon('replay')+' Ôn ngẫu nhiên từ đã nhớ') : ''}
          </div>
          <p class="muted">Nếu nhớ đúng, thẻ sẽ được hẹn lại sau 1, 3, 7, 14, 30 rồi 60 ngày. Nếu chưa nhớ, thẻ trở lại danh sách hôm nay.</p>
          <p class="muted">Tiến độ lưu trong trình duyệt trên thiết bị này.</p></section>`;
    }
    const w = review.queue[review.index];
    if (!w) {
      return `<section class="focus-panel panel"><p class="eyebrow">Kết quả ôn tập</p>
        <h1>Bạn nhớ được ${review.right} / ${review.queue.length} thẻ</h1>
        <p>${review.right === review.queue.length ? 'Bạn đã ôn xong lượt này.' :
          `Còn ${review.queue.length - review.right} thẻ cần ôn lại trong hôm nay.`}</p>
        <div class="actions">${action('end-review','Xem lịch ôn','primary')}${link('quiz','Làm trắc nghiệm')}</div></section>`;
    }
    return `<section class="focus-panel panel">
      <div class="split"><span>Thẻ ${review.index+1} / ${review.queue.length}</span>${action('end-review','Kết thúc','small ghost')}</div>
      <progress value="${review.index}" max="${review.queue.length}" aria-label="Số thẻ đã ôn"></progress>
      ${memoryLine(w)}
      ${review.revealed ? `<h1 lang="en">${e(w.word)}</h1><p>${e(w.pos)} · ${e(w.meaning)}</p>
         <p class="pron">US · ${e(w.ipaUS)} &nbsp; UK · ${e(w.ipaUK)}</p>
         <p>${e(afterAnswerMemory(w).action)}</p><div class="actions">
         ${englishAudio(w)}${sourceButton(w)}</div>
         <div class="actions review-schedule">${action('rate-again','Chưa nhớ')}${action('rate-known',icon('check')+' Đã nhớ','primary')}</div>` :
        `<p>Nhắm mắt, nhớ lại cảnh ở mốc này và đọc từ tiếng Anh. Từ đó nghĩa là gì?</p>
          ${action('reveal','Xem đáp án','primary')}`}
      </section>`;
  }
  function startReview(type) {
    const pool = type === 'due' ? C.dueList(words,state) :
      C.shuffle(C.filter(words,state,type,'',''));
    if (!pool.length) { notify('Không còn thẻ trong nhóm này.'); return; }
    review = { queue:pool.slice(0,10),index:0,right:0,revealed:false };
    paint(true);
  }
  function quizSetup() {
    const last = state.history.at(-1);
    const s = quizSettings;
    return head('Trắc nghiệm','Mỗi câu có bốn lựa chọn. Sau khi trả lời, bạn sẽ thấy đáp án và lời gợi nhớ.') +
      `<form id="quizSetup" class="focus-panel panel">
        <p class="eyebrow">TOEIC 600</p><h2>Tạo bài kiểm tra</h2>
        <div class="filters">
          <label>Phạm vi<select id="quizGroup">${groupOptions(s.group,'Toàn khóa')}</select></label>
          <label>Số câu<select id="quizSize">
          ${[5,10,20].map(n=>`<option value="${n}" ${s.count===n?'selected':''}>${n} câu</option>`).join('')}</select></label>
          <label>Chiều kiểm tra<select id="quizDirection">
            <option value="en" ${s.direction==='en'?'selected':''}>Anh → Việt</option>
            <option value="vi" ${s.direction==='vi'?'selected':''}>Việt → Anh</option>
          </select></label>
        </div>
        <p id="quizLimit" class="muted" role="status"></p>
        <div class="actions"><button class="btn primary" id="startQuiz" type="submit">Bắt đầu ${icon('next')}</button></div>
        <p class="muted">Trả lời sai sẽ đưa thẻ vào lượt ôn hôm nay. Điểm được lưu trên trình duyệt này.</p>
        ${last ? `<p>Lần gần nhất · ${e(new Date(last.date).toLocaleDateString('vi-VN'))} · <strong>${e(last.score)} / ${e(last.total)}</strong></p>` : ''}
      </form>`;
  }
  function updateQuizLimit() {
    quizSettings = {group:$('#quizGroup').value, count:Number($('#quizSize').value), direction:$('#quizDirection').value};
    const pool = C.filter(words,state,'',quizSettings.group,'');
    const max = new Set(pool.map(w=>C.fold(w.word))).size;
    const n = Math.min(max,quizSettings.count);
    text('#quizLimit', `Bài này có ${n} câu.` + (max < quizSettings.count ? ` Nhóm có ${max} từ khác nhau; mỗi từ chỉ hỏi một lần.` : ''));
    return pool;
  }
  function beginQuiz(pool) {
    const questions = C.quiz(words,pool,Math.min(quizSettings.count, pool.length),quizSettings.direction);
    quiz = { questions, index:0, answers:[], score:0 };
    paint(true);
  }
  function quizScreen() {
    if (!quiz) return quizSetup();
    const {questions,index,answers,score} = quiz;
    const n = questions.length;
    if (index === n) {
      const mistakes = questions.filter((q,i)=>q.correct !== answers[i]);
      return `<section class="focus-panel panel">
        <p class="eyebrow">Kết quả trắc nghiệm</p><h1>Đúng ${score} / ${n} câu</h1>
        <p>${mistakes.length ? 'Các từ cần ôn lại hôm nay:' : 'Bạn trả lời đúng tất cả các câu.'}</p>
        ${mistakes.map(q=>`<p><a class="link" href="#learn/${q.target.id}">${e(q.target.word)} ${icon('next')}</a> · ${e(q.target.meaning)}</p>`).join('')}
        <div class="actions">${mistakes.length? action('retry-missed','Làm lại câu sai','primary') : ''}
         ${action('reset-quiz','Bài mới',mistakes.length?'':'primary')}${link('review','Ôn tập')}</div>
        </section>`;
    }
    const q = questions[index], answered = answers.length > index;
    const lang = q.direction === 'en' ? 'en' : 'vi';
    return `<section class="focus-panel panel">
      <div class="split"><span class="eyebrow">Câu ${index+1} / ${n}</span><span>Đúng: ${score}</span></div>
      <progress value="${answers.length}" max="${n}" aria-label="Số câu đã trả lời"></progress>
      <p>${lang==='en'?'Chọn nghĩa tiếng Việt':'Chọn từ tiếng Anh'}</p>
      <h1 lang="${lang}">${e(q.prompt)}</h1>
      ${q.context ? `<p lang="en">${e(q.context)}</p>` : ''}
      <div class="answers">${q.choices.map((w,i) => {
        const marker = answered ? i === q.correct ? 'correct' : i === answers[index] ? 'incorrect' : '' : '';
        const result = marker === 'correct' ? ' · Đúng' : marker === 'incorrect' ? ' · Chưa đúng' : '';
        return `<button type="button" class="choice ${marker}" data-action="answer" data-index="${i}" ${answered?'disabled':''}><span>${'ABCD'[i]}</span><span lang="${lang==='en'?'vi':'en'}">${e(lang==='en'?w.meaning:w.word)}${result}</span></button>`;
      }).join('')}</div>
      ${answered ? `<div role="status" class="${q.correct===answers[index]?'success':'error'}">
        <strong>${q.correct===answers[index]?'Chính xác!':'Đáp án đúng:'} ${e(q.target.word)} · ${e(q.target.meaning)}</strong>
        <p>${e(afterAnswerMemory(q.target).action)}</p></div>
        <div class="actions">${action('next-question', (index+1===n?'Xem kết quả':'Câu tiếp')+icon('next'),'primary')}${sourceButton(q.target)}</div>` : ''}
      </section>`;
  }
  function answer(index) {
    if (!quiz || quiz.index !== quiz.answers.length || !Number.isInteger(index) || index<0 || index>3) return;
    const q = quiz.questions[quiz.index];
    if (!q) return;
    const correct = q.correct === index;
    quiz.answers.push(index);
    if (correct) quiz.score++;
    change(s => {
      if (!correct) C.rate(s,q.target.id,false);
      if (quiz.answers.length === quiz.questions.length) {
        s.history = [...s.history.slice(-19), {date:Date.now(),score:quiz.score,total:quiz.questions.length}];
      }
    });
    paint(false);
    $('[data-action="next-question"]')?.focus();
  }
  function originalGallery(id) {
    const downloads =
      (files.pdf ? `<a class="btn small" href="${e(files.pdf)}" target="_blank" rel="noopener">${icon('pdf')}Xem PDF gốc</a>` : '') +
      (files.zip ? `<a class="btn small" href="${e(files.zip)}" download="Voca-10-tranh-goc.zip">${icon('download')}Tải 10 tranh</a>` : '');
    const notice = '<p class="notice">Đây là bộ tranh gốc (bản 1). Cảnh trong thẻ học đã chỉnh có thể khác. Mẹo gợi âm không thay thế phiên âm và audio từ điển.</p>';
    if (id) {
      const g = gallery.find(x=>x.id===id);
      if (!g) return notFound();
      return `<div class="split pagination">${link('gallery',icon('prev')+' Bộ tranh gốc','small ghost')}
        ${link('loci/'+g.id,icon('motion')+' Xem LOCI động','small primary')}
       ${link('learn/'+g.id,'Học bản đã chỉnh','small ghost')}</div>${notice}
        <section class="gallery-detail panel" data-voca-swipe>
          <img src="${e(g.image)}" alt="${e(g.alt)}" width="${g.width}" height="${g.height}">
          <div><p class="eyebrow">Mốc ${g.id} · ${e(g.locus)}</p>
          <h1 lang="en">${e(g.word)}</h1><p>${e(g.meaning)}</p>
          <h3>${e(g.hook)}</h3><p>${e(g.story)}</p>
          <details><summary>Phát âm và ví dụ trong PDF gốc</summary>
            <p>${e(g.ipa)} · ${e(g.pronunciation)}</p>
            ${g.note?`<p>${e(g.note)}</p>`:''}
            <blockquote><span lang="en">${e(g.example)}</span><small>${e(g.exampleVi)}</small></blockquote>
            ${sourceButton(g)}
          </details></div></section>${pageNav('gallery',g,gallery,'gallery','Bộ tranh')}${swipeHint}`;
    }
    return head('Thư viện tranh','Tuyến tranh gốc · 10 mốc đầu tiên, từ cổng đến cửa sổ.',downloads) + galleryPager(1) + notice +
      `<section class="gallery-grid">${gallery.map(g=>`<a class="gallery-card" href="#gallery/${g.id}">
        <img loading="lazy" src="${e(g.thumb)}" alt="${e(g.alt)}" width="${g.width}" height="${g.height}">
        <div><h3 lang="en">${e(g.word)}</h3><p>${g.id} · ${e(g.locus)}</p></div>
      </a>`).join('')}</section>${galleryFooter(1)}<section class="panel"><h2>Hướng dẫn trong bản gốc</h2>
       ${guides.map(g=>`<details><summary>${e(g.title)}</summary>
        <p>${e(g.text).replace(/\n/g,'<br>')}</p>
        ${(g.references || []).filter(ref => /^https:\/\//.test(ref)).map((ref,i) => `<a href="${e(ref)}" class="btn small" target="_blank" rel="noopener noreferrer">Nguồn ${i+1} ${icon('external')}</a>`).join('')}
        </details>`).join('')}</section>`;
  }

  function galleryPager(page) {
    if (galleryPageCount === 1) return '';
    return `<nav class="gallery-pager panel" aria-label="Chọn trang tranh">
      <div><p class="eyebrow">${gallery.length+illustrated.length} tranh · ${galleryPageCount} trang</p>
      <label for="galleryPage" class="sr-only">Số trang tranh</label>
      <select id="galleryPage">
        ${Array.from({length:galleryPageCount},(_,i) => `<option value="${i+1}" ${i+1===page?'selected':''}>${two(i+1)} · ${String(i*10+1).padStart(3,'0')}–${String(i===0?10:Math.min(gallery.length+illustrated.length,(i+1)*10)).padStart(3,'0')}${i===0?' · gốc':''}</option>`).join('')}
      </select></div>
      <div class="actions">
        ${page>1 ? link(galleryHref(page-1),icon('prev')+'<span class="sr-only">Trang trước</span>','icon-btn') : action('gallery-noop',icon('prev')+'<span class="sr-only">Trang trước</span>','icon-btn','disabled')}
        ${page<galleryPageCount ? link(galleryHref(page+1),icon('next')+'<span class="sr-only">Trang sau</span>','icon-btn') : action('gallery-noop',icon('next')+'<span class="sr-only">Trang sau</span>','icon-btn','disabled')}
      </div></nav>`;
  }
  function galleryFooter(page) {
    if (galleryPageCount === 1) return '';
    return `<div class="split pagination gallery-footer">
      ${page>1 ? link(galleryHref(page-1),icon('prev')+' Trang trước','small') : '<span></span>'}
      <span class="muted">Trang ${page} / ${galleryPageCount}</span>
      ${page<galleryPageCount ? link(galleryHref(page+1),'Trang sau '+icon('next'),'small primary') : link('gallery','Về trang 1 '+icon('next'),'small primary')}
      </div>`;
  }
  function illustratedGallery(page) {
    const start=(page-2)*10;
    const items=illustrated.slice(start,start+10);
    const first=items[0].id,end=items.at(-1).id;
    return head('Thư viện tranh',`Tuyến minh họa mới · Mốc ${first}–${end}`,
      link('gallery',icon('prev')+' Xem 10 tranh gốc','small')) +
      galleryPager(page) +
      `<p class="notice">Tranh bổ sung theo cảnh ghi nhớ trong thẻ học đã chỉnh. Tệp PDF và ZIP gốc chỉ gồm mốc 001–010.</p>
      <section class="gallery-grid" aria-label="Tranh minh họa mới, mốc ${first} đến ${end}">
        ${items.map(g=>{
          const w=byId.get(g.id);
          return `<a class="gallery-card" href="#gallery/${g.id}" data-gallery-id="${g.id}">
            <img loading="lazy" decoding="async" src="${e(g.image)}" alt="${e(g.alt)}" width="640" height="640">
            <div><h3 lang="en">${e(w.word)}</h3><p>${g.id} · ${e(w.locus)}</p></div>
          </a>`;
        }).join('')}
      </section>` + galleryFooter(page);
  }
  function illustratedDetail(g) {
    const w=byId.get(g.id), memory=recallMemory(w), page=Math.ceil(Number(g.id)/10), position=illustrated.indexOf(g);
    const prev=illustrated[position-1], next=illustrated[position+1];
    const previous = prev ? link('gallery/'+prev.id,icon('prev')+' Trước') : link(galleryHref(page),icon('prev')+' Danh sách');
    const following = next ? link('gallery/'+next.id,'Tiếp '+icon('next'),'primary') : link(galleryHref(page),'Danh sách '+icon('next'),'primary');
    return `<div class="split pagination">
      ${link(galleryHref(page),icon('prev')+' Trang '+two(page),'small ghost')}
      ${link('loci/'+w.id,icon('motion')+' Xem LOCI động','small primary')}
       ${link('learn/'+w.id,'Mở thẻ học','small ghost')}
      </div><p class="notice">Tranh minh họa mới · Mốc ${w.id}. Mẹo gợi âm không thay thế phiên âm và audio từ điển.</p>
      <section class="gallery-detail panel" data-voca-swipe>
        <img decoding="async" src="${e(g.image)}" alt="${e(g.alt)}" width="640" height="640">
        <div><p class="eyebrow">Mốc ${w.id} · ${e(w.locus)}</p>
        <h1 lang="en">${e(w.word)}</h1><p><strong>${e(w.meaning)}</strong></p>
        ${w.route ? `<p class="muted">${w.locusSuggested?'Tuyến gợi ý':'Tuyến'}: ${e(w.route)}</p>` : ''}
        <h3>Cảnh gợi nhớ</h3><p>${e(memory.action)}</p>
        <p><strong>Mẹo nhớ:</strong> ${e(memory.cue)}</p>
        <p class="pron">US · ${e(w.ipaUS)}</p>
        <p class="pron">UK · ${e(w.ipaUK)}</p>
        <div class="actions">${englishAudio(w)}${sourceButton(w)}${link('learn/'+w.id,icon('book')+' Xem mẹo nhớ và ví dụ','small')}</div></div>
      </section>
      <div class="split pagination">${previous}<span class="muted">Mốc ${w.id}</span>${following}</div>${swipeHint}`;
  }
  function galleryScreen() {
    if (sub.startsWith('page/')) {
      const page = Number(sub.split('/')[1]);
      return page === 1 ? originalGallery('') : illustratedGallery(page);
    }
    return newById.has(sub) ? illustratedDetail(newById.get(sub)) : originalGallery(sub);
  }

  let loci;
  function paint(focus) {
    stopSound();
    visibleLociMemory=null;
    if(view!=='loci') loci?.reset();
    if ($('#toast')) { $('#toast').hidden = true; $('#toast').textContent=''; }
    switch (view) {
      case 'home': home(); break;
      case 'loci': if(loci) loci.show(sub); else app.innerHTML = notFound(); break;
      case 'words': list(); break;
      case 'learn': app.innerHTML = learn(byId.get(sub)); break;
      case 'review': app.innerHTML = reviewScreen(); break;
      case 'quiz': app.innerHTML = quizScreen(); if ($('#quizSetup')) updateQuizLimit(); break;
      case 'gallery': app.innerHTML = galleryScreen(); break;
      case 'toeic3000':
        app.innerHTML = `<section class="focus-panel panel"><span class="badge">Chưa có dữ liệu</span>
        <h1>TOEIC 3000</h1><p>Khóa học này chưa có danh sách từ. Bạn có thể học và ôn 600 mốc trong TOEIC 600.</p>
        ${link('words','Khám phá TOEIC 600 '+icon('next'),'primary')}</section>`; break;
      default: app.innerHTML = notFound();
    }
    if (focus) { app.focus({preventScroll:true}); window.scrollTo(0,0); document.getElementById('reader')?.scrollTo(0,0); }
  }
  function route(event) {
    const previous = view;
    const [part, value='', ...rest] = (location.hash.slice(1) || 'home').split('/');
    const isGalleryPage = part==='gallery' && value==='page' && rest.length===1 &&
      /^\d{1,2}$/.test(rest[0]) && Number(rest[0])>=1 && Number(rest[0])<=galleryPageCount;
    const isLociPage = part==='loci' && value==='page' && rest.length===1 && window.VocaMotion?.pageOkay(rest[0]);
    const supported = isGalleryPage || isLociPage || (!rest.length && (!value || (part==='words' && value==='saved') ||
      (part==='loci' && window.VocaMotion?.allowed(value)) ||
      (part==='learn' && byId.has(value)) ||
      (part==='gallery' && (gallery.some(g=>g.id===value) || newById.has(value)))));
    view = supported ? part : 'invalid';
    sub = isGalleryPage || isLociPage ? value + '/' + rest[0] : value;
    refresh();
    if (view !== 'learn' || previous !== 'learn') hidden = false;
    if (view !== 'review') review = null;
    if (view !== 'quiz') quiz = null;
    if (view==='words') {
      if (sub==='saved') filters = {status:'saved',query:'',group:'',page:0};
      else if (previous !== 'learn' || filters.status==='saved') filters = {status:'',query:'',group:'',page:0};
    }
    if (view==='learn' && byId.has(sub) && state.last !== sub) change(s => { s.last = sub; });
    const nav = view==='learn' ? 'words' : view==='toeic3000' ? 'home' : view;
    document.querySelectorAll('[data-route]').forEach(el => {
      const selected = el.dataset.route === nav;
      el.classList.toggle('active',selected);
      if (selected) el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    });
    const names = {home:'Khóa học',loci:'LOCI động',learn:'Thẻ học',words:'Từ vựng',quiz:'Trắc nghiệm',review:'Ôn tập',gallery:'Thư viện tranh',toeic3000:'TOEIC 3000'};
    document.title = (names[view] || 'Không tìm thấy') + ' · Voca';
    paint(Boolean(event));
  }
  function updateFilters() {
    filters = {query:$('#search').value,group:$('#groupFilter').value,status:$('#stateFilter').value,page:0};
    fillResults();
  }
  app.addEventListener('input', event => { if (event.target.id==='search') updateFilters(); });
  app.addEventListener('change', event => {
    if (event.target.matches('#groupFilter,#stateFilter')) {
      if (event.target.id==='stateFilter') {
        sub = event.target.value === 'saved' ? 'saved' : '';
        history.replaceState(null,'',sub ? '#words/saved' : '#words');
      }
      updateFilters();
    }
    if (event.target.id === 'galleryPage') {
      const page = Number(event.target.value);
      if (Number.isInteger(page) && page>=1 && page<=galleryPageCount) location.hash = '#' + galleryHref(page);
    }
    if (event.target.closest('#quizSetup')) updateQuizLimit();
  });
  app.addEventListener('submit', event => {
    if (event.target.id !== 'quizSetup') return;
    event.preventDefault();
    beginQuiz(updateQuizLimit());
  });
  app.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    const {action:id, id:cardId} = button.dataset;
    const w = byId.get(cardId || sub);
    switch (id) {
      case 'clear-filters':
        filters = {status:'',query:'',group:'',page:0};
        if (sub==='saved') { history.replaceState(null,'','#words'); sub=''; }
        list(); $('#search').focus();
        break;
      case 'next-page': case 'back-page':
        filters.page += id==='next-page'?1:-1;
        fillResults(); app.focus({preventScroll:true}); window.scrollTo(0,0); document.getElementById('reader')?.scrollTo(0,0);
        break;
      case 'save': {
        if (!w) return;
        const saved = change(s=>{
          const value = !C.card(s,w.id).saved;
          C.patchCard(s,w.id,{saved:value});
          return value;
        });
        if (view==='words') fillResults(); else paint(false);
        const after = $(`[data-action="save"][data-id="${w.id}"]`) || $('#search');
        after?.focus({preventScroll:true});
        notify(saved?'Đã lưu từ.':'Đã bỏ lưu.');
        break;
      }
      case 'recall': hidden=true; paint(true); break;
      case 'reveal':
        if (view==='review' && review) review.revealed = true;
        else hidden=false;
        paint(true);
        break;
      case 'speak': case 'guide': {
        const memory=w&&playbackMemory(w);
        if(memory)speak(w,id==='guide',memory);
        break;
      }
      case 'listen-local': if(w)playFile(w,button.dataset.lang,playbackMemory(w));break;
      case 'stop-sound': stopSound(); break;
      case 'mark-known': case 'mark-again': {
        if (!w) return;
        const correct = id==='mark-known';
        if (correct && C.card(state,w.id).known && !C.isDue(state,w.id)) {
          text('#schedule',scheduleText(w)); break;
        }
        const days = change(s => C.rate(s,w.id,correct));
        text('#schedule',days ? `Đã nhớ · Ôn lại sau ${days} ngày` : 'Đã thêm vào lượt ôn hôm nay.');
        break;
      }
      case 'start-review': startReview('due'); break;
      case 'review-saved': startReview('saved'); break;
      case 'review-known': startReview('known'); break;
      case 'end-review': review=null; paint(true); break;
      case 'rate-again': case 'rate-known': {
        const current=review?.queue[review.index];
        if (!current || !review.revealed) break;
        const correct = id==='rate-known';
        change(s => C.rate(s,current.id,correct));
        if (correct) review.right++;
        review.index++; review.revealed=false;
        paint(true);
        break;
      }
      case 'answer': answer(Number(button.dataset.index)); break;
      case 'next-question':
        if (quiz && quiz.index < quiz.answers.length) { quiz.index++; paint(true); }
        break;
      case 'reset-quiz': quiz=null; paint(true); break;
      case 'retry-missed':
        if (quiz) beginQuiz(quiz.questions.filter((q,i)=>q.correct !== quiz.answers[i]).map(q=>q.target));
        break;
    }
  });
  document.addEventListener('keydown',event=>{
    if (event.repeat || event.altKey || event.metaKey || event.ctrlKey || event.isComposing ||
        event.target.closest('input,select,textarea,[contenteditable=true]')) return;
    if (view==='quiz' && quiz && /^[1-4]$/.test(event.key)) {
      $(`.choice[data-index="${Number(event.key)-1}"]`)?.click();
    }
    if (view==='learn' && byId.has(sub)) {
      const step = event.key==='ArrowLeft' ? -1 : event.key==='ArrowRight' ? 1 : 0;
      if (step) {
        const to = words[Number(sub)-1+step];
        if (to) {event.preventDefault();location.hash='#learn/'+to.id;}
      }
    }
  });
  window.addEventListener('storage',event=>{
    if (event.key !== C.KEY && event.key !== null) return;
    refresh();
    if (view==='home') home();
    if (view==='words') fillResults();
    if (view==='review'&&!review) paint(false);
  });
  loci = window.VocaMotion?.create({app, words, gallery:[...gallery,...illustrated],
    e, icon, link, noMatch:()=>{app.innerHTML=notFound();}, pronounce, stopSound, fold:C.fold,
    memoryFor:recallMemory, guideButtons, swipeHint, setLociMemory:(id,memory)=>{visibleLociMemory=memory?{id,memory}:null;}});
  window.VocaSwipe?.register(app,()=>["learn","loci","gallery"].includes(view)&&byId.has(sub)?view+"/"+sub:null,(routeKey,step)=>{
    if(location.hash!=="#"+routeKey)return false;
    const target=words[+sub-1+step];
    if(!target)return false;
    stopSound();
    location.hash="#"+view+"/"+target.id;
    return true;
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('pagehide',stopSound);
  document.addEventListener('visibilitychange',() => { if (document.hidden) stopSound(); });
  route();
})();
