import {clone,validate,visible,move,toggle,addNode,addEdge,save,load} from './model.mjs';
import {autoLayout,routes,evaluate} from './layout.mjs';
import {example} from './examples.mjs';
const $=id=>document.getElementById(id), svg=$('canvas'), ns='http://www.w3.org/2000/svg', KEY='smd-layout-v1';
let g, selection='', selectedEdge='', drag=null, menuRegion='', fitted=false;
function tell(s){$('status').textContent=s;}
function fresh(data){const next=clone(validate(data));if(!next.layout){const r=autoLayout(next);next.layout=r.layout;}return next;}
try{const stored=localStorage.getItem(KEY);g=stored?fresh(load(stored)):fresh(example);tell(stored?'Saved diagram restored without layout regeneration.':'Initial layout generated.');}catch(e){g=fresh(example);tell('Saved diagram could not be loaded: '+e.message);}
function elem(tag,attrs={},parent=svg){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el;}
function optionList(id,values,current){const el=$(id);el.replaceChildren();for(const [value,label] of values){const o=document.createElement('option');o.value=value;o.textContent=label;el.append(o);}if(values.some(v=>v[0]===current))el.value=current;}
function fit(){const v=visible(g),rr=routes(g);const pts=[...v.nodes.flatMap(n=>[{x:n.x-30,y:n.y-30},{x:n.x+30,y:n.y+30}]),...v.regions.flatMap(r=>[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y+r.h}]),...rr.flatMap(e=>e.points)];const x=Math.min(0,...pts.map(p=>p.x))-30,y=Math.min(0,...pts.map(p=>p.y))-30,w=Math.max(400,...pts.map(p=>p.x))-x+30,h=Math.max(300,...pts.map(p=>p.y))-y+30;svg.setAttribute('viewBox',[x,y,w,h].join(' '));svg.setAttribute('width',w);svg.setAttribute('height',h);fitted=true;}
function draw(full=true){
 if(!fitted)fit();const v=visible(g),rr=routes(g);svg.replaceChildren();
 const defs=elem('defs'),marker=elem('marker',{id:'arrow',markerWidth:8,markerHeight:8,refX:7,refY:4,orient:'auto'},defs);elem('path',{d:'M0 0 L8 4 L0 8Z',fill:'#455569'},marker);
 for(const r of v.regions.slice().sort((a,b)=>b.w*b.h-a.w*a.h)){const p=elem('g',{'data-region':r.id,class:'region'+(r.id===selection?' chosen':'')});elem('rect',{x:r.x,y:r.y,width:r.w,height:r.h,rx:6},p);const t=elem('text',{x:r.x+9,y:r.y+17},p);t.textContent=r.id;}
 for(const e of rr){const d=e.points.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
  elem('path',{d,class:'edge'+(e.id===selectedEdge?' chosen':''),'marker-end':'url(#arrow)'});elem('path',{d,class:'edge-hit','data-edge':e.id});
 }
 for(const n of v.nodes){const p=elem('g',{'data-node':n.id,class:'node'+(n.id===selection?' chosen':'')});elem('circle',{cx:n.x,cy:n.y,r:20},p);const t=elem('text',{x:n.x,y:n.y+4,'text-anchor':'middle'},p);t.textContent=n.id;}
 const e=rr.find(e=>e.id===selectedEdge);if(e&&e.a===e.source&&e.b===e.target ){(g.layout.routes[e.id]??e.points.slice(1,-1)).forEach((p,i)=>elem('circle',{cx:p.x,cy:p.y,r:6,class:'bend','data-bend':i}));}
 if(full){
  const ids=[...g.nodes,...g.regions].map(n=>[n.id,n.id]),visibleIds=[...v.nodes,...v.regions].map(n=>[n.id,n.id]);
  optionList('selected',[['','None'],...visibleIds],selection);
  optionList('parent',[['','Root'],...g.regions.map(n=>[n.id,n.id])],$('parent').value);
  optionList('source',ids,$('source').value);optionList('target',ids,$('target').value);
  optionList('edge',[['','None'],...rr.map(e=>[e.id,e.id+' ('+e.a+' → '+e.b+')'])],selectedEdge);
  $('toggle').disabled=!g.layout.regions[selection];
  const m=evaluate(g);$('metrics').textContent='Crossings: '+m.crossings+' | Obstructions: '+m.obstructions+' | Overlaps: '+m.overlaps+' | Length: '+m.length+' | Bends: '+m.bends+' | Shared edge length: '+m.sharedLength;
 }
}
function world(e){const p=new DOMPoint(e.clientX,e.clientY);return p.matrixTransform(svg.getScreenCTM().inverse());}
function adjustBounds(){ // expand containing boundaries to include direct children; never translate siblings
 const depths=new Map(g.regions.map(r=>[r.id,0]));for(const r of g.regions){let p=r.parent;while(p){depths.set(r.id,depths.get(r.id)+1);p=g.regions.find(x=>x.id===p)?.parent;}}
 for(const r of g.regions.slice().sort((a,b)=>depths.get(b.id)-depths.get(a.id))){
  const b=g.layout.regions[r.id];if(b.collapsed)continue;
  const children=[...g.nodes.filter(n=>n.parent===r.id).map(n=>{const p=g.layout.positions[n.id];return {x:p.x-20,y:p.y-20,w:40,h:40};}),...g.regions.filter(n=>n.parent===r.id).map(n=>g.layout.regions[n.id])];
  if(!children.length)continue;const x=Math.min(b.x,...children.map(n=>n.x-25)),y=Math.min(b.y,...children.map(n=>n.y-25)),right=Math.max(b.x+b.w,...children.map(n=>n.x+n.w+25)),bottom=Math.max(b.y+b.h,...children.map(n=>n.y+n.h+25));Object.assign(b,{x,y,w:right-x,h:bottom-y});
 }
}
function editableEdge(){const e=routes(g).find(e=>e.id===selectedEdge);if(!e||e.a!==e.source||e.b!==e.target)throw Error('Select a visible transition with original endpoints');return e;}
function ensureBends(e){if(!g.layout.routes[e.id]?.length){const p=e.points;g.layout.routes[e.id]=p.length>2?p.slice(1,-1).map(x=>({...x})):[{x:(p[0].x+p.at(-1).x)/2,y:(p[0].y+p.at(-1).y)/2}];}return g.layout.routes[e.id];}
function nearestSegment(points,p){let best=0,min=Infinity;for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);if(d<min){min=d;best=i;}}return best;}
svg.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;const n=e.target.closest('[data-node]'),r=e.target.closest('[data-region]'),b=e.target.closest('[data-bend]'),ed=e.target.closest('[data-edge]'),p=world(e);
 try{
 if(b){const edge=editableEdge();if(!g.layout.routes[edge.id]?.length)ensureBends(edge);drag={kind:'bend',index:Number(b.dataset.bend),last:p};}
 else if(n||r){selection=n?.dataset.node??r.dataset.region;drag={kind:'node',id:selection,last:p};}
 else if(ed){selectedEdge=ed.dataset.edge;const edge=editableEdge();const bends=g.layout.routes[edge.id]??edge.points.slice(1,-1);const i=Math.min(nearestSegment(edge.points,p),bends.length);g.layout.routes[edge.id]=bends.map(x=>({...x}));g.layout.routes[edge.id].splice(i,0,{x:p.x,y:p.y});drag={kind:'bend',index:i,last:p};}
 else return;svg.setPointerCapture(e.pointerId);draw(false);e.preventDefault();
 }catch(err){tell(err.message);draw();}
});
svg.addEventListener('pointermove',e=>{if(!drag)return;const p=world(e);if(drag.kind==='node')move(g,drag.id,p.x-drag.last.x,p.y-drag.last.y);else g.layout.routes[selectedEdge][drag.index]={x:p.x,y:p.y};drag.last=p;draw(false);});
function finish(){if(drag){drag=null;adjustBounds();draw();tell('Layout changed. Save to preserve it.');}}
svg.addEventListener('pointerup',finish);svg.addEventListener('pointercancel',finish);
svg.addEventListener('contextmenu',e=>{const id=e.target.closest('[data-region]')?.dataset.region??e.target.closest('[data-node]')?.dataset.node;if(!g.layout.regions[id])return;e.preventDefault();menuRegion=id;const m=$('menu');m.hidden=false;m.style.left=Math.min(e.clientX,innerWidth-135)+'px';m.style.top=Math.min(e.clientY,innerHeight-60)+'px';$('menuToggle').textContent=g.layout.regions[id].collapsed?'Expand':'Collapse';$('menuToggle').focus();});
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))$('menu').hidden=true;});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('menu').hidden=true;});
function action(id,fn){$(id).addEventListener('click',()=>{try{fn();draw();}catch(e){tell(e.message);}});}
function switchRegion(id){toggle(g,id);selection=id;tell('Region toggled; other node coordinates unchanged.');}
action('menuToggle',()=>{switchRegion(menuRegion);$('menu').hidden=true;});action('toggle',()=>switchRegion(selection));
$('selected').addEventListener('change',()=>{selection=$('selected').value;draw();});$('edge').addEventListener('change',()=>{selectedEdge=$('edge').value;draw();});
for(const [id,dx,dy] of [['left',-10,0],['right',10,0],['up',0,-10],['down',0,10]])action(id,()=>{move(g,selection,dx,dy);adjustBounds();});
action('bend',()=>{const e=editableEdge();ensureBends(e);tell('Drag the bend handles to adjust the route.');});
for(const [id,dy] of [['bendUp',-12],['bendDown',12]])action(id,()=>{const b=ensureBends(editableEdge());b[0].y+=dy;});
action('resetRoute',()=>{delete g.layout.routes[selectedEdge];});
action('addNode',()=>{const id=$('nodeId').value.trim(),parent=$('parent').value||null,b=parent?g.layout.regions[parent]:null;if(b?.collapsed)throw Error('Expand the parent first');const children=g.nodes.filter(n=>(n.parent??null)===parent);const x=b?b.x+55:50,y=Math.max(b?b.y+55:50,...children.map(n=>g.layout.positions[n.id].y+65));addNode(g,id,x,y,parent);selection=id;adjustBounds();fit();$('nodeId').value='';});
action('addEdge',()=>{let i=1;const ids=new Set([...g.nodes,...g.regions,...g.edges].map(x=>x.id));while(ids.has('edge'+i))i++;addEdge(g,'edge'+i,$('source').value,$('target').value);selectedEdge='edge'+i;});
action('auto',()=>{if(!confirm('Replace all manual positions and routes with a fresh layout?'))return;g.layout=autoLayout(g).layout;fit();tell('New automatic layout selected.');});
action('example',()=>{if(!confirm('Replace the current diagram? Export first to keep edits.'))return;g=fresh(example);selection=selectedEdge='';fit();});
action('fit',fit);
action('save',()=>{localStorage.setItem(KEY,save(g));tell('Saved locally. Reopening restores this layout.');});
action('export',()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([save(g)],{type:'application/json'}));a.href=url;a.download='smd-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('import').addEventListener('change',async()=>{try{const file=$('import').files[0];if(!file)return;if(file.size>5e6)throw Error('File too large');const next=fresh(load(await file.text()));g=next;selection=selectedEdge='';fit();draw();tell('Imported diagram. Existing geometry was retained.');}catch(e){tell(e.message);}finally{$('import').value='';}});
draw();
