import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {openStore} from './store.mjs';
import {randomUUID} from 'node:crypto';
for(const url of [null,...(process.env.TEST_DATABASE_URL?[process.env.TEST_DATABASE_URL]:[])]){
 test((url?'Postgres':'SQLite')+' atomic reservations, restart, rollover and private lead',async()=>{
  const db=new DatabaseSync(':memory:');
  let store=await openStore(db,url);
  const key=randomUUID(),now=Date.now();
  try{
   const results=await Promise.all(Array.from({length:15},()=>store.reserve(key,5,60000,now)));
   assert.equal(results.filter(Boolean).length,5);
   await store.close();
   store=await openStore(db,url);
   assert.equal(await store.reserve(key,5,60000,now),false);
   assert.equal(await store.reserve(key,5,60000,now+60000),true);
   const id=await store.save({email:'reader@example.invalid',id:'fixture',company:'x'.repeat(200)});
   await store.mark(id,'accepted');
   if(!url){
    const row=db.prepare('SELECT * FROM tally_leads WHERE id=?').get(id);
    assert.equal(row.delivery,'accepted');
    assert.equal(row.company.length,120);
    assert.equal(row.report,'fixture');
   }
  }finally{await store.close();db.close()}
 });
}
