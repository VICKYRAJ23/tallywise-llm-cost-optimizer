import {basic,onDevice} from './local.mjs';
import {estimate} from './cost.mjs';
import {catalog,tasks,sources} from './catalog.mjs';
import {validate} from './intake.mjs';
const $=id=>document.getElementById(id);
const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const sample={current:catalog[0].id,task:'Chat',requests:40000,input:2000,output:400,repeat:.5,delay:.2,floor:2};
let rows=[sample],id='',publicPage=location.pathname.startsWith('/r/');
try{if(publicPage){id=location.pathname.split('/')[2];rows=validate(await (await fetch('/r/'+id+'/data')).json())}else if(localStorage.workloads)rows=validate(JSON.parse(localStorage.workloads))}catch{if(publicPage){document.body.textContent='Report unavailable. Check the link or open the homepage to start again.';throw Error('Report unavailable')}}
const names={current:'Current model',task:'Task',floor:'Quality floor',requests:'Requests / month',input:'Input tokens / call',output:'Output tokens / call',repeat:'Shared prefix (%)',delay:'Can wait 24h (%)'};
const choices={current:catalog.map(m=>[m.id,m.provider+' / '+m.id]),task:tasks.map(t=>[t,t]),floor:[[3,'Frontier only'],[2,'Balanced'],[1,'Lowest cost']]};
const pct=k=>['repeat','delay'].includes(k);
function draw(){
 $('lines').innerHTML=rows.map((r,i)=>`<section><div class="row"><h2>Workload ${i+1}</h2>${rows.length>1?`<button class="quiet" data-del="${i}">Remove</button>`:''}</div><div class="grid">${Object.entries(names).map(([k,n])=>`<label class="${k==='current'||k==='requests'?'wide':''}">${n}${r.inferred?.includes(k)?' <mark>inferred</mark>':''}${choices[k]?`<select name="${k}">${choices[k].map(([v,t])=>`<option value="${v}" ${v===r[k]?'selected':''}>${t}</option>`).join('')}</select>`:`<input type="number" min="0" step="${pct(k)?'any':'1'}" max="${pct(k)?100:k==='requests'?1e10:100000}" name="${k}" required value="${pct(k)?Number((r[k]*100).toFixed(6)):r[k]}">`}</label>`).join('')}</div></section>`).join('');
 $('add').disabled=rows.length>=12;
}
function read(){return validate([...$('lines').children].map(el=>Object.fromEntries([...el.querySelectorAll('input,select')].map(f=>{if(!f.reportValidity())throw Error('Check the highlighted field.');return [f.name,['task','current'].includes(f.name)?f.value:Number(f.value)/(pct(f.name)?100:1)]}))))}
function dirty(){
 id='';$('summary').textContent='Review the fields and calculate to update your estimate.';$('breakdown').replaceChildren();$('sharing').hidden=true;$('link').replaceChildren();$('message').textContent='';
 if(!publicPage)try{localStorage.workloads=JSON.stringify(read())}catch{}
}
let capabilities={};
function updateForm(){
 const show=capabilities.email||(capabilities.storage&&$('interest').querySelector('input'));
 $('send').hidden=!show;
 $('delivery').textContent=capabilities.email?'Email my report link':'Save follow-up request';
 $('contactNote').textContent=capabilities.email?'Sending stores your contact details for delivery and any follow-up requested.':'Email delivery is off. Select a follow-up option to save your contact details. Copy the public link above.';
 const box=$('interest').querySelector('input');
 if(box)box.required=!capabilities.email;
 $('availability').textContent=show?'':'Use the public link or Print / PDF to keep a copy. Email is unavailable.';
}
function calculate(){
 try{rows=read();$('error').textContent=''}catch(e){$('error').textContent=e.message;return}
 const results=rows.map(r=>estimate(r,catalog)),sum=f=>results.reduce((s,r)=>s+f(r),0);
 const total=sum(r=>r.monthly),cost=sum(r=>r.cost),save=total-cost;
 $('summary').innerHTML=`<small>${save<0?"ANNUAL COST TO MEET QUALITY FLOOR":"ESTIMATED ANNUAL SAVINGS"}</small><strong>${money(12*Math.abs(save))}</strong><div class="row"><div>Current / mo<br><b>${money(total)}</b></div><div>Optimised / mo<br><b>${money(cost)}</b></div></div><hr><h3>${money(Math.abs(save))} ${save<0?"extra":"saved"} per month</h3>${Object.entries({switch:'Model change',batch:'Batch',cache:'Prompt caching',routing:'Routing'}).map(([k,n])=>{const v=sum(r=>r.savings[k]);return `<div class="row"><span>${n}</span>${money(v)}</div><div class="bar"><i style="width:${Math.min(100,100*Math.max(0,v)/(save||1))}%"></i></div>`}).join('')}<small>Separate scenario: a hypothetical 20% Meterline discount on optimised spend would bring it to ${money(cost*.8)}/month.</small>`;
 $('breakdown').innerHTML=results.map((r,i)=>`<article><h3>${rows[i].task} · ${i+1}</h3>${rows[i].current} · ${money(r.monthly)}<p><b>${r.recommendation}</b><br>${money(r.cost)}/month after eligible discounts.</p>${r.recommendation.startsWith('Route')?'Keep harder cases on the current model.':r.recommendation===rows[i].current?'No cheaper full switch passed this comparison.':'Lowest estimated cost within your selected quality floor.'}<small>Top qualifying models · monthly cost</small>${r.options.map(o=>{const tier=catalog.find(m=>m.id===o.id).tiers[rows[i].task];return `<div class="row"><span>${o.id}<br>${['','Basic · test edge cases','Balanced · verify complex tasks','Frontier · higher capability'][tier]}</span><b>${money(o.cost)}</b></div>`}).join('')}</article>`).join('');
 $('interest').innerHTML=save>1000||save<50?`<input type="checkbox" style="width:auto" name="interest" value="${save>1000?'call':'alert'}"> ${save>1000?'Request a Meterline call about committed capacity':'Limited or no savings. Notify me if prices drop.'}`:'';
 $('sharing').hidden=false;updateForm();
}
async function post(path,b){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});const data=await r.json();if(!r.ok)throw Error(data.error);return data}
$('lines').oninput=dirty;
$('lines').onclick=e=>{if(e.target.dataset.del!==undefined){rows=read();rows.splice(+e.target.dataset.del,1);draw();dirty()}};
$('add').onclick=()=>{rows=read();rows.push({...sample});draw();dirty()};
$('run').onclick=calculate;
$('parse').onclick=async()=>{
 const text=document.querySelector('textarea').value.trim();
 const status=$('feedback');
 if(!text||text.length>1600){status.textContent='Enter 1–1,600 characters.';return}
 $('parse').disabled=true;
 status.textContent='Reading your description…';
 try{
  let method='On-device AI';
  try{rows=await onDevice(text)}
  catch{
   try{
    if(!capabilities.ai)throw Error();
    rows=validate((await post('/intake',{text})).rows);
    method='Server AI';
   }catch{rows=basic(text);method='AI unavailable. Basic monthly parsing'}
  }
  draw();dirty();
  status.textContent=method+' · Check every field and highlighted assumption before calculating.';
 }catch{status.textContent='Could not extract this description. Enter the fields manually or try “40k chats, 2000 input, 400 output”.'}
 finally{$('parse').disabled=false}
};
$('print').onclick=()=>window.print();
async function share(){
 if(!id)id=(await post('/report',{rows})).id;
 const a=document.createElement('a');a.href='/r/'+id;a.textContent=a.href;$('link').replaceChildren(a);
}
$('share').onclick=()=>share().catch(e=>$('message').textContent=e.message);
$('send').onsubmit=async e=>{e.preventDefault();try{await share();const response=await post('/lead',{...Object.fromEntries(new FormData(e.target)),id});$('message').textContent=response.sent===false?'Request saved. Copy your report link above.':'Email accepted for delivery.'}catch(err){$('message').textContent=err.message}};
$('refs').innerHTML=catalog.map(m=>`<small><a href="${sources[m.provider]}">${m.id}</a> · ${money(m.input)} in / ${money(m.output)} out</small>`).join('');
draw();calculate();if(publicPage)await share();

fetch('/capabilities').then(r=>r.json()).then(data=>{capabilities=data;updateForm()}).catch(()=>updateForm());
