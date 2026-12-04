import {validate,clone,visible,R} from './model.mjs';
const GAP=68,PAD=38;
const center=b=>({x:b.x+b.w/2,y:b.y+b.h/2});
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const equal=(a,b)=>a.x===b.x&&a.y===b.y;
const segmentHits=(a,b,r)=>{ // Liang-Barsky against inflated rectangle
 let lo=0,hi=1;const dx=b.x-a.x,dy=b.y-a.y;
 for(const [p,q] of [[-dx,a.x-r.x],[dx,r.x+r.w-a.x],[-dy,a.y-r.y],[dy,r.y+r.h-a.y]]){
  if(p===0){if(q<0)return false;}else{const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;}
 }return true;
};
const simplify=p=>p.filter((v,i)=>!i||!equal(v,p[i-1])).filter((v,i,a)=>!i||i===a.length-1||!((a[i-1].x===v.x&&v.x===a[i+1].x)||(a[i-1].y===v.y&&v.y===a[i+1].y)));
function routeBetween(a,b,obstacles,previous=[]){
 const ok=p=>p.slice(1).every((v,i)=>!obstacles.some(r=>segmentHits(p[i],v,r)));
 const xs=[a.x,b.x],ys=[a.y,b.y];
 // Extra distinct lanes allow parallel and feedback transitions to separate.
 const minX=Math.min(a.x,b.x,...obstacles.map(r=>r.x)),maxX=Math.max(a.x,b.x,...obstacles.map(r=>r.x+r.w));
 const minY=Math.min(a.y,b.y,...obstacles.map(r=>r.y)),maxY=Math.max(a.y,b.y,...obstacles.map(r=>r.y+r.h));
 for(let k=1;k<=6;k++){xs.push(minX-12*k,maxX+12*k);ys.push(minY-12*k,maxY+12*k);}
 for(const r of obstacles){xs.push(r.x-10,r.x+r.w+10);ys.push(r.y-10,r.y+r.h+10);}
 const rawPaths=[[a,{x:b.x,y:a.y},b],[a,{x:a.x,y:b.y},b],...xs.map(x=>[a,{x,y:a.y},{x,y:b.y},b]),...ys.map(y=>[a,{x:a.x,y},{x:b.x,y},b])].map(simplify);
 const paths=[...new Map(rawPaths.map(p=>[JSON.stringify(p),p])).values()];
 const length=p=>p.slice(1).reduce((s,v,i)=>s+dist(p[i],v),0)+12*p.length;
 const good=paths.filter(ok).sort((a,b)=>length(a)-length(b));
 if(good.length){
  const penalty=p=>{let n=0;for(let i=1;i<p.length;i++)for(const r of previous)for(let j=1;j<r.points.length;j++)n+=1000*Number(cross(p[i-1],p[i],r.points[j-1],r.points[j]))+3*overlap(p[i-1],p[i],r.points[j-1],r.points[j]);return n;};
  return good.slice(0,24).map(p=>({p,s:length(p)+penalty(p)})).sort((a,b)=>a.s-b.s)[0].p;
 }
 // Bounded rectilinear grid search around obstacles, not just two bends.
 const X=[...new Set(xs)].sort((a,b)=>a-b),Y=[...new Set(ys)].sort((a,b)=>a-b);
 if(X.length*Y.length<=20000){
  const key=(i,j)=>i*Y.length+j, pos=k=>({x:X[Math.floor(k/Y.length)],y:Y[k%Y.length]});
  const start=key(X.indexOf(a.x),Y.indexOf(a.y)),end=key(X.indexOf(b.x),Y.indexOf(b.y));
  const q=[start],prev=new Map([[start,-1]]);
  for(let k=0;k<q.length;k++){const u=q[k];if(u===end){const p=[];for(let z=u;z!==-1;z=prev.get(z))p.push(pos(z));return simplify(p.reverse());}
   const i=Math.floor(u/Y.length),j=u%Y.length;
   for(const [ii,jj] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]])if(ii>=0&&ii<X.length&&jj>=0&&jj<Y.length){const v=key(ii,jj);if(!prev.has(v)&&ok([pos(u),pos(v)])){prev.set(v,u);q.push(v);}}
  }
 }
 return paths.sort((a,b)=>length(a)-length(b))[0]; // evaluator explicitly reports unresolved obstructions
}
export function routes(g){
 const v=visible(g), map=new Map([...v.nodes.map(n=>[n.id,{...n,circle:true}]),...v.regions.map(r=>[r.id,{...r,x:r.x+r.w/2,y:r.y+r.h/2,circle:false}])]);
 const result=[];
 for(const e of v.edges){
 const a=map.get(e.a),b=map.get(e.b),p={x:a.x,y:a.y},q={x:b.x,y:b.y};
 const obs=v.nodes.filter(n=>n.id!==e.a&&n.id!==e.b).map(n=>({x:n.x-R-5,y:n.y-R-5,w:2*R+10,h:2*R+10}));
 let pts;
 if(e.a===e.source&&e.b===e.target&&g.layout.routes[e.id]?.length)pts=[p,...g.layout.routes[e.id],q];
 else if(e.a===e.b)pts=[p,{x:p.x+R+24,y:p.y},{x:p.x+R+24,y:p.y-R-24},{x:p.x,y:p.y-R-24},p];
 else pts=routeBetween(p,q,obs,result);
 const trim=(u,w,n)=>{const dx=w.x-u.x,dy=w.y-u.y,d=Math.hypot(dx,dy)||1;
  const t=n.circle?R/d:Math.min(n.w/2/(Math.abs(dx)||1e-9),n.h/2/(Math.abs(dy)||1e-9));
  return {x:u.x+dx*Math.min(t,1),y:u.y+dy*Math.min(t,1)};};
 pts=simplify(pts);if(pts.length<2)pts=[p,q];
 const first=trim(pts[0],pts[1],a),last=trim(pts.at(-1),pts.at(-2),b);
 result.push({...e,points:[first,...pts.slice(1,-1),last]});
 }
 return result;
}
const overlap=(a,b,c,d)=>{
 if(a.x===b.x&&c.x===d.x&&a.x===c.x)return Math.max(0,Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y))-Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y)));
 if(a.y===b.y&&c.y===d.y&&a.y===c.y)return Math.max(0,Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))-Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x)));
 return 0;
};
const cross=(a,b,c,d)=>{
 const o=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;
};
export function evaluate(g){
 const v=visible(g),rr=routes(g);let crossings=0,overlaps=0,obstructions=0,length=0,bends=0,sharedLength=0;
 for(let i=0;i<v.nodes.length;i++)for(let j=i+1;j<v.nodes.length;j++){const a=v.nodes[i],b=v.nodes[j];if(Math.hypot(a.x-b.x,a.y-b.y)<2*R)overlaps++;}
 for(let i=0;i<rr.length;i++){const a=rr[i];bends+=Math.max(0,a.points.length-2);
  for(let k=1;k<a.points.length;k++){const p=a.points[k-1],q=a.points[k];length+=Math.hypot(p.x-q.x,p.y-q.y);
   for(const n of v.nodes)if(n.id!==a.a&&n.id!==a.b&&segmentHits(p,q,{x:n.x-R,y:n.y-R,w:2*R,h:2*R}))obstructions++;
   for(let j=i+1;j<rr.length;j++){const b=rr[j];for(let h=1;h<b.points.length;h++){if(cross(p,q,b.points[h-1],b.points[h]))crossings++;sharedLength+=overlap(p,q,b.points[h-1],b.points[h]);}}
  }
 }
 return {crossings,overlaps,obstructions,length:Math.round(length),bends,sharedLength:Math.round(sharedLength)};
}
export function arrange(g,method,direction){
 const l={positions:Object.create(null),regions:Object.create(null),routes:Object.create(null)};
 const all=[...g.nodes,...g.regions],map=new Map(all.map(x=>[x.id,x])),rs=new Set(g.regions.map(x=>x.id));
 function childOf(id,parent){let x=map.get(id);while(x&&(x.parent??null)!==parent)x=map.get(x.parent);return x?.id;}
 function group(parent){
  const kids=all.filter(x=>(x.parent??null)===parent).sort((a,b)=>a.id.localeCompare(b.id));
  if(!kids.length)return {w:2*R+PAD,h:2*R+PAD,entries:[]};
  const boxes=new Map(kids.map(k=>[k.id,rs.has(k.id)?group(k.id):{w:2*R,h:2*R,entries:[]}]));
  const ids=kids.map(k=>k.id),edges=g.edges.map(e=>[childOf(e.source,parent),childOf(e.target,parent)]).filter(([a,b])=>a&&b&&a!==b);
  // DFS order breaks feedback edges for ranking only; original directions remain unchanged.
  const seen=new Set(),finish=[];
  function dfs(a){if(seen.has(a))return;seen.add(a);for(const [u,v] of edges)if(u===a)dfs(v);finish.push(a);}
  for(const id of ids)dfs(id);
  const order=finish.reverse(),index=new Map(order.map((x,i)=>[x,i])),rank=new Map(ids.map(x=>[x,0]));
  for(const a of order)for(const [u,v] of edges){const [s,t]=index.get(u)<index.get(v)?[u,v]:[v,u];if(s===a)rank.set(t,Math.max(rank.get(t),rank.get(s)+1));}
  const layers=[];for(const x of ids)(layers[rank.get(x)]??=[]).push(x);
  if(method==='reverse'||method==='multi-start')for(const layer of layers)layer.reverse();
  if(method!=='baseline'&&method!=='reverse')for(let pass=0;pass<8;pass++){
   const forward=pass%2===0,seq=forward?layers:layers.slice().reverse();
   const loc=new Map(layers.flatMap(a=>a.map((x,i)=>[x,i])));
   for(const layer of seq){const score=x=>{const near=edges.flatMap(([a,b])=>a===x?[b]:b===x?[a]:[]).filter(y=>forward?rank.get(y)<rank.get(x):rank.get(y)>rank.get(x)).map(y=>loc.get(y)).sort((a,b)=>a-b);if(!near.length)return loc.get(x);return (method==='median'||method==='multi-start')?(near[Math.floor((near.length-1)/2)]+near[Math.floor(near.length/2)])/2:near.reduce((s,v)=>s+v,0)/near.length;};
    const scores=new Map(layer.map(x=>[x,score(x)]));layer.sort((a,b)=>scores.get(a)-scores.get(b)||loc.get(a)-loc.get(b));layer.forEach((x,i)=>loc.set(x,i));
   }
  }
  let x=PAD,maxY=PAD,entries=[];
  for(const layer of layers){let y=PAD,w=Math.max(...layer.map(id=>boxes.get(id).w));
   for(const id of layer){const b=boxes.get(id);entries.push({id,x:x+(w-b.w)/2,y,w:b.w,h:b.h,children:b.entries});y+=b.h+GAP;}
   maxY=Math.max(maxY,y-GAP+PAD);x+=w+GAP;
  }
  return {w:x-GAP+PAD,h:maxY,entries};
 }
 const root=group(null);
 function emit(entries,ox=0,oy=0){for(const e of entries){const x=ox+e.x,y=oy+e.y;
  if(rs.has(e.id)){l.regions[e.id]={x,y,w:e.w,h:e.h,collapsed:false};emit(e.children,x,y);}
  else l.positions[e.id]={x:x+R,y:y+R};}}
 emit(root.entries);
 if(direction==='vertical'){for(const p of Object.values(l.positions))[p.x,p.y]=[p.y,p.x];for(const b of Object.values(l.regions)){[b.x,b.y]=[b.y,b.x];[b.w,b.h]=[b.h,b.w];}}
 return l;
}
export function autoLayout(input){
 validate(input);const g=clone(input);let best=null;const candidates=[];
 for(const method of ['baseline','barycenter','median','reverse','multi-start'])for(const direction of ['horizontal','vertical']){
  g.layout=arrange(g,method,direction);const metrics=evaluate(g);
  const score=[metrics.overlaps+metrics.obstructions,metrics.crossings,metrics.length+20*metrics.bends+3*metrics.sharedLength];
  candidates.push({method,direction,...metrics});
  if(!best||score.some((v,i)=>v<best.score[i]&&score.slice(0,i).every((x,j)=>x===best.score[j])))best={score,layout:clone(g.layout),method,direction};
 }
 return {layout:best.layout,method:best.method,direction:best.direction,candidates};
}
