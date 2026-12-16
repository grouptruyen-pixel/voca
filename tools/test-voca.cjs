'use strict';
// Run with node tools/test-voca.cjs; no dependencies or web server.
const assert = require('node:assert/strict');
const test = require('node:test');
const C = require('../voca-core');
const all = require('../data/toeic600.json');
const word = n => all[n-1];
const now = new Date(2026,11,16,12).getTime();

test('Canonical IDs map to 600 independent keys across 60 groups', () => {
  assert.equal(all.length,600);
  assert.equal(new Set(all.map(w=>C.cardKey(w.id))).size,600);
  assert.equal(new Set(all.map(w=>C.fold(w.word))).size,595);
  assert.ok(all.every((w,i)=>w.id===String(i+1).padStart(3,'0') && C.cardKey(w.id)==='toeic600:'+w.id &&
     w.group===Math.floor(i/10)+1 && w.point===1+i%10));
});
test('English and Vietnamese lookup can omit accents without collapsing IDs', () => {
  const ids = q => C.filter(all,C.blankState(),'','',q).map(w=>w.id);
  assert.ok(ids('le phi').includes('258'));
  assert.ok(ids('đóng cửa').includes('104'));
  assert.deepEqual(ids('đóng cửa'),ids('DONG CUA'));
  assert.ok(ids('Close').includes('103') && ids('Close').includes('104'));
  assert.deepEqual(ids('#001'),['001']);
  assert.deepEqual(ids('999'),[]);
});
test('Progress survives roundtrip; only mistakes are due immediately; days use local midnight', () => {
  const s = C.blankState();
  C.patchCard(s,'103',{saved:true});
  assert.equal(C.rate(s,'103',false,now),0);
  C.rate(s,'104',true,now);
  assert.equal(C.isDue(s,'104',now),false);
  assert.deepEqual(C.dueList(all,s,now).map(x=>x.id),['103']);
  assert.equal(C.isDue(s,'104',new Date(2026,11,17,0).getTime()),true);
  assert.deepEqual(C.intervals.map(()=> C.rate(s,'103',true,now)),[1,3,7,14,30,60]);
  assert.equal(C.rate(s,'103',true,now),60);
  assert.equal(C.rate(s,'103',false,now),0);
  const s2=C.parseState(JSON.stringify(s));
  assert.equal(C.card(s2,'103').saved,true);
  assert.equal(C.card(s2,'103').known,false);
  assert.equal(C.card(s2,'104').known,true);
  assert.throws(()=>C.parseState('{"course":"toeic3000","cards":{},"history":[]}'));
  assert.throws(()=>C.parseState('bad'));
});
test('All homograph pairs and selected close glosses are mutually excluded',()=>{
  for (const [a,b] of [[16,17],[40,58],[77,78],[103,104],[111,112],[167,422],[218,285],[219,262],[487,494],[511,522],[173,498]]) {
    assert.ok(C.overlaps(word(a),word(b)),String(a)+' / '+b);
  }
});
test('Every card can be asked in both directions with 4 distinct choices and exactly one matching option',()=>{
  for (const w of all) for (const direction of ['vi','en']) {
    const q=C.makeQuestion(all,w,direction);
    assert.equal(q.choices.length,4);
    assert.equal(q.choices[q.correct],w);
    assert.equal(q.choices.filter(o=>o.id===w.id).length,1);
    assert.equal(q.prompt,direction==='vi'?w.meaning:w.word);
    for (const key of ['word','meaning']) assert.equal(new Set(q.choices.map(x=>C.fold(x[key]))).size,4);
    for(let i=0;i<4;i++) for(let j=i+1;j<4;j++) assert.equal(C.overlaps(q.choices[i],q.choices[j]),false);
    if ([16,17,40,58,77,78,103,104,111,112].includes(+w.id) && direction==='en') assert.equal(q.context,w.example);
    if (direction==='vi') assert.equal(q.context,'');
  }
});
test('Group-specific sessions reflect distinct available terms; no double questions',()=>{
  for (let group=1;group<=60;group++) {
    const pool=C.filter(all,C.blankState(),'',group,'');
    const quiz=C.quiz(all,pool,20,'en');
    const distinct=new Set(pool.map(w=>C.fold(w.word))).size;
    assert.equal(quiz.length,distinct);
    assert.equal(new Set(quiz.map(q=>C.fold(q.target.word))).size,distinct);
  }
  assert.equal(C.quiz(all,all,10,'vi').length,10);
});
test('Escaped display text never becomes executable markup',()=>{
  assert.equal(C.escape('<h2 title="a&b">'), '&lt;h2 title=&quot;a&amp;b&quot;&gt;');
});
