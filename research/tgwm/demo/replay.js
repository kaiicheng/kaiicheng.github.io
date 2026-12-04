(() => {
 'use strict';
 const data=window.REPLAY_DATA, $=id=>document.getElementById(id);
 let seconds=0,timer=null;
 const unknown=v=>v==null?'unknown':String(v);
 function render(value){
  seconds=Math.max(0,Math.min(data.duration,Number(value)||0));
  const index=Math.min(data.steps.length-1,Math.floor(seconds/data.secondsPerStep)),step=data.steps[index];
  $('seek').value=seconds;$('clock').textContent=`${seconds} / ${data.duration}s`;
  const label=`Step ${index+1} of ${data.steps.length}: ${step.label}`;
  if($('step-title').textContent!==label)$('step-title').textContent=label;
  for(const record of step.arms){
   const key=record.arm.toLowerCase(),img=$('image-'+key);
   img.src=record.image;img.alt=`Archived ${record.arm} policy observation after ${record.action};step ${index+1}`;
   $('caption-'+key).textContent=`Action: ${record.action}(${record.objects.join(', ')}). Acknowledgment: ${record.ack?'success':'failure'}. Retrieved entries: ${record.retrievedEntries}. Original input/output tokens: ${unknown(record.inputTokens)} / ${unknown(record.outputTokens)}. Recorded elapsed since this episode's first saved frame: ${record.elapsedFromFirstFrame}s.`;
  }
  $('step-status').textContent='Recorded terminal outcome: F complete; G complete. These are post-action inspection frames, not LLM visual inputs.';
  $('provenance').textContent=JSON.stringify({replayStep:index+1,alignment:'action index,not simultaneous execution',frames:step.arms.map(r=>({policy:r.arm,image:r.image,sha256:r.sha256,action:r.action,objects:r.objects}))},null,2);
 }
 function pause(){if(timer!==null)clearInterval(timer);timer=null;$('play').textContent=seconds>=data.duration?'Replay':'Play 90-second replay';$('play').setAttribute('aria-pressed','false');}
 $('play').addEventListener('click',()=>{
  if(timer!==null){pause();return;}
  if(seconds>=data.duration)render(0);
  $('play').textContent='Pause';$('play').setAttribute('aria-pressed','true');
  timer=setInterval(()=>{render(seconds+1);if(seconds>=data.duration)pause();},1000);
 });
 $('seek').addEventListener('input',event=>{pause();render(event.target.value);});
 $('prev').addEventListener('click',()=>{pause();render((Math.max(0,Math.min(4,Math.floor(seconds/data.secondsPerStep))-1))*data.secondsPerStep);});
 $('next').addEventListener('click',()=>{pause();render(Math.min(4,Math.floor(seconds/data.secondsPerStep)+1)*data.secondsPerStep);});
 for(const record of data.traceOnly){
  const article=document.createElement('article');article.className='trace';
  const title=document.createElement('h3');title.textContent=`${record.arm}: ${record.complete?'goal complete':'goal not complete'}`;article.appendChild(title);
  const list=document.createElement('ol');for(const action of record.actions){const li=document.createElement('li');li.textContent=`${action.action}(${action.objects.join(', ')}) — acknowledgment ${action.ack?'success':'failure'}`;list.appendChild(li);}article.appendChild(list);$('trace-only').appendChild(article);
 }
 render(0);
})();
