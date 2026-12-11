const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'), code=html.split('<script>')[1].split('</script>')[0];
class El {
 constructor(){this.value='';this.style={};this.attrs={};this.children=[];this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x),toggle:(x,v)=>v?this.classes.add(x):this.classes.delete(x)}}
 setAttribute(k,v){this.attrs[k]=v}
 set innerHTML(v){this._html=v;this.children=[];if(this.isSelect){this.options=[...v.matchAll(/<option value="([^"]*)"/g)].map(m=>({value:m[1]}));this.value=this.options[0]?.value??'';}}
 appendChild(e){this.children.push(e);if(this.isSelect)this.options.push(e)}
 querySelectorAll(q){const attr=q.slice(1,-1);return this.children.filter(x=>x._html?.includes(attr)).map((x,i)=>{x.controls??={};return x.controls[attr]??=(Object.assign(new El(),{dataset:{[attr.slice(5)]:String(i)}}))});}
 scrollIntoView(){}
}
const items=new Map(), events={};const el=id=>{if(!items.has(id))items.set(id,new El());return items.get(id)};
const basis=el('doseBasis');basis.isSelect=true;basis.value='total';
el('syringe').value='100';el('doseUnit').value='mcg';const waterBtn=new El();waterBtn.dataset={water:'2'};
const ctx={document:{getElementById:el,createElement:()=>new El(),querySelectorAll:()=>[waterBtn],addEventListener:(x,f)=>events[x]=f},navigator:{},location:{protocol:'file:'},window:{matchMedia:()=>({matches:true}),scrollTo(){}}};
vm.runInNewContext(code,ctx);
assert.match(html,/filter:grayscale\(1\)/);
for(const id of ['singleName','singleMg','waterMl','syringe','doseVal','doseUnit','doseBasis']) assert.match(html,new RegExp('<label for="'+id+'"'));
el('calculate').onclick();assert.equal(el('error').style.display,'block');
waterBtn.onclick();assert.equal(el('waterMl').value,'2');
el('singleMg').value='8';el('doseVal').value='200';el('calculate').onclick();assert.ok(!el('results').classes.has('hidden'));
el('showMath').onclick();assert.equal(el('showMath').attrs['aria-expanded'],'true');
events.input();assert.ok(el('results').classes.has('hidden'));
el('blendBtn').onclick();assert.equal(el('blendBtn').attrs['aria-pressed'],'true');
el('addCompound').onclick();
const list=el('compoundList'), controls=type=>list.querySelectorAll('[data-'+type+']');
const c=controls('name')[2];c.value='Sample C';c.oninput({target:c});basis.value='c2';
let r=controls('remove')[0];r.onclick({currentTarget:r});assert.equal(basis.value,'c1');
assert.equal(basis.options.find(o=>o.value===basis.value).textContent,'Sample C');
el('addCompound').onclick();r=controls('remove')[1];r.onclick({currentTarget:r});assert.equal(basis.value,'');
for(const obj of controls('mg')){obj.value='8';obj.oninput({target:obj})}
el('calculate').onclick();assert.match(el('error').textContent,/Choose which blend/);
el('reset').onclick();assert.equal(basis.value,'total');assert.equal(el('showMath').attrs['aria-expanded'],'false');
assert.equal(el('waterMl').value,'');
assert.equal(JSON.parse(fs.readFileSync('manifest.json','utf8')).name,'TangoBravo Calculator 2.0 Preview');
async function offline(){
 const callbacks={}, cache=new Map(), cleared=[];let offline=false;
 const origin='https://example.test';const scope=origin+'/preview/';
 const oldPreview='tangobravo-preview:/preview/:v1', oldLive='bbw-simple-final-v1';
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{
  URL,Request,Response,
  self:{registration:{scope},clients:{claim(){}},skipWaiting(){},addEventListener:(k,f)=>callbacks[k]=f},
  caches:{keys:async()=>[oldPreview,oldLive],delete:async k=>cleared.push(k),open:async()=>({addAll:async rs=>{for(const r of rs)cache.set(r.url,new Response('cached '+r.url));},match:async k=>cache.get(k),put:async(k,r)=>cache.set(k,r)})},
  fetch:async ()=>{if(offline)throw Error('offline');return {ok:true,type:'basic',clone:()=>new Response('updated'),text:async()=> 'updated'};}
 });
 const dispatch=async(k,e={})=>{let promise;callbacks[k]({...e,waitUntil:p=>promise=p,respondWith:p=>promise=p});return await promise;};
 await dispatch('install');await dispatch('activate');assert.deepEqual(cleared,[oldPreview]);
 const req=(url,mode='navigate',method='GET')=>({request:{url,mode,method}});
 assert.equal(await (await dispatch('fetch',req(scope))).text(),'updated');
 offline=true;assert.equal(await (await dispatch('fetch',req(scope))).text(),'updated');
 assert.match(await (await dispatch('fetch',req(scope+'crowned-lion.png','cors'))).text(),/cached/);
 assert.equal(await dispatch('fetch',req(origin+'/main/index.html')),undefined);
 assert.equal(await dispatch('fetch',req(scope,'navigate','POST')),undefined);
}
offline().then(()=>console.log('PASS: UI state, stale results, keyboard attributes, blend selection, reset, manifest, offline cache fallback and scope isolation'));
