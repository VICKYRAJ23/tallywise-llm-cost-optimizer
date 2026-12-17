// Prices in USD per million tokens. Fractions are 0..1.
// Batch and cache apply to disjoint traffic. Routing is an alternative to replacement.
export function estimate(line, catalog) {
 const {requests,input,output,repeat,delay,task,floor,current}=line;
 for(const n of [requests,input,output])if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid volume');
 for(const f of [repeat,delay])if(!Number.isFinite(f)||f<0||f>1)throw Error('Invalid fraction');
 const original=catalog.find(m=>m.id===current);
 if(!original||![1,2,3].includes(floor)||!original.tiers[task])throw Error('Unknown model, task or quality');
 const quote=m=>{
   const base=requests*(input*m.input+output*m.output)/1e6;
   const batch=m.batch==null?0:delay;
   const batchSaving=base*batch*(1-(m.batch??1));
   const cacheSaving=m.cached==null||input*repeat<(m.minimum??0)?0:
    requests*(1-batch)*input*repeat*Math.max(0,m.input-(m.write==null?m.cached:.9*m.cached+.1*m.write))/1e6;
   return {id:m.id,base,batchSaving,cacheSaving,cost:base-batchSaving-cacheSaving};
 };
 const baseline=quote(original);
 const options=catalog.filter(m=>m.tiers[task]>=floor).map(quote).sort((a,b)=>a.cost-b.cost);
 const eligible=original.tiers[task]>=floor;
 if(!options.length)throw Error('No qualifying model');
 const best=!eligible||options[0].cost<baseline.cost?options[0]:baseline;
 const easy=catalog.filter(m=>m.tiers[task]>=1).map(quote).sort((a,b)=>a.cost-b.cost)[0];
 const routed=baseline.cost*.7+easy.cost*.3;
 const route=eligible&&floor<3&&routed<best.cost;
 const chosen=route?baseline:best;
 const cost=route?routed:best.cost;
 return {monthly:baseline.base,cost,annualSaving:12*(baseline.base-cost),capacityScenario:cost*.8,
 options:options.slice(0,3),recommendation:route?'Route 30% of verified easy requests to '+easy.id:best.id,
 savings:{switch:baseline.base-chosen.base,batch:chosen.batchSaving,cache:chosen.cacheSaving,routing:chosen.cost-cost}};
}
