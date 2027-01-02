'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {summarize,METRICS,FLOORS}=require('./g9_lighthouse.cjs');
const url='http://127.0.0.1:1234/preview/pks/course.html?grade=12#/lesson/ICT12_B07';
function fixture(){
  return {lighthouseVersion:'fixture',requestedUrl:url,finalDisplayedUrl:url,
    categories:Object.fromEntries(Object.keys(FLOORS.mobile).map(c=>[c,{score:.95}])),
    audits:{...Object.fromEntries(METRICS.map(m=>[m,{numericValue:1}])),
      'network-requests':{details:{items:[{url:url.split('#')[0]}]}}}};
}
test('complete report meets predeclared scores and includes field-independent metrics',()=>assert.equal(summarize(fixture(),'mobile','lesson12',url).passed,true));
test('low scores cannot pass or be omitted',()=>{
  const f=fixture();f.categories.performance.score=.79;delete f.categories.accessibility;
  const r=summarize(f,'mobile','lesson12',url);assert.equal(r.passed,false);assert.equal(r.failures.length,2);
});
test('runtime error, missing metric and wrong final route fail closed',()=>{
  const f=fixture();f.runtimeError={code:'BAD_TEST'};delete f.audits['total-blocking-time'];
  f.finalDisplayedUrl=url.split('#')[0]+'#/lessons';
  const r=summarize(f,'desktop','lesson12',url);assert.equal(r.passed,false);assert.equal(r.failures.length,3);
});
test('stale report or outside network cannot count as a local audit',()=>{
  const f=fixture();f.requestedUrl='http://127.0.0.1:7777/';f.audits['network-requests'].details.items.push({url:'https://example.com/data'});
  const r=summarize(f,'desktop','lesson12',url);assert.equal(r.passed,false);assert.equal(r.failures.length,2);
});
test('no main document evidence fails',()=>{
  const f=fixture();f.audits['network-requests'].details.items=[];
  assert.equal(summarize(f,'mobile','lesson12',url).passed,false);
});
