/* Interaction tests for the public archived replay; no browser or external calls. */
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=path.join(__dirname,'../demo');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const ids=new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
const source=JSON.parse(fs.readFileSync(path.join(root,'replay-data.json'),'utf8'));
function boot(data,query=''){
 const elements={},documentEvents={};let tick=null;
 function node(tag='div'){return{tagName:tag.toUpperCase(),children:[],attributes:{},handlers:{},value:'',textContent:'',complete:false,naturalWidth:0,srcWrites:0,set src(value){this.imagePath=value;this.srcWrites++},get src(){return this.imagePath},appendChild(x){this.children.push(x)},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,f){this.handlers[k]=f}};}
 const c={URLSearchParams,window:{REPLAY_DATA:data,location:{search:query}},document:{hidden:false,getElementById(id){assert(ids.has(id),`Missing HTML ID ${id}`);return elements[id]??=node()},createElement:node,addEventListener(k,f){documentEvents[k]=f}},setInterval(f){assert(tick===null,'Duplicate playback timer');tick=f;return 1},clearInterval(){tick=null}};
 for(const id of ids)c.document.getElementById(id);
 elements.speed.value='1';
 vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,'replay.js'),'utf8'),c);
 return{e:elements,advance(){assert(tick);tick()},running(){return tick!==null},hide(){c.document.hidden=true;documentEvents.visibilitychange()}};
}
const app=boot(source),e=app.e;
assert(e.prev.disabled);assert(!e.next.disabled);assert.equal(e['step-nav'].children.length,5);
e['step-nav'].children[4].handlers.click();assert.equal(e.seek.value,72);assert(e.next.disabled);assert.equal(e['image-g'].src,'assets/g-4.png');
assert.equal(e['original-g'].href,'assets/g-4.png');assert.equal(e['step-link'].href,'?step=5#replay');
e.next.handlers.click();assert.equal(e.seek.value,72); // Boundary remains at the final step.
e.replay.handlers.keydown({target:{tagName:'BUTTON'},key:'ArrowLeft',preventDefault(){}});assert.equal(e.seek.value,54);
e.replay.handlers.keydown({target:{tagName:'INPUT'},key:'ArrowLeft',preventDefault(){throw Error('Range key should be left native')}});assert.equal(e.seek.value,54);
e.seek.handlers.input({target:{value:-10}});assert.equal(e.seek.value,0);assert(e.prev.disabled);
e.seek.handlers.input({target:{value:500}});assert.equal(e.seek.value,90);
e.play.handlers.click();assert.equal(e.seek.value,0);assert(app.running());
e.speed.value='3';const writes=e['image-f'].srcWrites;app.advance();assert.equal(e.seek.value,3);assert.equal(e['image-f'].srcWrites,writes,'Same frame must not be requested each timer tick');
e.play.handlers.click();assert(!app.running());
e.seek.handlers.input({target:{value:89}});e.play.handlers.click();app.advance();assert.equal(e.seek.value,90);assert(!app.running());assert.equal(e.play.textContent,'Replay');
assert.equal(e['episode-summary'].children.length,2);assert.equal(e['action-records'].children.length,10);assert.equal(e['trace-only'].children.length,2);
const cells=row=>row.children.map(x=>x.textContent);
assert.deepEqual(cells(e['episode-summary'].children[0]),['F','complete','5 / 5 successful','9320','109']);
assert.deepEqual(cells(e['episode-summary'].children[1]),['G','complete','5 / 5 successful','6153','101']);
e.play.handlers.click();app.hide();assert(!app.running());assert.equal(e.play.attributes['aria-pressed'],'false');
const frameApp=boot(source),f=frameApp.e;
assert(f['image-f'].hidden);assert(!f['frame-message-f'].hidden);
const oldLoad=f['image-f'].onload;
f['step-nav'].children[1].handlers.click();f['image-f'].complete=true;f['image-f'].naturalWidth=800;
oldLoad();assert(f['image-f'].hidden,'Late load from an old selection must not reveal a frame');
f['image-f'].onload();assert(!f['image-f'].hidden);assert(f['frame-message-f'].hidden);assert.equal(f['frame-f'].attributes['aria-busy'],'false');
f['image-g'].onerror();assert(f['image-g'].hidden);assert(f['frame-message-g'].textContent.includes('Frame unavailable'));assert(f['caption-g'].textContent.includes('grab(315)'));
const missing=JSON.parse(JSON.stringify(source));missing.steps[0].arms[0].inputTokens=null;missing.steps[0].arms[0].ack=null;missing.steps[4].arms[1].terminalComplete=null;
const unknown=boot(missing).e;assert(unknown['caption-f'].textContent.includes('Acknowledgment: unknown'));assert.equal(cells(unknown['episode-summary'].children[0])[3],'unknown');assert(unknown['step-status'].textContent.includes('G unknown'));
missing.traceOnly[0].complete=null;assert(boot(missing).e['trace-only'].children[0].children[0].textContent.includes('unknown'));
for(let step=1;step<=source.steps.length;step++){
 const linked=boot(source,`?step=${step}`).e;
 assert.equal(linked.seek.value,(step-1)*source.secondsPerStep);
 assert.equal(linked['original-f'].href,`assets/f-${step-1}.png`);
 assert.equal(linked['step-link'].href,`?step=${step}#replay`);
}
for(const query of ['?step=0','?step=6','?step=-1','?step=1.5','?step=3abc','?step=NaN','?step=2&step=4','?step=999999999999999999999999999'])assert.equal(boot(source,query).e.seek.value,0);
console.log(JSON.stringify({status:'PASS',checks:['HTML/JS binding','step navigation','boundary controls','keyboard handling','range clamps','3x playback','pause and end','calculated summaries','unknown remains unknown','trace panels','background pause','no repeated frame requests','loading and failure state','stale image callback rejection','five direct step links','invalid and ambiguous step fallback','original-resolution image links'],scope:'Node DOM harness, separate from native browser QA'}));
