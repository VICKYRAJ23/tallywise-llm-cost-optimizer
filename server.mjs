import {encode,decode} from './links.mjs';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {validate,prompt} from './intake.mjs';
import {estimate} from './cost.mjs';
import {catalog} from './catalog.mjs';
const env=process.env, db=new DatabaseSync(env.DB_PATH||'meter.db');
db.exec('CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, data TEXT);CREATE TABLE IF NOT EXISTS leads(id TEXT PRIMARY KEY,email TEXT,company TEXT,role TEXT,band TEXT,interest TEXT);CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY,n INTEGER)');
function count(k){return db.prepare('INSERT INTO limits VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n').get(k).n}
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
 if(['/app.mjs','/intake.mjs','/catalog.mjs','/cost.mjs'].includes(path))return send(200,readFileSync(path.slice(1)),'text/javascript');
 if(path==='/')return send(200,page,'text/html; charset=utf-8');
 if(/^\/r\/(?:[a-f0-9-]{36}|v1_[A-Za-z0-9_-]{1,2048})(\/data|\/image.png)?$/.test(path)){
 const id=path.split('/')[2],record=id.startsWith('v1_')?{data:JSON.stringify(decode(id))}:db.prepare('SELECT data FROM reports WHERE id=?').get(id);
 if(!record)return send(404,{error:'Report not found'});
 const data=JSON.parse(record.data);
 if(path.endsWith('/data'))return send(200,data);
 const amount=Math.round(data.reduce((n,r)=>n+estimate(r,catalog).annualSaving,0));
 if(path.endsWith('.png'))return send(200,await card(amount),'image/png');
 const title='Estimated annual savings of $'+amount.toLocaleString('en-US')+' | Tallywise';
 return send(200,page.replace('<!--meta-->',`<meta property="og:title" content="${title}"><meta name="twitter:card" content="summary_large_image"><meta property="og:image" content="${origin}/r/${id}/image.png"><meta property="og:description" content="Compare routing, batch and cache savings for ${data.length} workloads.">`),'text/html; charset=utf-8');
 }
 return send(404,{error:'Not found'});
 }
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return send(400,{error:'Expected JSON'});
 const now=Date.now(),ip=createHash('sha256').update((env.RENDER?req.headers['x-forwarded-for']?.split(',').at(-1).trim():null)||req.socket.remoteAddress||'').digest('hex');
 if(count(ip+':'+Math.floor(now/60000))>12)return send(429,{error:'Try again in a minute.'});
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
 if(typeof b.text!=='string'||b.text.length>1600||!env.OPENAI_API_KEY)return send(400,{error:'Use the manual fields. AI intake is unavailable or the description is too long.'});
 if(count('ai:'+Math.floor(now/86400000))>50)return send(429,{error:'Daily AI limit reached. Use the manual fields.'});
 const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-6-luna',max_completion_tokens:1600,response_format:{type:'json_object'},messages:[{role:'system',content:prompt},{role:'user',content:b.text}]})});
 const answer=JSON.parse((await r.json()).choices[0].message.content);
 return send(200,{rows:validate(answer.rows)});
 }
 if(path==='/lead'){
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)||b.email.length>254||!(env.RENDER?decode(b.id):db.prepare('SELECT id FROM reports WHERE id=?').get(b.id)))throw Error();
 if(count('email:'+ip+Math.floor(now/86400000))>5)return send(429,{error:'Daily email limit reached.'});
 if(!env.RESEND_API_KEY||!env.FROM)return send(503,{error:'Email delivery is not configured. Copy your report link instead.'});
 const url=origin+'/r/'+b.id;
 const reply=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.FROM,to:[b.email],subject:'Your Tallywise report',text:'Open your cost comparison at '+url})});
 if(!reply.ok)throw Error();
 db.prepare('INSERT INTO leads VALUES(?,?,?,?,?,?)').run(randomUUID(),b.email,...['company','role','band','interest'].map(k=>String(b[k]||'').slice(0,120)));
 return send(200,{ok:true});
 }
 send(404,{error:'Unknown request'});
 }catch{send(400,{error:'Could not process that request. Check the fields or use manual entry.'});}
});
async function card(amount){
 const {default:sharp}=await import('sharp');
 return sharp(Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#102d2b"/><g fill="#eefff7" font-family="sans-serif"><text x="80" y="116" font-size="44">Tallywise / Meterline</text><text x="74" y="355" font-size="96" fill="#c6f57e">$${amount.toLocaleString('en-US')}</text><text x="80" y="465" font-size="48">Estimated annual API savings</text></g></svg>`)).png().toBuffer();
}
app.listen(Number(env.PORT||3030),env.HOST||(env.RENDER?'0.0.0.0':'127.0.0.1'));
