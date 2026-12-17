import {test} from 'node:test';
import assert from 'node:assert/strict';
import {basic,onDevice} from './local.mjs';
test('two monthly workloads and highlighted assumptions',()=>{
 const [a,b]=basic('GPT-6 Luna 40k chats, 2,000 input and 50 output, 25% shared, 30% batch; 1.2m tickets for tagging');
 assert.equal(a.current,'GPT-6 Luna');assert.equal(a.input,2000);assert.equal(a.output,50);
 assert.equal(a.repeat,.25);assert.equal(a.delay,.3);assert.equal(a.requests,40000);
 assert.equal(b.requests,1200000);assert.equal(b.task,'Extraction');assert.ok(b.inferred.includes('current'));
});
test('unrecognised units require manual entry',()=>{
 for(const s of ['weekly 10 calls','12 requests per day','hello'])assert.throws(()=>basic(s));
});
test('on-device invalid JSON releases model resources',async()=>{
 let freed=false;
 const model={availability:async()=>'available',create:async()=>({prompt:async()=>'{',destroy(){freed=true}})};
 await assert.rejects(onDevice('200 tickets',model));assert.ok(freed);
});
test('on-device review preserves inference flags',async()=>{
 const rows=basic('200 tickets');
 const model={availability:async()=>'available',create:async()=>({prompt:async()=>JSON.stringify({rows}),destroy(){}})};
 assert.deepEqual(await onDevice('200 tickets',model),rows);
});
