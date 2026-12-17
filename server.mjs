import {openStore} from './store.mjs';
import {encode,decode} from './links.mjs';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {extract,deliver} from './providers.mjs';
import {validate} from './intake.mjs';
import {estimate} from './cost.mjs';
import {catalog} from './catalog.mjs';
const env=process.env, db=new DatabaseSync(env.DB_PATH||'meter.db');
db.exec('CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, data TEXT)');
const store=await openStore(db,env.DATABASE_URL);
const durable=Boolean(env.DATABASE_URL||!env.RENDER);
const canSend=Boolean(durable&&env.RESEND_API_KEY&&env.FROM);
const canExtract=Boolean(durable&&env.OPENAI_API_KEY);
const origin=env.PUBLIC_URL||env.RENDER_EXTERNAL_URL||'http://localhost:3030';
const page=readFileSync('index.html','utf8');
const app=createServer(async(req,res)=>{
 const path=(req.url||'/').split('?')[0];
 function send(status,data,type='application/json'){
 res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store'});
 res.end(type==='application/json'?JSON.stringify(data):data);
 }
 try{
 if(req.method==='GET'){
 if(path==='/capabilities')return send(200,{email:canSend,ai:canExtract,storage:durable});
 if(['/local.mjs','/app.mjs','/intake.mjs','/catalog.mjs','/cost.mjs'].includes(path))return send(200,readFileSync(path.slice(1)),'text/javascript');
 if(path==='/')return send(200,page,'text/html; charset=utf-8');
 if(/^\/r\/(?:[a-f0-9-]{36}|v1_[A-Za-z0-9_-]{1,2048})(\/data|\/image.png)?$/.test(path)){
 const id=path.split('/')[2],record=id.startsWith('v1_')?{data:JSON.stringify(decode(id))}:db.prepare('SELECT data FROM reports WHERE id=?').get(id);
 if(!record)return send(404,{error:'Report not found'});
 const data=JSON.parse(record.data);
 if(path.endsWith('/data'))return send(200,data);
 const amount=Math.round(data.reduce((n,r)=>n+estimate(r,catalog).annualSaving,0));
 if(path.endsWith('.png'))return send(200,await card(amount),'image/png');
 const title=(amount<0?'Estimated extra annual cost of $':'Estimated annual savings of $')+Math.abs(amount).toLocaleString('en-US')+' | Tallywise';
 return send(200,page.replace('<!--meta-->',`<meta property="og:title" content="${title}"><meta name="twitter:card" content="summary_large_image"><meta property="og:image" content="${origin}/r/${id}/image.png"><meta property="og:description" content="Compare routing, batch and cache savings for ${data.length} workloads.">`),'text/html; charset=utf-8');
 }
 return send(404,{error:'Not found'});
 }
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return send(400,{error:'Expected JSON'});
 const now=Date.now(),ip=createHash('sha256').update((env.RENDER?req.headers['x-forwarded-for']?.split(',').at(-1).trim():null)||req.socket.remoteAddress||'').digest('hex');
 if(!await store.reserve(ip,12,60000,now))return send(429,{error:'Try again in a minute.'});
 let raw='';for await(const part of req){raw+=part;if(raw.length>18000)return send(413,{error:'Input too long'});}
 const b=JSON.parse(raw);
 if(path==='/report'){
 const rows=validate(b.rows);
 if(env.RENDER)return send(200,{id:encode(rows)});
 const id=randomUUID();
 db.prepare('INSERT INTO reports VALUES(?,?)').run(id,JSON.stringify(rows));
 return send(200,{id});
 }
 if(path==='/intake'){
 if(typeof b.text!=='string'||b.text.length>1600||!canExtract)return send(400,{error:'Use the manual fields. AI intake is unavailable or the description is too long.'});
 if(!await store.reserve('ai',50,86400000,now))return send(429,{error:'Daily AI limit reached. Use the manual fields.'});
 return send(200,{rows:await extract(fetch,env.OPENAI_API_KEY,b.text)});

 }
 if(path==='/lead'){
 if(typeof b.email!=='string'||typeof b.id!=='string'||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)||b.email.length>254||!(env.RENDER?decode(b.id):db.prepare('SELECT id FROM reports WHERE id=?').get(b.id)))throw Error();
 if(!await store.reserve('email:'+ip,5,86400000,now))return send(429,{error:'Daily email limit reached.'});
 if(!durable)return send(503,{error:'Contact storage unavailable. Copy your link instead.'});
 if(!canSend&&!['call','alert'].includes(b.interest))return send(503,{error:'Email delivery unavailable. Copy your report link instead.'});
 const lead=await store.save(b);
 if(!canSend){
  await store.mark(lead,'interest-only');
  return send(200,{saved:true,sent:false});
 }
 try{await deliver(fetch,env.RESEND_API_KEY,env.FROM,b.email,origin+'/r/'+b.id)}
 catch{
  await store.mark(lead,'failed');
  return send(502,{error:'Delivery failed. Your details were saved. Copy your link above.'});
 }
 await store.mark(lead,'accepted');
 return send(200,{ok:true});
 }
 send(404,{error:'Unknown request'});
 }catch{send(400,{error:'Could not process that request. Check the fields or use manual entry.'});}
});
async function card(amount){
 const {default:sharp}=await import('sharp');
 return sharp(Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#102d2b"/><g fill="#eefff7" font-family="sans-serif"><text x="80" y="116" font-size="44">Tallywise / Meterline</text><text x="74" y="355" font-size="96" fill="#c6f57e">$${Math.abs(amount).toLocaleString('en-US')}</text><text x="80" y="465" font-size="48">${amount<0?'Extra annual cost for quality floor':'Estimated annual API savings'}</text></g></svg>`)).png().toBuffer();
}
app.listen(Number(env.PORT||3030),env.HOST||(env.RENDER?'0.0.0.0':'127.0.0.1'));
