// Authored representative UML/SysML behavior scenarios (not externally sourced models).
const state=(id,parentId=null)=>({id,parentId});
const make=(name,nodes,regions,pairs)=>({name,graph:{nodes,regions,edges:pairs.map(([source,target],i)=>({id:'e'+i,source,target}))}});
export const scenarios=[
 make('order-fulfilment',[state('Idle'),state('Validate','Order'),state('Pay','Order'),state('Pack','Order'),state('Cancel','Order'),state('Ship'),state('Done')],[state('Order')],[['Idle','Validate'],['Validate','Pay'],['Validate','Cancel'],['Pay','Pack'],['Pay','Cancel'],['Pack','Ship'],['Ship','Done'],['Cancel','Idle']]),
 make('device-controller',[state('Off'),state('Boot','Active'),state('Monitor','Active'),state('Acquire','Sensor'),state('Filter','Sensor'),state('Transmit','Link'),state('Retry','Link'),state('Fault'),state('Shutdown')],[state('Active'),state('Sensor','Active'),state('Link','Active')],[['Off','Boot'],['Boot','Monitor'],['Monitor','Acquire'],['Acquire','Filter'],['Filter','Transmit'],['Transmit','Monitor'],['Transmit','Retry'],['Retry','Transmit'],['Retry','Fault'],['Monitor','Shutdown'],['Fault','Shutdown'],['Shutdown','Off']]),
 make('transport-supervisor',[state('Idle'),state('Ready','Drive'),state('Move','Drive'),state('Brake','Drive'),state('Alert','Safety'),state('Recover','Safety'),state('Stop')],[state('Drive'),state('Safety')],[['Idle','Ready'],['Ready','Move'],['Move','Brake'],['Brake','Ready'],['Move','Alert'],['Alert','Brake'],['Alert','Recover'],['Recover','Ready'],['Brake','Stop'],['Stop','Idle']])
];
