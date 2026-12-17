import assert from 'node:assert/strict';
const u='http://127.0.0.1:3030',post=(p,b)=>fetch(u+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
const r=await post('/report',{rows:[{current:'GPT-6 Luna',task:'RAG',floor:2,requests:10,input:550,output:80,repeat:0,delay:0,email:'private@example.org'}]});const {id}=await r.json();assert(id);const url=u+'/r/'+id;
for(const end of ['','/data','/image.png']){const result=await fetch(url+end);const bytes=await result.arrayBuffer();console.log(end,result.status,bytes.byteLength);assert.equal(result.status,200);assert(!Buffer.from(bytes).includes('private@example.org'))}
assert.equal((await post('/intake',{text:'test'})).status,400);
