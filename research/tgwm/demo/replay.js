(() => {
 'use strict';
 const data=window.REPLAY_DATA, $=id=>document.getElementById(id);
 let seconds=0,timer=null;
 const lastStep=data.steps.length-1;
 const unknown=v=>v==null?'unknown':String(v);
 const ack=v=>v===true?'success':v===false?'failure':'unknown';
 const stepButtons=[];
 const frameStates={f:{path:null},g:{path:null}};
 function loadFrame(key,record){
  const state=frameStates[key];
  if(state.path===record.image)return;
  state.path=record.image;
  const img=$('image-'+key),message=$('frame-message-'+key),frame=$('frame-'+key);
  img.hidden=true;message.hidden=false;
  message.textContent='Loading the selected archived frame…';frame.setAttribute('aria-busy','true');
  function ready(){
   if(state.path!==record.image||!img.complete||!img.naturalWidth)return;
   img.hidden=false;message.hidden=true;frame.setAttribute('aria-busy','false');
  }
  img.onload=ready;
  img.onerror=()=>{
   if(state.path!==record.image)return;
   img.hidden=true;message.hidden=false;frame.setAttribute('aria-busy','false');
   message.textContent='Frame unavailable. Action annotations remain available below. Reload the page to retry.';
  };
  img.src=record.image;
  if(img.complete&&img.naturalWidth)ready();
 }
 function render(value){
  seconds=Math.max(0,Math.min(data.duration,Number(value)||0));
  const index=Math.min(data.steps.length-1,Math.floor(seconds/data.secondsPerStep)),step=data.steps[index];
  $('seek').value=seconds;$('clock').textContent=`${seconds} / ${data.duration}s`;
  const label=`Step ${index+1} of ${data.steps.length}: ${step.label}`;
  if($('step-title').textContent!==label)$('step-title').textContent=label;
  for(const record of step.arms){
   const key=record.arm.toLowerCase(),img=$('image-'+key);
   loadFrame(key,record);img.alt=`Archived ${record.arm} policy observation after ${record.action}; step ${index+1}`;
   $('original-'+key).href=record.image;
   $('caption-'+key).textContent=`Action: ${record.action}(${record.objects.join(', ')}). Acknowledgment: ${ack(record.ack)}. Retrieved entries: ${unknown(record.retrievedEntries)}. Original input/output tokens: ${unknown(record.inputTokens)} / ${unknown(record.outputTokens)}. Recorded elapsed since this episode's first saved frame: ${unknown(record.elapsedFromFirstFrame)}s.`;
  }
  const outcomes=data.steps[lastStep].arms.map(r=>`${r.arm} ${r.terminalComplete===true?'complete':r.terminalComplete===false?'not complete':'unknown'}`).join('; ');
  $('step-status').textContent=`Recorded terminal outcome: ${outcomes}. These are post-action inspection frames, not LLM visual inputs.`;
  $('provenance').textContent=JSON.stringify({replayStep:index+1,alignment:'action index,not simultaneous execution',frames:step.arms.map(r=>({policy:r.arm,image:r.image,sha256:r.sha256,action:r.action,objects:r.objects}))},null,2);
  stepButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  $('prev').disabled=index===0;$('next').disabled=index===lastStep;
  $('seek').setAttribute('aria-valuetext',`${seconds} seconds; ${label}`);
  $('step-link').href=`?step=${index+1}#replay`;
  $('step-link').textContent=`Link to step ${index+1}: ${step.label}`;
 }
 function pause(){if(timer!==null)clearInterval(timer);timer=null;$('play').textContent=seconds>=data.duration?'Replay':'Play 90-second replay';$('play').setAttribute('aria-pressed','false');}
 $('play').addEventListener('click',()=>{
  if(timer!==null){pause();return;}
  if(seconds>=data.duration)render(0);
  $('play').textContent='Pause';$('play').setAttribute('aria-pressed','true');
  timer=setInterval(()=>{render(seconds+(Number($('speed').value)||1));if(seconds>=data.duration)pause();},1000);
 });
 $('seek').addEventListener('input',event=>{pause();render(event.target.value);});
 function moveStep(delta){pause();render(Math.max(0,Math.min(lastStep,Math.floor(seconds/data.secondsPerStep)+delta))*data.secondsPerStep);}
 $('prev').addEventListener('click',()=>moveStep(-1));
 $('next').addEventListener('click',()=>moveStep(1));
 $('replay').addEventListener('keydown',event=>{
  if(event.target.tagName!=='BUTTON')return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();moveStep(event.key==='ArrowLeft'?-1:1);}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 for(const [index,step]of data.steps.entries()){
  const button=document.createElement('button');button.type='button';button.textContent=`${index+1}. ${step.label}`;
  button.addEventListener('click',()=>{pause();render(index*data.secondsPerStep);});stepButtons.push(button);$('step-nav').appendChild(button);
 }
 function row(parent,values){const tr=document.createElement('tr');for(const value of values){const td=document.createElement('td');td.textContent=unknown(value);tr.appendChild(td);}parent.appendChild(tr);}
 for(const arm of ['F','G']){
  const records=data.steps.flatMap(step=>step.arms.filter(r=>r.arm===arm));
  const total=key=>records.every(r=>r[key]!=null)?records.reduce((sum,r)=>sum+r[key],0):null;
  const terminal=records[records.length-1].terminalComplete;
  row($('episode-summary'),[arm,terminal===true?'complete':terminal===false?'not complete':'unknown',`${records.filter(r=>r.ack===true).length} / ${records.length} successful`,total('inputTokens'),total('outputTokens')]);
 }
 for(const [i,step]of data.steps.entries())for(const r of step.arms){row($('action-records'),[i+1,r.arm,`${r.action}(${r.objects.join(', ')})`,ack(r.ack),r.retrievedEntries,`${unknown(r.inputTokens)} / ${unknown(r.outputTokens)}`,r.elapsedFromFirstFrame]);}
 for(const record of data.traceOnly){
  const article=document.createElement('article');article.className='trace';
  const title=document.createElement('h3');title.textContent=`${record.arm}: ${record.complete===true?'goal complete':record.complete===false?'goal not complete':'goal outcome unknown'}`;article.appendChild(title);
  const info=document.createElement('p');info.className='quiet';info.textContent=`${record.actions.length} recorded actions; ${record.actions.filter(a=>a.ack===false).length} failed acknowledgments. No corresponding camera footage is shown.`;article.appendChild(info);
  const list=document.createElement('ol');for(const action of record.actions){const li=document.createElement('li');li.textContent=`${action.action}(${action.objects.join(', ')}) — acknowledgment ${ack(action.ack)}`;list.appendChild(li);}article.appendChild(list);$('trace-only').appendChild(article);
 }
 const requested=new URLSearchParams(window.location.search).getAll('step');
 const stepNumber=requested.length===1&&/^[1-9]\d*$/.test(requested[0])?Number(requested[0]):1;
 const initialStep=stepNumber>=1&&stepNumber<=data.steps.length?stepNumber-1:0;
 render(initialStep*data.secondsPerStep);pause();
 $('replay-controls').hidden=false;$('step-nav').hidden=false;$('playback-help').hidden=false;$('player-loading').hidden=true;
})();
