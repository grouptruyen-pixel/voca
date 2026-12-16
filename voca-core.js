/* Voca • TOEIC 600. Pure helpers shared by the static page and the Node checks. */
(function (root) {
  'use strict';
  const COURSE = 'toeic600';
  const KEY = 'voca:' + COURSE + ':v1';
  const cardKey = id => COURSE + ':' + id;
  const intervals = [1, 3, 7, 14, 30, 60];
  const fold = text => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/đ/g, 'd').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const escape = text => String(text ?? '').replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const blankState = () => ({ course: COURSE, last: null, cards: {}, history: [] });
  function parseState(json) {
    if (!json) return blankState();
    const value = JSON.parse(json);
    if (value?.course !== COURSE || !value.cards || Array.isArray(value.cards) ||
        typeof value.cards !== 'object' || !Array.isArray(value.history)) {
      throw new Error('Unknown Voca save format');
    }
    return value;
  }
  function card(state, id) {
    return state.cards[cardKey(id)] || {};
  }
  function patchCard(state, id, patch) {
    state.cards[cardKey(id)] = { ...card(state, id), ...patch };
  }
  function rate(state, id, correct, now = Date.now()) {
    const before = card(state, id);
    const level = correct ? Math.min(intervals.length, (Number(before.level) || 0) + 1) : 0;
    // Advance by local calendar days; a mistake always goes back to today's queue.
    const due = new Date(now);
    if (level) {
      due.setDate(due.getDate() + intervals[level - 1]);
      due.setHours(0, 0, 0, 0);
    }
    patchCard(state, id, { level, known: correct, reviewed: now, due: +due });
    return level ? intervals[level - 1] : 0;
  }
  function isDue(state, id, now = Date.now()) {
    const c = card(state, id);
    return Number.isFinite(c.due) && c.due <= now;
  }
  function filter(words, state, status, group, query, now = Date.now()) {
    const q = fold(query);
    return words.filter(w => {
      const c = card(state, w.id);
      if (status === 'saved' && !c.saved || status === 'known' && !c.known ||
          status === 'new' && c.reviewed != null || status === 'due' && !isDue(state, w.id, now)) return false;
      if (group && Number(group) !== w.group) return false;
      return !q || (q.match(/^\d{1,3}$/) ? +w.id === +q :
        [w.word, w.meaning, w.locus, w.route, w.homophone, w.cue].some(s => fold(s).includes(q)));
    });
  }
  function dueList(words, state, now = Date.now()) {
    return filter(words, state, 'due', '', '', now).sort((a,b) => card(state,a.id).due - card(state,b.id).due);
  }
  function shuffle(items, random = Math.random) {
    const list = items.slice();
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  // Different IDs may be the same written word. Meanings may contain several valid answers.
  const labelCache = new WeakMap();
  function labels(w) {
    if (!labelCache.has(w)) {
      const gloss = String(w.meaning || '').replace(/\([^)]*\)/g, '');
      const fragments = [fold(gloss), ...gloss.split(/[,;/|·\n]|\s+(?:hoặc|hay)\s+/iu).map(fold)].filter(Boolean);
      labelCache.set(w, { word: fold(w.word), fragments: Array.from(new Set(fragments)) });
    }
    return labelCache.get(w);
  }
  const contains = (long, word) => (' ' + long + ' ').includes(' ' + word + ' ');
  // Conservative extra exclusions for senses whose Vietnamese glosses use different wording.
  const nearby = [
    '167 422','218 285','219 262','011 012 060 386 471','040 058 240 426',
    '061 215 337 405','018 122 266','163 165 197 486','487 494','511 522',
    '173 498','217 491','114 270 492'
  ].map(ids => new Set(ids.split(' ')));
  function overlaps(a, b) {
    if (nearby.some(group => group.has(a.id) && group.has(b.id))) return true;
    const x = labels(a), y = labels(b);
    return contains(x.word, y.word) || contains(y.word, x.word) ||
      x.fragments.some(u => y.fragments.some(v => contains(u, v) || contains(v, u)));
  }
  function makeQuestion(words, target, direction = 'en', random = Math.random) {
    const options = [target];
    for (const other of shuffle(words, random)) {
      if (other.id === target.id || !other.meaning || !other.word ||
          options.some(w => overlaps(w, other))) continue;
      options.push(other);
      if (options.length === 4) break;
    }
    if (options.length !== 4) throw new Error('Not enough distinct choices');
    const choices = shuffle(options, random);
    const repeated = words.some(o => o.id !== target.id && labels(o).word === labels(target).word);
    const prompt = direction === 'vi' ? target.meaning : target.word;
    // Show only the question-language example, and only where homographs need context.
    const context = repeated && direction === 'en' ? target.example : '';
    return { target, prompt, context, choices, correct: choices.indexOf(target), direction };
  }
  function quiz(words, pool, count, direction, random = Math.random) {
    const seen = new Set(), questions = [];
    for (const w of shuffle(pool, random)) {
      if (seen.has(labels(w).word)) continue;
      seen.add(labels(w).word);
      questions.push(makeQuestion(words, w, direction, random));
      if (questions.length >= count) break;
    }
    return questions;
  }
  const api = { COURSE, KEY, cardKey, intervals, fold, escape, blankState, parseState,
    card, patchCard, rate, isDue, filter, dueList, shuffle, overlaps, makeQuestion, quiz };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VocaCore = api;
})(globalThis);