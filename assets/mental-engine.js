(function(root){
 'use strict';
 const defaults={preset:'seven',scope:'all',focusTotal:5,digits:'1',count:7,operation:'mixed',minus:0,total:10};
 function valid(s){
  return !!s && (s.focusTotal===undefined||[5,10].includes(s.focusTotal)) && (s.scope===undefined||['all','first','last'].includes(s.scope)) && ['seven','custom'].includes(s.preset) && ['1','2','3','mixed'].includes(s.digits)
   && Number.isInteger(s.count)&&s.count>=3&&s.count<=10 && ['plus','mixed'].includes(s.operation)
   && Number.isInteger(s.minus)&&s.minus>=0&&s.minus<=Math.min(3,s.count-1)
   && [5,10,20,50].includes(s.total);
 }
 function question(settings,index,rng=Math.random){
  const pick=(lo,hi)=>lo+Math.floor(rng()*(hi-lo+1));
  const seven=settings.preset==='seven', first=settings.scope==='first'||(settings.scope!=='last'&&index<5);
  const digits=seven?(first?'1':'mixed'):settings.digits;
  const count=seven?(first?7:5):settings.count;
  const maxMinus=Math.min(3,count-1);
  const minus=seven?([1,3].includes(index%5)?(first?2:1):0)
   :settings.operation==='plus'?0:settings.minus||pick(1,maxMinus);
  const signs=Array(count).fill(1);
  const slots=Array.from({length:count-1},(_,i)=>i+1);
  for(let i=0;i<minus;i++)signs[slots.splice(pick(0,slots.length-1),1)[0]]=-1;
  const bounds=Array.from(signs,()=>digits==='mixed'?[1,9]:[10**(+digits-1),10**+digits-1]);
  if(digits==='mixed'){
   // Two two-digit terms in the sample's lower group. Always allow a safe start.
   const highCount=seven?2:pick(1,count-1);
   const positions=Array.from(signs.keys());
   for(let i=0;i<highCount;i++)bounds[positions.splice(pick(0,positions.length-1),1)[0]]=[10,99];
   if(bounds[0][1]===9 && signs[1]<0 && bounds[1][0]===10)
    [bounds[0],bounds[1]]=[bounds[1],bounds[0]];
  }
  // Reserve enough for upcoming subtractions, even with three adjacent minus signs.
  const need=Array(count+1).fill(0);
  for(let i=count-1;i>=0;i--)need[i]=Math.max(0,need[i+1]-(signs[i]>0?bounds[i][1]:-bounds[i][0]));
  if(need[0]>0){
   const high=bounds.findIndex(pair=>pair[0]===10);
   [bounds[0],bounds[high]]=[bounds[high],bounds[0]];
   for(let i=count-1;i>=0;i--)need[i]=Math.max(0,need[i+1]-(signs[i]>0?bounds[i][1]:-bounds[i][0]));
  }
  let answer=0;
  const terms=bounds.map(([lo,hi],i)=>{
   const n=signs[i]>0?pick(Math.max(lo,need[i+1]-answer),hi):-pick(lo,Math.min(hi,answer-need[i+1]));
   answer+=n;
   return n;
  });
  return {terms,answer};
 }
 function round(settings){
  if(!valid(settings))throw Error('請重新選擇題型。');
  const seen=new Set();
  const focused=settings.scope==='first'||settings.scope==='last';
  const length=settings.preset==='custom'?settings.total:focused?(settings.focusTotal??5):10;
  return Array.from({length},(_,i)=>{
   let q;
   for(let attempt=0;attempt<30;attempt++){
    q=question(settings,i);
    if(!seen.has(q.terms.join()))break;
   }
   seen.add(q.terms.join());
   return q;
  });
 }
 const api={defaults,valid,question,round};
 root.MentalPractice=api;
})(globalThis);
