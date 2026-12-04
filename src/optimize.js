import {initialLayout,visibleGraph} from './hierarchy.js';
import {compareLayouts,scalableLayout} from './layout.js';
import {routeVisibleEdges,rerouteEdge} from './routing.js';
import {evaluateGeometry,compareQuality} from './quality.js';
import {arrange,routes as alternativeRoutes} from '../smd/layout.mjs';
const transpose=l=>{const out=structuredClone(l);for(const p of Object.values(out.positions))[p.x,p.y]=[p.y,p.x];for(const p of Object.values(out.regions)){[p.x,p.y]=[p.y,p.x];[p.width,p.height]=[p.height,p.width];}return out;};
export function geometryView(doc){const v=visibleGraph(doc);return {...v,parent:new Map([...doc.graph.nodes,...doc.graph.regions].map(n=>[n.id,n.parentId])),regions:v.regions.map(r=>({...r,bounds:doc.layout.regions[r.id]}))};}
export function alternativePlacement(graph,method,direction){
 const g={nodes:graph.nodes.map(n=>({id:n.id,parent:n.parentId})),regions:graph.regions.map(n=>({id:n.id,parent:n.parentId})),edges:graph.edges};
 const l=arrange(g,method,direction);
 return {positions:Object.fromEntries(Object.entries(l.positions)),regions:Object.fromEntries(Object.entries(l.regions).map(([id,b])=>[id,{x:b.x,y:b.y,width:b.w,height:b.h,collapsed:false}])),routes:Object.fromEntries(graph.edges.map(e=>[e.id,{manual:false,waypoints:[]}]))};
}
// Compare native alternative routing only on flat, automatic graphs, where its
// region/waypoint semantics match the primary editor. Trim to primary radius.
function alternateSeed(doc,v){const {graph,layout}=doc;if(graph.regions.length||Object.values(layout.routes).some(r=>r.manual))return routeVisibleEdges(v,layout);const g={version:1,nodes:graph.nodes.map(n=>({id:n.id})),regions:[],edges:graph.edges,layout:{positions:layout.positions,regions:{},routes:{}}};const nodes=new Map(v.nodes.map(n=>[n.id,n]));const trim=(a,b)=>{const d=Math.hypot(b.x-a.x,b.y-a.y)||1;return {x:a.x+19*(b.x-a.x)/d,y:a.y+19*(b.y-a.y)/d};};return new Map(alternativeRoutes(g).map(e=>{const p=e.points.map(q=>({...q}));p[0]=trim(nodes.get(e.source),p[0]);p[p.length-1]=trim(nodes.get(e.target),p.at(-1));return [e.id,p];}));}
export function routeStrategy(doc,order=doc.layout.routingOrder??'id'){
 const v=geometryView(doc);if(order==='dense-spatial'||order==='dense-long')return routeVisibleEdges(v,doc.layout,order==='dense-long'?'long':'id','spatial');
 const refine=order.startsWith('refine-'),seed=refine?order.slice(7):order;const paths=seed==='alt'?alternateSeed(doc,v):routeVisibleEdges(v,doc.layout,seed);
 if(!refine||v.edges.length>30)return paths;
 let metrics=evaluateGeometry(v,paths,doc.graph);
 // Rip up each automatic route and reroute against ALL other paths. Accept
 // only a strict full-graph improvement, and never move manual control points.
 const edges=[...v.edges].sort((a,b)=>a.id.localeCompare(b.id));
 for(let pass=0;pass<2;pass++){let changed=false;for(const e of pass?edges.slice().reverse():edges){if(doc.layout.routes[e.id]?.manual)continue;const prior=[...paths.entries()].filter(([id])=>id!==e.id).map(([,p])=>p);const old=paths.get(e.id),next=rerouteEdge(e,v,prior);paths.set(e.id,next);const m=evaluateGeometry(v,paths,doc.graph);if(compareQuality(m,metrics)<0){metrics=m;changed=true;}else paths.set(e.id,old);}if(!changed)break;}
 return paths;
}
// The previous primary placement is always a candidate. Full routed scoring
// is deliberately bounded; large graphs retain the existing scalable placement.
export function optimizeLayout(graph){
 const n=graph.nodes.length+graph.regions.length,m=graph.edges.length;
 const baseline=initialLayout(graph,n>150||m>500?scalableLayout:undefined);
 if(n>60||m>100){
  // Medium dense graphs retain old placement/routing as a control, scored
  // with the same displayed-polyline metric. Larger graphs bound work.
  if(m>100&&n<=150&&m<=400){
   const legacy=initialLayout(graph,(ids,edges,sizes)=>compareLayouts(ids,edges,sizes,{denseSearch:false}).best.layout);
   const candidates=[];let best;
   for(const [name,layout,order] of [['legacy',legacy,'id'],['dense-spatial',baseline,'dense-spatial'],['dense-long',baseline,'dense-long']]){
    const doc={graph,layout},v=geometryView(doc),routes=routeStrategy(doc,order),metrics=evaluateGeometry(v,routes,graph);const item={name,order,metrics};candidates.push(item);if(!best||compareQuality(metrics,best.metrics)<0)best={...item,layout};
   }
   best.layout.routingOrder=best.order;return {layout:best.layout,selected:best.name,candidates,bounded:true};
  }
  if(m>100)baseline.routingOrder='dense-spatial';return {layout:baseline,selected:'bounded-primary',candidates:[],bounded:true};
 }
 const candidates=[],finalists=[],seen=new Set();let best;
 function offer(name,layout){
  const key=JSON.stringify([layout.positions,layout.regions]);if(seen.has(key))return;seen.add(key);
  const v=geometryView({graph,layout});let winner;
  for(const order of (m<=40?['id','reverse','long']:['id'])){
   const routes=routeVisibleEdges(v,layout,order),metrics=evaluateGeometry(v,routes,graph);
   const item={name,order,metrics,layout,routes};
   if(!winner||compareQuality(metrics,winner.metrics)<0)winner=item;
  }
  candidates.push({name,order:winner.order,metrics:winner.metrics});finalists.push(winner);
  if(!best||compareQuality(winner.metrics,best.metrics)<0)best=winner;
 }
 offer('primary',baseline);offer('primary-vertical',transpose(baseline));
 if(n<=40&&m<=65){
  for(const method of ['barycenter','median'])offer('alternative-'+method,alternativePlacement(graph,method,'horizontal'));
  offer('alternative-vertical',alternativePlacement(graph,'median','vertical'));
  offer('primary-second',initialLayout(graph,(ids,edges,sizes)=>{
   const {best,candidates}=compareLayouts(ids,edges,sizes);
   const other=candidates.filter(c=>c.eligible&&JSON.stringify(c.layout.positions)!==JSON.stringify(best.layout.positions)).sort((a,b)=>a.metrics.crossings-b.metrics.crossings||a.metrics.nodeHits-b.metrics.nodeHits||a.metrics.length-b.metrics.length)[0];
   return other?.layout??best.layout;
  }));
 }
 // Refine the strongest two placements, including the alternative native
 // routing seed when applicable. A native seed must not hide crossings in
 // shared lanes: its final shared length/contacts cannot exceed the incumbent.
 if(m<=30&&m>=8){for(const f of finalists.sort((a,b)=>compareQuality(a.metrics,b.metrics)).slice(0,2)){for(const order of ['refine-'+f.order,...(!graph.regions.length?['refine-alt']:[])]){const routes=routeStrategy({graph,layout:f.layout},order),metrics=evaluateGeometry(geometryView({graph,layout:f.layout}),routes,graph);candidates.push({name:f.name,order,metrics});if(order==='refine-alt'&&(metrics.sharedLength>best.metrics.sharedLength+1e-7||metrics.contacts>best.metrics.contacts))continue;if(compareQuality(metrics,best.metrics)<0)best={...f,order,metrics,routes};}}}
 const layout=best.layout;layout.routingOrder=best.order;
 return {layout,selected:best.name,candidates,bounded:false};
}
export function signature(doc){const {positions,regions,routes,routingOrder}=doc.layout;return JSON.stringify([doc.graph,positions,regions,routes,routingOrder??'id']);}
export function resolvedRoutes(doc){
 const key=signature(doc),v=geometryView(doc),cache=doc.layout.resolved;
 if(cache?.signature===key&&v.edges.length===Object.keys(cache.paths).length&&v.edges.every(e=>Object.hasOwn(cache.paths,e.id)))return new Map(Object.entries(cache.paths));
 const paths=routeStrategy(doc);
 doc.layout.resolved={signature:key,paths:Object.fromEntries(paths)};return paths;
}
