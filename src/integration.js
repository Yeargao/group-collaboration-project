// Stable, plain-JSON boundary for upstream graph producers and UML renderers.
import {importDocument,validateDocument} from './storage.js';
import {optimizeLayout,geometryView,resolvedRoutes} from './optimize.js';
import {RADIUS} from './hierarchy.js';
export function createDocument(graph){return importDocument(JSON.stringify({version:1,graph}),g=>optimizeLayout(g).layout);}
export function exportGeometry(input){
 const doc=structuredClone(validateDocument(input)),v=geometryView(doc),paths=resolvedRoutes(doc);
 return {version:1,coordinateSystem:'global-svg',graph:doc.graph,visible:{
  nodes:v.nodes.map(n=>({id:n.id,x:n.x,y:n.y,width:RADIUS*2,height:RADIUS*2,collapsedRegion:Boolean(n.region)})),
  regions:v.regions.map(r=>({id:r.id,parentId:r.parentId,...r.bounds})),
  edges:v.edges.map(e=>({id:e.id,source:e.source,target:e.target,visibleSource:e.visibleSource,visibleTarget:e.visibleTarget,points:paths.get(e.id)}))
 }};
}
