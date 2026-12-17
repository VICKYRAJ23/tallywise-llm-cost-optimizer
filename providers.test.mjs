import test from 'node:test';
import assert from 'node:assert/strict';
import {extract,deliver} from './providers.mjs';
// Only injected stubs are used. No sockets, provider credentials or actual messages.
const row={current:'GPT-6 Luna',task:'Chat',requests:10000,input:500,output:80,floor:2,repeat:.25,delay:0};
const mock=fields=>async()=>Response.json({choices:[{message:{content:JSON.stringify({rows:[fields]})}}]});
test('intake requires explicit inference metadata',async()=>{
 await assert.rejects(extract(mock(row),'stub','10k chats'),/metadata/);
});
test('intake keeps inference flags and removes unrelated fields',async()=>{
 const result=await extract(mock({...row,inferred:['input'],address:'omit'}),'stub','10k chats');
 assert.deepEqual(result,[{...row,inferred:['input']}]);
});
test('provider outage rejects the model response',async()=>{
 await assert.rejects(extract(async()=>new Response(null,{status:503}),'stub','10k chats'),/unavailable/);
});
test('transactional payload contains only the report URL and recipient',async()=>{
 const link='https://example.invalid/r/123';
 const stub=async(_,options)=>{
  const data=JSON.parse(options.body);
  assert.deepEqual(data.to,['reader@example.invalid']);
  assert.equal(data.text,'Open your cost comparison at '+link);
  return {ok:true};
 };
 await deliver(stub,'stub','sender@example.invalid','reader@example.invalid',link);
});
test('delivery rejection must not be reported as success',async()=>{
 await assert.rejects(deliver(async()=>({ok:false}),'stub','a','b','c'));
});
