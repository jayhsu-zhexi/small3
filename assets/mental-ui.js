(()=>{
 'use strict';
 const $=id=>document.getElementById(id), engine=window.MentalPractice, bridge=window.abacusBridge;
 const options=$('mentalOptions'),screen=$('mental'),report=$('mentalReport');
 const key='small3.mental.v1';
 let settings=engine.defaults,session=null,tick,advance;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(engine.valid(saved))settings={...engine.defaults,...saved};
 }catch{}
 for(let n=3;n<=10;n++)$('mCount').add(new Option(n+' 口',n));
 for(const n of [5,10,20,50])$('mTotal').add(new Option(n+' 題',n));
 function selected(){
  return {preset:$('mPreset').value,scope:$('mScope').value,focusTotal:+$('mFocusTotal').value,digits:$('mDigits').value,count:+$('mCount').value,
   operation:$('mOperation').value,minus:+$('mMinus').value,total:+$('mTotal').value};
 }
 function vertical(target,terms){
  target.style.setProperty('--rows',terms.length);
  target.replaceChildren(...terms.map(n=>{
   const row=document.createElement('div');
   if(n<0){
    const sign=document.createElement('span');
    sign.textContent='−';
    row.append(sign);
   }
   row.append(String(Math.abs(n)));
   return row;
  }));
 }
 function preview(){
  const seven=$('mPreset').value==='seven';
  $('mentalCustom').hidden=seven;
  $('scopeLabel').hidden=$('sevenNote').hidden=!seven;
  $('minusLabel').hidden=$('mOperation').value==='plus';
  const short=$('mCount').value==='3';
  if(short&&$('mMinus').value==='3')$('mMinus').value='0';
  $('mMinus').options[3].disabled=short;
  const config=selected();
  const both=seven&&config.scope==='all';
  $('focusTotalLabel').hidden=!seven||both;
  const first=config.scope==='first';
  $('sevenNote').textContent=both?'第 1～5 題為一位數 7 口，第 6～10 題為一、二位數混合 5 口。':
   first?'每題都是一位數 7 口。':'每題都是一、二位數混合 5 口。';
  $('sampleLeft').textContent=both?'第 1～5 題範例':seven?'純加法':'範例一';
  $('sampleRight').textContent=both?'第 6～10 題範例':seven?'加減混合':'範例二';
  const examples=seven
   ? [both?[8,3,-2,6,5,-4,7]:first?[1,3,2,6,4,8,6]:[4,12,7,6,70],
      first?[3,7,-9,1,5,4,-5]:[7,30,8,-20,9]]
   : [engine.question(config,0).terms,engine.question(config,1).terms];
  vertical($('mentalSample'),examples[0]);
  vertical($('mentalSample2'),examples[1]);
 }
 function configure(){
  if(session?.locked&&!session.finished)return;
  bridge.silence();
  pauseClock();
  for(const [name,value] of Object.entries(settings)){
   const field=$('m'+name[0].toUpperCase()+name.slice(1));
   if(field)field.value=String(value);
  }
  preview();
  options.showModal();
 }
 $('mentalForm').onchange=preview;
 $('mentalCancel').onclick=()=>options.close();
 options.onclose=()=>{if(!screen.hidden)resumeClock();else bridge.resume();};
 $('mentalForm').onsubmit=e=>{
  e.preventDefault();
  bridge.pause();
  settings=selected();
  try{localStorage.setItem(key,JSON.stringify(settings));}catch{}
  options.close();
  start();
 };
 function format(ms){
  const sec=Math.floor(ms/1000);
  return [Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':');
 }
 function updateClock(){
  $('mentalClock').textContent=format(session.elapsed+(session.since===null?0:performance.now()-session.since));
 }
 function pauseClock(){
  clearInterval(tick);
  if(session&&session.since!==null){
   session.elapsed+=performance.now()-session.since;
   session.since=null;
   updateClock();
  }
 }
 function resumeClock(){
  if(!session||session.finished||session.locked&&session.index===session.questions.length-1||document.hidden||options.open||screen.hidden||session.since!==null)return;
  session.since=performance.now();
  updateClock();
  tick=setInterval(updateClock,500);
 }
 document.addEventListener('visibilitychange',()=>document.hidden?pauseClock():resumeClock());
 function sound(){
  $('mentalSound').textContent=bridge.enabled()?'♪ 音效開':'♪ 音效關';
  $('mentalSound').setAttribute('aria-pressed',String(bridge.enabled()));
 }
 $('mentalSound').onclick=()=>{$('soundToggle').click();sound();};
 $('toMental').onclick=()=>{
  if(!session||session.finished){configure();return;}
  bridge.pause();
  screen.hidden=false;
  sound();resumeClock();
 };
 $('toBeads').onclick=()=>{
  if(session.locked&&!session.finished)return;
  pauseClock();
  screen.hidden=true;
  bridge.resume();
 };
 $('mentalSetup').onclick=configure;
 function start(){
  clearTimeout(advance);
  pauseClock();
  session={questions:engine.round(settings),index:0,lights:[],elapsed:0,since:null,finished:false};
  screen.hidden=false;
  sound();resumeClock();showQuestion();
 }
 function lights(){
  const {index,questions,lights}=session;
  const offset=Math.floor(index/10)*10;
  $('mentalLights').replaceChildren(...questions.slice(offset,offset+10).map((_,i)=>{
   const dot=document.createElement('span'),n=i+offset;
   dot.textContent=n+1;
   dot.dataset.result=lights[n]||'';
   if(index===n)dot.setAttribute('aria-current','step');
   dot.setAttribute('aria-label','第 '+(n+1)+' 題'+({hit:'首次答對',miss:'答錯過'}[lights[n]]||'未作答'));
   return dot;
  }));
 }
 function showQuestion(){
  const {questions,index}=session;
  session.input='';session.locked=false;session.replace=false;
  $('mentalLevel').textContent=(settings.preset==='seven'?'七級':'自訂')+' · '+questions[index].terms.length+' 口';
  $('mentalNumber').textContent='第 '+(index+1)+' / '+questions.length+' 題';
  vertical($('mentalTerms'),questions[index].terms);
  $('mentalHint').textContent='由上往下算，輸入答案';
  $('mentalCheck').textContent='確認答案';
  lights();renderInput();
  $('mentalValue').focus({preventScroll:true});
 }
 function renderInput(){
  $('mentalValue').textContent=session.input||'？';
  $('mentalValue').dataset.empty=String(!session.input);
  $('mentalCheck').disabled=!session.input||session.locked;
  $('mentalSetup').disabled=$('toBeads').disabled=session.locked&&!session.finished;
  for(const key of $('mentalKeys').children)key.disabled=session.locked;
 }
 function type(k){
  if(session.locked)return;
  if(k==='清除')session.input='';
  else if(k==='⌫')session.input=session.input.slice(0,-1);
  else if(session.replace||session.input==='0')session.input=k;
  else if(session.input.length<4)session.input+=k;
  session.replace=false;
  $('mentalHint').textContent='算好了就按確認答案';
  renderInput();
 }
 for(const k of ['7','8','9','4','5','6','1','2','3','清除','0','⌫']){
  const btn=document.createElement('button');
  btn.textContent=k;
  if(k==='⌫')btn.setAttribute('aria-label','退一格');
  btn.onclick=()=>type(k);
  $('mentalKeys').append(btn);
 }
 function check(){
  if(session.finished){report.showModal();return;}
  if(session.locked||!session.input)return;
  const {index,questions}=session;
  const ok=Number(session.input)===questions[index].answer;
  session.lights[index] ||= ok?'hit':'miss';
  lights();
  bridge.answer(ok);
  session.replace=!ok;
  session.locked=ok;
  $('mentalHint').textContent=ok?'答對了，你真棒！':'再算一次，直接輸入新答案';
  renderInput();
  if(!ok)return;
  const last=index===questions.length-1;
  if(last)pauseClock();
  advance=setTimeout(()=>{
   if(!last){session.index++;showQuestion();return;}
   session.finished=true;
   const total=questions.length,right=session.lights.filter(x=>x==='hit').length;
   $('mentalScore').textContent='首次答對率 '+Math.round(right*100/total)+'%';
   $('mentalStats').textContent='完成 '+total+' 題 · 用時 '+format(session.elapsed)+'\n首次答對 '+right+' 題 · 答錯過 '+(total-right)+' 題';
   renderInput();
   $('mentalCheck').textContent='查看成績';
   $('mentalCheck').disabled=false;
   report.showModal();
   bridge.celebrate(total,right===total);
  },last?2000:1150);
 }
 $('mentalCheck').onclick=check;
 $('mentalAgain').onclick=()=>{report.close();start();};
 $('mentalDone').onclick=()=>{report.close();$('toBeads').click();};
 document.addEventListener('keydown',e=>{
  if(screen.hidden||document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return;
  const k={Backspace:'⌫',Delete:'清除'}[e.key]||e.key;
  if(!/^[0-9]$/.test(k)&&!['⌫','清除','Enter'].includes(k))return;
  if(k!=='Enter')$('mentalValue').focus({preventScroll:true});
  if(k==='Enter'&&e.target.matches('button:not(#mentalKeys button):not(#mentalCheck)'))return;
  e.preventDefault();
  if(!e.repeat)k==='Enter'?check():type(k);
 });
})();
