const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../assets/js/graduation-core');

const item = (part, number) => ({
  verification: 'verified',
  id: part + '-' + number,
  canonical_id: part + '-' + number,
  prompt: 'Synthetic prompt ' + part + number,
  options: ['A', 'B', 'C', 'D'],
  type: part === 'I' ? 'mcq' : 'tf',
  answer: part === 'I' ? 0 : [true, false, true, false],
  part, number,
  track: part === 'I' || number <= 2 ? 'common' : number <= 4 ? 'cs' : 'ict',
  answer_source: {kind: 'official'},
  source_sha256: '1'.repeat(64),
  source_pages: [1],
  year: 2025,
  code: '0501',
});
const bank = [...Array.from({length:24},(_,i)=>item('I',i+1)),...Array.from({length:6},(_,i)=>item('II',i+1))];
const paper = {year:2025,code:'0501',status:'verified',question_ids:bank.map(q=>q.id)};

test('release guard requires a nonempty source page and a matching section/track',()=>{
  assert.ok(bank.every(C.valid));
  for (const bad of [{source_pages:[]},{source_pages:[0]},{id:' '},{track:'ict'},{part:'II'},{number:25}]) {
    assert.ok(!C.valid({...bank[0],...bad}));
  }
  assert.ok(!C.valid({...bank[26],track:'ict'}));
  assert.equal(C.randomPaper(bank,'2027','ict'),null);
  assert.equal(C.randomPaper(bank,'2025','unknown'),null);
});
test('practice scoring disallows duplicate occurrences, unverified rows and mixed tracks',()=>{
  const rows=C.originalPaper(bank,paper,'ict');
  assert.equal(rows.length,28);
  assert.equal(C.grade(rows,Object.fromEntries(rows.map((q,i)=>[i,q.answer]))).score,10);
  assert.equal(C.grade(rows,null).score,0);
  for(const altered of [
    [...rows.slice(0,27),rows[26]],
    [{...rows[0],verification:'needs_review'},...rows.slice(1)],
    [...rows.slice(0,27),bank[26]],
    [null,...rows.slice(1)]
  ]) assert.throws(()=>C.grade(altered,{}),/Cấu trúc đề/);
});
test('random exam keeps common 24+2 and exactly two track questions',()=>{
  for(const track of ['cs','ict']){
    const rows=C.randomPaper(bank,'2025',track);
    assert.equal(rows.length,28);
    assert.equal(rows.filter(q=>q.track===track).length,2);
    assert.equal(rows.filter(q=>q.type==='tf'&&q.track==='common').length,2);
    assert.equal(C.grade(rows,{}).score,0);
  }
});
