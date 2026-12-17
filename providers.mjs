import {validate,prompt} from './intake.mjs';

export async function extract(request,key,text){
 const r=await request('https://api.openai.com/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-6-luna',max_completion_tokens:1600,response_format:{type:'json_object'},messages:[{role:'system',content:prompt},{role:'user',content:text}]})});
 if(!r.ok)throw Error('Intake unavailable');
 const answer=JSON.parse((await r.json()).choices[0].message.content);
 const rows=validate(answer.rows);
 if(rows.some(row=>!Array.isArray(row.inferred)))throw Error('Missing inference metadata');
 return rows;
}

export async function deliver(request,key,from,email,url){
 const reply=await request('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({from:from,to:[email],subject:'Your Tallywise report',text:'Open your cost comparison at '+url})});
 if(!reply.ok)throw Error();
}
