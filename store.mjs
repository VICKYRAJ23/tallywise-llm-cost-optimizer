import {randomUUID} from 'node:crypto';
import pg from 'pg';

export async function openStore(sqlite,url){
 const pool=url?new pg.Pool({connectionString:url,max:3,connectionTimeoutMillis:4500,query_timeout:5000}):null;
 pool?.on('error',()=>console.warn('Idle database connection interrupted'));
 function run(sql,args=[]){
  if(pool)return pool.query(sql,args).then(r=>r.rows);
  return sqlite.prepare(sql.replace(/\$\d+/g,'?')).all(...args);
 }
 await run('CREATE TABLE IF NOT EXISTS tally_usage(bucket TEXT PRIMARY KEY,hits INTEGER NOT NULL,expires BIGINT NOT NULL)');
 await run('CREATE INDEX IF NOT EXISTS tally_expiry ON tally_usage(expires)');
 await run('CREATE TABLE IF NOT EXISTS tally_leads(id TEXT PRIMARY KEY,report TEXT NOT NULL,email TEXT NOT NULL,company TEXT,role TEXT,band TEXT,interest TEXT,created BIGINT NOT NULL,delivery TEXT NOT NULL)');
 let cleanupAt=0;
 return {
  async reserve(scope,limit,period,now=Date.now()){
   if(now>=cleanupAt){
    cleanupAt=now+3600000;
    await run('DELETE FROM tally_usage WHERE expires <= $1',[now]);
    await run('DELETE FROM tally_leads WHERE created < $1',[now-30*86400000]);
   }
   const n=Math.floor(now/period);
   const rows=await run('INSERT INTO tally_usage VALUES ($1,1,$2) ON CONFLICT(bucket) DO UPDATE SET hits=tally_usage.hits+1 WHERE tally_usage.hits < $3 RETURNING hits',[scope+':'+n,(n+1)*period,limit]);
   return rows.length===1;
  },
  async save(b){
   const id=randomUUID();
   await run('INSERT INTO tally_leads VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',[id,b.id,b.email,...['company','role','band','interest'].map(k=>String(b[k]||'').slice(0,120)),Date.now(),'pending']);
   return id;
  },
  mark(id,status){return run('UPDATE tally_leads SET delivery=$1 WHERE id=$2',[status,id])},
  close(){return pool?.end()}
 };
}
