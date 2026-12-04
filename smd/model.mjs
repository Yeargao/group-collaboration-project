// Stable logical graph, separate from persistent geometry.
export const R=20;
export const clone=x=>JSON.parse(JSON.stringify(x));
const id=x=>typeof x==='string' && /^[A-Za-z0-9_-]{1,80}$/.test(x) && !Object.hasOwn(Object.prototype,x);
const finite=x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1e7;
const point=p=>p&&finite(p.x)&&finite(p.y);
export function validate(g){
 if(!g||g.version!==1||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||!Array.isArray(g.regions))throw Error('Invalid graph version or arrays');
 if(g.nodes.length+g.regions.length>500||g.edges.length>2000)throw Error('Graph exceeds supported size');
 const all=new Map();
 for(const x of [...g.nodes,...g.regions]){if(!x||!id(x.id)||all.has(x.id))throw Error('Invalid or duplicate ID');all.set(x.id,x);}
 const regions=new Set(g.regions.map(r=>r.id));
 for(const x of all.values()){
  const seen=new Set([x.id]);let p=x.parent??null;
  while(p!==null){if(!regions.has(p)||seen.has(p))throw Error('Invalid or cyclic containment');seen.add(p);p=all.get(p).parent??null;}
 }
 const es=new Set();
 for(const e of g.edges){if(!e||!id(e.id)||es.has(e.id)||all.has(e.id)||!all.has(e.source)||!all.has(e.target))throw Error('Invalid edge');es.add(e.id);}
 if(g.layout!=null){
  const l=g.layout;if(!l.positions||!l.regions||!l.routes)throw Error('Invalid layout');
  for(const n of g.nodes)if(!point(l.positions[n.id]))throw Error('Missing or invalid node position');
  for(const r of g.regions){const b=l.regions[r.id];if(!point(b)||!finite(b.w)||!finite(b.h)||b.w<2*R||b.h<2*R||typeof b.collapsed!=='boolean')throw Error('Invalid region geometry');}
  for(const e of g.edges){const p=l.routes[e.id];if(p!==undefined&&(!Array.isArray(p)||p.length>100||!p.every(point)))throw Error('Invalid edge waypoints');}
 }
 return g;
}
export function visible(g){
 const map=new Map([...g.nodes,...g.regions].map(x=>[x.id,x]));
 const rs=new Set(g.regions.map(x=>x.id));
 const l=g.layout;
 function representative(id){
  let cur=id, rep=id;
  while(cur!=null){if(rs.has(cur)&&l.regions[cur].collapsed)rep=cur;cur=map.get(cur).parent??null;}
  return rep;
 }
 const nodes=g.nodes.filter(n=>representative(n.id)===n.id).map(n=>({...l.positions[n.id],id:n.id,w:2*R,h:2*R}));
 const regions=[];
 for(const r of g.regions)if(representative(r.id)===r.id){
  const b=l.regions[r.id];
  if(b.collapsed)nodes.push({id:r.id,x:b.x+b.w/2,y:b.y+b.h/2,w:2*R,h:2*R,region:true});
  else regions.push({...b,id:r.id});
 }
 const edges=g.edges.map(e=>({...e,a:representative(e.source),b:representative(e.target)})).filter(e=>e.a!==e.b||(e.source===e.target&&e.a===e.source));
 return {nodes,regions,edges};
}
export function toggle(g,id){const b=g.layout.regions[id];if(!b)throw Error('Unknown region');b.collapsed=!b.collapsed;}
export function move(g,id,dx,dy){
 if(!finite(dx)||!finite(dy))throw Error('Invalid displacement');
 const map=new Map([...g.nodes,...g.regions].map(x=>[x.id,x]));
 if(!map.has(id))throw Error('Unknown node');
 const moved=new Set();
 for(const x of map.values()){let p=x.id;while(p!=null){if(p===id){moved.add(x.id);break;}p=map.get(p).parent??null;}}
 for(const k of moved){const p=g.layout.positions[k]??g.layout.regions[k];p.x+=dx;p.y+=dy;}
 for(const e of g.edges)if(moved.has(e.source)&&moved.has(e.target))for(const p of g.layout.routes[e.id]??[]){p.x+=dx;p.y+=dy;}
}
export function addNode(g,id,x,y,parent=null){
 const next=clone(g);next.nodes.push({id,parent});next.layout.positions[id]={x,y};validate(next);Object.assign(g,next);
}
export function addEdge(g,id,source,target){
 const next=clone(g);next.edges.push({id,source,target});validate(next);Object.assign(g,next);
}
export function save(g){return JSON.stringify(validate(g),null,2);}
export function load(text){return validate(JSON.parse(text));}
