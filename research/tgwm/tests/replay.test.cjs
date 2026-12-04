/* Interaction tests for the public archived replay; no browser or external calls. */
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=path.join(__dirname,'../demo');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const ids=new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
const source=JSON.parse(fs.readFileSync(path.join(root,'replay-data.json'),'utf8'));
function boot(data){
 const elements={};let tick=null;
 function node(tag='div'){return{tagName:tag.toUpperCase(),children:[],attributes:{},handlers:{},value:'',textContent:'',appendChild(x){this.children.push(x)},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,f){this.handlers[k]=f}};}
 const c={window:{REPLAY_DATA:data},document:{getElementById(id){assert(ids.has(id),`Missing HTML ID ${id}`);return elements[id]??=node()},createElement:node},setInterval(f){assert(tick===null,'Duplicate playback timer');tick=f;return 1},clearInterval(){tick=null}};
 for(const id of ids)c.document.getElementById(id);
 elements.speed.value='1';
 vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,'replay.js'),'utf8'),c);
 return{e:elements,advance(){assert(tick);tick()},running(){return tick!==null}};
}
const app=boot(source),e=app.e;
assert(e.prev.disabled);assert(!e.next.disabled);assert.equal(e['step-nav'].children.length,5);
e['step-nav'].children[4].handlers.click();assert.equal(e.seek.value,72);assert(e.next.disabled);assert.equal(e['image-g'].src,'assets/g-4.png');
e.next.handlers.click();assert.equal(e.seek.value,72); // Boundary remains at the final step.
e['replay-controls'].handlers.keydown({target:{tagName:'BUTTON'},key:'ArrowLeft',preventDefault(){}});assert.equal(e.seek.value,54);
e['replay-controls'].handlers.keydown({target:{tagName:'INPUT'},key:'ArrowLeft',preventDefault(){throw Error('Range key should be left native')}});assert.equal(e.seek.value,54);
e.seek.handlers.input({target:{value:-10}});assert.equal(e.seek.value,0);assert(e.prev.disabled);
e.seek.handlers.input({target:{value:500}});assert.equal(e.seek.value,90);
e.play.handlers.click();assert.equal(e.seek.value,0);assert(app.running());
e.speed.value='3';app.advance();assert.equal(e.seek.value,3);
e.play.handlers.click();assert(!app.running());
e.seek.handlers.input({target:{value:89}});e.play.handlers.click();app.advance();assert.equal(e.seek.value,90);assert(!app.running());assert.equal(e.play.textContent,'Replay');
assert.equal(e['episode-summary'].children.length,2);assert.equal(e['action-records'].children.length,10);assert.equal(e['trace-only'].children.length,2);
const cells=row=>row.children.map(x=>x.textContent);
assert.deepEqual(cells(e['episode-summary'].children[0]),['F','complete','5 / 5 successful','9320','109']);
assert.deepEqual(cells(e['episode-summary'].children[1]),['G','complete','5 / 5 successful','6153','101']);
const missing=JSON.parse(JSON.stringify(source));missing.steps[0].arms[0].inputTokens=null;missing.steps[0].arms[0].ack=null;missing.steps[4].arms[1].terminalComplete=null;
const unknown=boot(missing).e;assert(unknown['caption-f'].textContent.includes('Acknowledgment: unknown'));assert.equal(cells(unknown['episode-summary'].children[0])[3],'unknown');assert(unknown['step-status'].textContent.includes('G unknown'));
console.log(JSON.stringify({status:'PASS',checks:['HTML/JS binding','step navigation','boundary controls','keyboard handling','range clamps','3x playback','pause and end','calculated summaries','unknown remains unknown','trace panels'],scope:'Node DOM harness, separate from native browser QA'}));
