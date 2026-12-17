import {prompt,validate,keys} from './intake.mjs';
import {catalog,tasks} from './catalog.mjs';

export async function onDevice(text,model=globalThis.LanguageModel){
 if(!model||await model.availability()!=='available')throw Error('Local model not installed');
 const signal=AbortSignal.timeout(12000);
 const session=await model.create({signal,initialPrompts:[{role:'system',content:prompt}]});
 try{
  const answer=await session.prompt(text,{signal});
  if(answer.length>18000)throw Error('Unexpected output');
  const rows=validate(JSON.parse(answer).rows);
  if(rows.some(row=>!row.inferred))throw Error('Missing assumptions');
  return rows;
 }finally{session.destroy()}
}

// Offline fallback. Never silently interpret an unrecognised volume or billing period.
export function basic(text){
 const parts=text.split(/[;\n]+/).map(s=>s.trim()).filter(Boolean);
 return validate(parts.map(line=>{
  const s=line.toLowerCase().replace(/(\d),(?=\d{3}\b)/g,'$1');
  const amount=s.match(/\b(\d+(?:\.\d+)?)\s*([km]?)\s*(?:requests?|calls?|chats?|tickets?|queries|messages?)\b/);
  if(!amount||/\b(daily|weekly|hourly|per day|per week|per hour)\b|\/(day|week|hour)/.test(s))throw Error('Use monthly volumes');
  const requests=Number(amount[1])*({'':1,k:1000,m:1000000}[amount[2]]);
  const model=catalog.find(m=>s.includes(m.id.toLowerCase()));
  const task=tasks.find(t=>s.includes(t.toLowerCase()))||(/classif|tagging|extract/.test(s)?'Extraction':/summari/.test(s)?'Summarisation':undefined);
  const input=s.match(/(\d+)\s*(?:input|prompt)\b/),output=s.match(/(\d+)\s*(?:output|completion)\b/);
  const repeat=s.match(/(\d+)%\s*(?:repeat|shared|cached)/),delay=s.match(/(\d+)%\s*(?:batch|delay|can wait)/);
  const explicit={current:model?.id,task,requests,input:input&&+input[1],output:output&&+output[1],repeat:repeat&&repeat[1]/100,delay:delay&&delay[1]/100,floor:s.includes('frontier')?3:s.includes('balanced')?2:undefined};
  const defaults={current:catalog[0].id,task:'Chat',input:1000,output:200,repeat:0,delay:0,floor:2};
  const inferred=keys.filter(k=>explicit[k]==null);
  for(const k of inferred)explicit[k]=defaults[k];
  return {...explicit,inferred};
 }));
}
