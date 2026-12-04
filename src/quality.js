// Unified metrics over actual displayed polylines, including bend contacts.
const EPS=1e-7, R=19;
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(a,b)=>dist(a,b)<EPS;
function intersection(a,b,c,d){
 const dx=b.x-a.x,dy=b.y-a.y,ex=d.x-c.x,ey=d.y-c.y,den=dx*ey-dy*ex;
 if(Math.abs(den)<EPS)return null;
 const t=((c.x-a.x)*ey-(c.y-a.y)*ex)/den,u=((c.x-a.x)*dy-(c.y-a.y)*dx)/den;
 if(t < -EPS||t>1+EPS||u < -EPS||u>1+EPS)return null;
 return {x:a.x+t*dx,y:a.y+t*dy,proper:t>EPS&&t<1-EPS&&u>EPS&&u<1-EPS};
}
// At an interior bend, two polylines cross iff their incident rays alternate.
function crossesAt(p,q,h){const angles=path=>{const a=[];for(let i=1;i<path.length;i++){const u=path[i-1],v=path[i];if(pointSegment(h,u,v)>EPS)continue;for(const z of [u,v])if(!near(z,h)){const t=Math.atan2(z.y-h.y,z.x-h.x);if(!a.some(x=>Math.abs(Math.sin((x-t)/2))<EPS))a.push(t);}}return a;};const a=angles(p),b=angles(q);if(a.length!==2||b.length!==2||a.some(x=>b.some(y=>Math.abs(Math.sin((x-y)/2))<EPS)))return false;const order=[...a.map(x=>[x,0]),...b.map(x=>[x,1])].sort((x,y)=>x[0]-y[0]);return order.every((x,i)=>x[1]!==order[(i+1)%4][1]);}
function shared(a,b,c,d){
 if(Math.abs(cross(a,b,c))>EPS||Math.abs(cross(a,b,d))>EPS)return 0;
 const len=dist(a,b);if(len<EPS)return 0;
 const project=p=>((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/len;
 return Math.max(0,Math.min(len,Math.max(project(c),project(d)))-Math.max(0,Math.min(project(c),project(d))));
}
function pointSegment(p,a,b){const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));return dist(p,{x:a.x+t*x,y:a.y+t*y});}
function rectangleHit(a,b,r){let lo=0,hi=1;for(const [k,size] of [['x',r.width],['y',r.height]]){const d=b[k]-a[k],min=r[k]+EPS,max=r[k]+size-EPS;if(Math.abs(d)<EPS){if(a[k]<min||a[k]>max)return false;}else{const t=(min-a[k])/d,u=(max-a[k])/d;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(lo>=hi)return false;}}return hi>lo;}
export function evaluateGeometry(v,routes,graph){
 const parent=new Map([...graph.nodes,...graph.regions].map(n=>[n.id,n.parentId]));
 const inside=(id,region)=>{while(id!=null){if(id===region)return true;id=parent.get(id);}return false;};
 const paths=v.edges.map(e=>({e,p:routes.get(e.id)||[]}));let crossings=0,contacts=0,sharedLength=0,obstructions=0,overlaps=0,length=0,bends=0,regionHits=0,missing=0;
 for(let i=0;i<v.nodes.length;i++)for(let j=0;j<i;j++)if(dist(v.nodes[i],v.nodes[j])<2*R-EPS)overlaps++;
 for(let i=0;i<paths.length;i++){
  const {e,p}=paths[i];if(p.length<2){missing++;continue;}bends+=p.length-2;
  const hitNodes=new Set(),hitRegions=new Set();
  for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k];length+=dist(a,b);
   for(const n of v.nodes)if(n.id!==e.visibleSource&&n.id!==e.visibleTarget&&pointSegment(n,a,b)<R-EPS)hitNodes.add(n.id);
   for(const region of v.regions){const box=region.bounds??region;if(Number.isFinite(box.width)&&!inside(e.source,region.id)&&!inside(e.target,region.id)&&rectangleHit(a,b,box))hitRegions.add(region.id);}
  }
  obstructions+=hitNodes.size;regionHits+=hitRegions.size;
  for(let j=0;j<i;j++){const q=paths[j].p;if(q.length<2)continue;const events=[];
   for(let k=1;k<p.length;k++)for(let l=1;l<q.length;l++){
    sharedLength+=shared(p[k-1],p[k],q[l-1],q[l]);
    const h=intersection(p[k-1],p[k],q[l-1],q[l]);if(!h)continue;
    // A shared attachment point is not a crossing; interior bend contacts are.
    if((near(h,p[0])||near(h,p.at(-1)))&&(near(h,q[0])||near(h,q.at(-1))))continue;
    const old=events.find(x=>near(x,h));if(old)old.proper||=h.proper;else events.push(h);
   }
   for(const h of events)if(h.proper||crossesAt(p,q,h))crossings++;else contacts++;
  }
 }
 return {missing,overlaps,obstructions,crossings,contacts,regionHits,sharedLength,length,bends};
}
export function qualityScore(m){return [m.missing,m.overlaps+m.obstructions+m.regionHits,m.crossings,m.contacts,m.sharedLength,m.length+20*m.bends];}
export function compareQuality(a,b){const x=qualityScore(a),y=qualityScore(b);for(let i=0;i<x.length;i++)if(Math.abs(x[i]-y[i])>EPS)return x[i]-y[i];return 0;}
