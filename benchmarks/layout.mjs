import {autoLayout} from '../smd/layout.mjs';
import {example} from '../smd/examples.mjs';
function graph(n,edges){return {version:1,nodes:Array.from({length:n},(_,i)=>({id:'n'+i})),regions:[],edges:edges.map(([a,b],i)=>({id:'e'+i,source:'n'+a,target:'n'+b}))};}
const chain=n=>Array.from({length:n-1},(_,i)=>[i,i+1]);
const cases={linear:graph(12,chain(12)),cycle:graph(12,[...chain(12),[11,0],[7,2]]),branch:graph(10,[[0,1],[0,2],[0,3],[1,5],[2,4],[3,6],[4,8],[5,7],[6,9],[7,9],[8,9]]),dense:graph(12,Array.from({length:6},(_,i)=>[[i,6+(5-i)],[i,6+((i+2)%6)],[i,6+((i+4)%6)]]).flat()),hierarchical:example,large:graph(60,[...chain(60),...Array.from({length:20},(_,i)=>[i,i+20])])};
for(const [name,g] of Object.entries(cases)){const start=performance.now(),r=autoLayout(g);console.log(JSON.stringify({name,ms:Math.round(performance.now()-start),selected:r.method+'-'+r.direction,candidates:r.candidates}));}
