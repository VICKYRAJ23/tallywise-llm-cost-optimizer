import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encode,decode} from './links.mjs';
const row={current:'GPT-6 Luna',task:'Chat',requests:500,input:500,output:100,repeat:.2,delay:.1,floor:1};
test('twelve rows round-trip without a database',()=>{
 const rows=Array.from({length:12},(_,i)=>({...row,requests:i+1}));
 assert.deepEqual(JSON.parse(JSON.stringify(decode(encode(rows)))),rows);
});
test('links discard contact data',()=>assert.equal(encode([row]),encode([{...row,email:'test@example.org',company:'example'}])));
test('invalid report bodies fail closed',()=>assert.throws(()=>decode('v1_invalid')));
