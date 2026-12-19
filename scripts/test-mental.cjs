const assert=require('node:assert/strict');
require('../assets/mental-engine.js');
const E=globalThis.MentalPractice;
let cases=0;
function verify(s,i,rng){
 const {terms,answer}=E.question(s,i,rng);
 const seven=s.preset==='seven',single=seven?i<5:s.digits==='1';
 assert.equal(terms.length,seven?(single?7:5):s.count);
 const negatives=terms.filter(n=>n<0).length;
 if(seven)assert.equal(negatives,[0,2,0,2,0,0,1,0,1,0][i]);
 else if(s.operation==='plus')assert.equal(negatives,0);
 else if(s.minus)assert.equal(negatives,s.minus);
 else assert(negatives>0&&negatives<=3);
 const widths=terms.map(n=>String(Math.abs(n)).length);
 if(seven)assert.equal(widths.reduce((a,b)=>a+b),7);
 if(single)assert(widths.every(w=>w===1));
 else if(seven||s.digits==='mixed')assert(widths.includes(1)&&widths.includes(2)&&Math.max(...widths)===2);
 else assert(widths.every(w=>w===+s.digits));
 let total=0;
 for(const term of terms){
  assert(term!==0&&Number.isInteger(term));
  total+=term;
  assert(total>=0);
 }
 assert.equal(answer,total);
 cases++;
}
for(const rng of [()=>0,()=>.999999,Math.random]){
 for(let i=0;i<10;i++)verify(E.defaults,i,rng);
 for(const digits of ['1','2','3','mixed'])for(let count=3;count<=10;count++){
  for(const operation of ['mixed','plus'])for(let minus=0;minus<=Math.min(3,count-1);minus++){
   for(let i=0;i<100;i++)verify({...E.defaults,preset:'custom',digits,count,operation,minus},i,rng);
  }
 }
}
for(const total of [5,10,20,50])assert.equal(E.round({...E.defaults,preset:'custom',total}).length,total);
for(const focusTotal of [5,10,undefined])for(const scope of ['first','last','all',undefined]){
 const questions=E.round({...E.defaults,scope,focusTotal});
 assert.equal(questions.length,scope==='first'||scope==='last'?(focusTotal??5):10);
 questions.forEach(({terms},i)=>{
  const first=scope==='first'||(scope!=='last'&&i<5);
  assert.equal(terms.length,first?7:5);
  assert.equal(terms.filter(n=>Math.abs(n)>9).length,first?0:2);
  assert.equal(terms.filter(n=>n<0).length,[1,3].includes(i%5)?(first?2:1):0);
 });
}
assert(!E.valid({...E.defaults,scope:'invalid'}));
assert(!E.valid({...E.defaults,count:3,minus:3}));
assert(!E.valid({...E.defaults,focusTotal:20}));
assert.equal(E.round({...E.defaults,scope:'last'}).length,5);
assert(!E.valid(null));
console.log('PASS mental practice:',cases,'questions, seven-level pattern, configured widths, operations, nonnegative running totals and round sizes.');
