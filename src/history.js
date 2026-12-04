// Bounded, document-only history; viewport and UI selection are transient.
export function createHistory(limit=30){
 const past=[],future=[];
 const copy=d=>structuredClone(d);
 const key=d=>{const {resolved,...layout}=d.layout;return JSON.stringify([d.graph,layout]);};
 return {
  record(before,after){if(key(before)===key(after))return false;past.push(copy(before));if(past.length>limit)past.shift();future.length=0;return true;},
  undo(current){if(!past.length)return null;future.push(copy(current));return past.pop();},
  redo(current){if(!future.length)return null;past.push(copy(current));return future.pop();},
  get canUndo(){return past.length>0;},get canRedo(){return future.length>0;}
 };
}
