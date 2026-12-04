import {performance} from 'node:perf_hooks';
import {randomCase} from '../fixtures/layout-cases.js';
import {baselineLayout,compareLayouts,scalableLayout,layoutMetrics} from '../src/layout.js';
import {initialLayout} from '../src/hierarchy.js';
import {optimizeLayout,geometryView,routeStrategy} from '../src/optimize.js';
import {evaluateGeometry,compareQuality} from '../src/quality.js';
// Dense placement tests use variable-size nodes; routed tests use the actual circle geometry.
for(const [seed,n,p] of [[91,40,.22],[123,100,.03],[123,200,.015],[123,500,.006]]){
 const {ids,edges,sizes}=randomCase(seed,n,p),start=performance.now(),old=n<=60?compareLayouts(ids,edges,sizes,{denseSearch:false}).best.layout:baselineLayout(ids,edges,sizes),oldMs=performance.now()-start;
 const t=performance.now(),next=n<=60?compareLayouts(ids,edges,sizes).best.layout:scalableLayout(ids,edges,sizes),nextMs=performance.now()-t;
 console.log(JSON.stringify({type:'dense-placement-proxy',n,m:edges.length,before:layoutMetrics(ids,edges,sizes,old),after:layoutMetrics(ids,edges,sizes,next),oldMs:Math.round(oldMs),nextMs:Math.round(nextMs)}));
}
const {ids,edges}=randomCase(31,24,.20),graph={nodes:ids.map(id=>({id,parentId:null})),regions:[],edges};
const old=initialLayout(graph,(ids,edges,sizes)=>compareLayouts(ids,edges,sizes,{denseSearch:false}).best.layout),d={graph,layout:old},before=evaluateGeometry(geometryView(d),routeStrategy(d),graph);
const t=performance.now(),result=optimizeLayout(graph),doc={graph,layout:result.layout},after=evaluateGeometry(geometryView(doc),routeStrategy(doc),graph);
console.log(JSON.stringify({type:'dense-routed',n:ids.length,m:edges.length,before,after,selected:result.selected,ms:Math.round(performance.now()-t)}));
if(compareQuality(after,before)>0)throw Error('Routed quality regression');
