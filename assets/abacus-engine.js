(function(root){
 'use strict';
 const MAX=99999;
 function create(mode='5'){const decimal=mode==='7+2',count=mode==='7'?7:decimal?9:5;return {mode:decimal?'7+2':count===7?'7':'5',scale:decimal?100:1,max:count===5?99999:decimal?9999999.99:9999999,digits:Array(count).fill(0),problem:null,result:null};}
 function value(s){return s.digits.reduce((a,b)=>a*10+b,0)/(s.scale||1);}
 function move(s,col,bead){if(!Number.isInteger(col)||col<0||col>=s.digits.length||!Number.isInteger(bead)||bead<0||bead>4)return;const upper=s.digits[col]>=5,lower=s.digits[col]%5;s.digits[col]=bead===0?(upper?0:5)+lower:(upper?5:0)+(bead<=lower?bead-1:bead);s.result=null;}
 function clear(s){s.digits.fill(0);s.result=null;}
 function parse(input,s){const str=String(input).trim();if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(str)||Number(str)>s.max||(s.scale===1&&str.includes('.')))throw Error('請輸入 0～'+s.max.toLocaleString('en-US')+(s.scale===100?'，最多兩位小數。':' 的整數。'));return Number(str);}
 function setProblem(s,a,op,b){a=parse(a,s);b=parse(b,s);if(!['+','-','*'].includes(op))throw Error('請選擇加法、減法或乘法。');let cents;if(op==='*'){const product=BigInt(Math.round(a*100))*BigInt(Math.round(b*100));if(product%100n)throw Error('乘法答案最多只能有兩位小數，請調整數字。');if(product/100n>BigInt(Math.round(s.max*100)))throw Error('答案超過目前算盤的範圍，請換小一點的數字。');cents=Number(product/100n);}else cents=Math.round(a*100)+(op==='+'?1:-1)*Math.round(b*100);const answer=cents/100;if(answer<0)throw Error('減法的第一個數字要大於或等於第二個數字。');if(answer>s.max)throw Error('答案超過目前算盤的範圍，請換小一點的數字。');s.problem={a,b,op,answer};clear(s);}
 function check(s){if(!s.problem)return null;s.result=value(s)===s.problem.answer;return s.result;}
 function free(s){s.problem=null;s.result=null;}
 function randomProblem(s,limit=100,operation='mixed',random=Math.random){
  if(![10,20,100,1000,99999,9999999].includes(limit)||limit>s.max||!['+','-','*','mixed'].includes(operation))throw Error('請選擇有效的出題範圍與運算。');
  const pick=max=>Math.floor(Math.max(0,Math.min(.999999999,random()))*(max+1));
  const op=operation==='mixed'?(pick(1)?'+':'-'):operation;
  if(op==='*'){let a=2+pick(Math.floor(limit/2)-2),b=2+pick(Math.floor(limit/a)-2);if(s.problem&&s.problem.a===a&&s.problem.b===b&&s.problem.op==='*'){if(b<Math.floor(limit/a))b++;else if(a>2)a--;else b=3;}setProblem(s,a,'*',b);return;}
  // Both operands are positive; subtraction also keeps a strictly positive answer.
  let total=2+pick(limit-2);
  let a=op==='+'?1+pick(total-2):total,b=op==='+'?total-a:1+pick(total-2);
  // Avoid an identical consecutive question, including deterministic RNGs.
  if(s.problem&&s.problem.a===a&&s.problem.b===b&&s.problem.op===op){total=2+(total-1)%(limit-1);if(op==='+'){a=Math.min(a,total-1);b=total-a;}else{a=total;b=Math.min(b,a-1);}}
  setProblem(s,a,op,b);
 }
 function setSequence(s,numbers,ops){
  if(!Array.isArray(numbers)||numbers.length<2||numbers.length>5||!Array.isArray(ops)||ops.length!==numbers.length-1)throw Error('請選擇 2～5 口，並填入每個數字及運算符號。');
  const terms=numbers.map((input,index)=>{const n=parse(input,s);if(n===0)throw Error('第 '+(index+1)+' 口必須大於 0，請輸入目前算盤範圍內的正數。');return n;});if(ops.includes('*')){if(terms.length!==2||ops.length!==1)throw Error('乘法請使用 2 個數字，暫不混合加減或連乘。');setProblem(s,terms[0],'*',terms[1]);s.problem.terms=terms;s.problem.ops=['*'];return;}let answer=Math.round(terms[0]*100);
  ops.forEach((op,i)=>{if(op!=='+'&&op!=='-')throw Error('請選擇加法或減法。');answer+=(op==='+'?1:-1)*Math.round(terms[i+1]*100);if(answer<0||answer>Math.round(s.max*100))throw Error('第 '+(i+2)+' 口算完超過目前算盤範圍，請調整題目。');});
  if(answer<=0)throw Error('答案必須大於 0，請調整數字或加減符號後再開始練習。');
  s.problem={a:terms[0],b:terms[1],op:ops[0],terms,ops:ops.slice(),answer:answer/100};clear(s);
 }
 function randomSequence(s,limit=100,operation='mixed',count=2,random=Math.random){
  if(!Number.isInteger(count)||count<2||count>5)throw Error('請選擇 2～5 口。');
  if(![10,20,100,1000,99999,9999999].includes(limit)||limit>s.max||!['+','-','*','mixed'].includes(operation))throw Error('請選擇有效的出題範圍與運算。');
  if(operation==='*'&&count!==2)throw Error('乘法請選擇 2 個數字。');
  if(count===2){randomProblem(s,limit,operation,random);return;}
  const previous=s.problem,signature=p=>JSON.stringify([p.terms||[p.a,p.b],p.ops||[p.op]]),pick=(lo,hi)=>lo+Math.floor(Math.max(0,Math.min(.999999999,random()))*(hi-lo+1));
  for(let attempt=0;attempt<8;attempt++){
   const terms=[operation==='-'?pick(count,limit):operation==='+'?pick(1,limit-count+1):pick(1,limit)],ops=[];let running=terms[0];
   for(let i=1;i<count;i++){const remaining=count-i-1;let op=operation;if(op==='mixed')op=running===1?'+':running===limit?'-':pick(0,1)?'+':'-';const n=op==='+'?pick(1,limit-running-(operation==='+'?remaining:0)):pick(1,running-1-(operation==='-'?remaining:0));terms.push(n);ops.push(op);running+=op==='+'?n:-n;}
   const candidate={terms,ops};if(!previous||signature(candidate)!==signature(previous)){setSequence(s,terms,ops);return;}
  }
  // Deterministic bounded alternative even when an injected RNG always returns one value.
  const terms=Array(count).fill(1),ops=Array(count-1).fill(operation==='-'?'-':'+');terms[0]=operation==='-'?count:1;
  if(previous&&signature({terms,ops})===signature(previous))terms[0]++;
  setSequence(s,terms,ops);
 }

 function validateChain({min,max,operation,total}){
  if(!Number.isInteger(min)||!Number.isInteger(max)||min<1||max>99999||min>max)
   throw Error('請填 1～99,999 的整數，最小值不能比最大值大。');
  if(!['mixed','+','-'].includes(operation)||![0,10,20,50].includes(total))
   throw Error('請重新選擇運算方式與題數。');
 }
 function restoreStart(s){
  s.digits=String(s.problem.a*s.scale).padStart(s.digits.length,'0').split('').map(Number);
  s.result=null;
 }
 function nextChain(s,settings,first=false,rng=Math.random){
  validateChain(settings);
  const {min,max,operation}=settings,cap=Math.floor(s.max);
  if(operation==='+'&&2*min>cap)throw Error('這個範圍無法相加，請降低最小值或改用 7 檔。');
  const pick=high=>min+Math.floor(rng()*(high-min+1));
  const canAdd=a=>operation!=='-'&&cap-a>=min;
  const canSubtract=a=>operation!=='+'&&a>=min;
  let a=value(s);
  const restart=first||(!canAdd(a)&&!canSubtract(a));
  if(restart)a=pick(operation==='+'?Math.min(max,cap-min):max);
  const add=canAdd(a)&&(!canSubtract(a)||rng()<.5);
  const b=pick(Math.min(max,add?cap-a:a));
  s.problem={a,b,op:add?'+':'-',answer:add?a+b:a-b};
  if(restart)restoreStart(s);
  s.result=null;
  return restart;
 }
 const api={validateChain,nextChain,restoreStart,MAX,create,value,move,clear,setProblem,setSequence,check,free,randomProblem,randomSequence};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AbacusPractice=api;
})(typeof window==='undefined'?globalThis:window);
