// Home Away private property coordination. Owner authenticates via existing Hommely email OTP.
// Guest invitation links are bearer capabilities, expire after 30 days; no general public report directory.
import { getStore } from "@netlify/blobs";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
export const config={path:"/api/home-away"};
const HEADER={"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"};
const answer=(s,v)=>new Response(JSON.stringify(v),{status:s,headers:HEADER});
const hash=x=>createHash("sha256").update(String(x)).digest("hex");
const token=()=>randomBytes(32).toString("base64url");
const text=(v,n=200)=>String(v??"").trim().slice(0,n);
const countries={CA:["CAD","en"],CO:["COP","es"],US:["USD","en"],FR:["EUR","fr"],CH:["CHF","fr"],MX:["MXN","es"],GB:["GBP","en"],ES:["EUR","es"],IT:["EUR","it"],DE:["EUR","de"],OTHER:["USD","en"]};
const store=()=>getStore({name:"home-away",consistency:"strong"});
const acctStore=()=>getStore({name:"homfetti",consistency:"strong"});
const emailOk=x=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)&&x.length<180;
const idOk=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{16,60}$/.test(x);
const keyOk=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{30,60}$/.test(x);
const goodCurrency=x=>["CAD","COP","USD","EUR","CHF","GBP","MXN"].includes(x);
async function owner(body) {
 const a=text(body.acct,100),t=text(body.token,100);
 if(!/^[a-f0-9]{64}$/.test(a)||!/^[a-f0-9]{48}$/.test(t))throw {code:401,message:"Sign in to Hommely first."};
 const record=await acctStore().get("a/"+a,{type:"json"});
 if(!record||!Array.isArray(record.sessions))throw {code:401,message:"Please sign in again."};
 const h=Buffer.from(hash(t));
 if(!record.sessions.some(x=>x?.h?.length===64&&timingSafeEqual(Buffer.from(x.h),h)))throw {code:401,message:"Please sign in again."};
 return a;
}
async function read(k){return await store().get(k,{type:"json"})}
async function change(k,make,fn){
 for(let i=0;i<6;i++){
  const s=store(),v=await s.getWithMetadata(k,{type:"json"}),o=v?.data||make();
  const result=fn(o);
  const w=await s.setJSON(k,o,v?{onlyIfMatch:v.etag}:{onlyIfNew:true});
  if(w.modified)return {data:o,result};
 }
 throw {code:409,message:"Another update is in progress. Try again."};
}
function summary(x){return {id:x.id,name:x.name,city:x.city,country:x.country,currency:x.currency,created:x.created};}
function safeReport(x){return {id:x.id,propertyId:x.propertyId,invitationId:x.invitationId,subject:x.subject,work:x.work,amount:x.amount,currency:x.currency,status:x.status,notes:x.notes,completedOn:x.completedOn,submittedAt:x.submittedAt,hasReceipt:!!x.receiptId,receiptName:x.receiptName||"",decision:x.decision||"unreviewed"};}
function validReceipt(r){
 if(r==null)return null;
 const mime=text(r.mime,80),name=text(r.name,120);
 if(!["image/jpeg","image/png","image/webp","application/pdf"].includes(mime))throw {code:400,message:"Attach JPEG, PNG, WebP or PDF files only."};
 if(typeof r.base64!=="string"||r.base64.length>2000000||!/^[A-Za-z0-9+/=]+$/.test(r.base64))throw {code:413,message:"Receipt must be below 1.5 MB."};
 const bytes=Buffer.from(r.base64,"base64");
 if(bytes.length===0||bytes.length>1500000)throw {code:413,message:"Receipt must be below 1.5 MB."};
 const sig=bytes.subarray(0,12);
 const ok=mime==="application/pdf"?sig.subarray(0,4).toString()==="%PDF":mime==="image/png"?sig.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex")):mime==="image/jpeg"?sig.subarray(0,3).equals(Buffer.from("ffd8ff","hex")):sig.subarray(0,4).toString()==="RIFF"&&sig.subarray(8,12).toString()==="WEBP";
 if(!ok)throw {code:400,message:"File content doesn't match the selected receipt format."};
 return {mime,name,base64:r.base64};
}
async function inviteFor(code){
 if(!keyOk(code))throw {code:404,message:"Invitation link is invalid."};
 const i=await read("invite/"+hash(code));
 if(!i||i.expires<Date.now()||i.revoked)throw {code:410,message:"Invitation is expired or unavailable."};
 return i;
}
async function mail(address,link,home,lang){
 const api=text(process.env.RESEND_API_KEY||process.env.RESEND_API_KEYS,500);
 if(!api||!process.env.HOMFETTI_FROM)return false;
 const subject=lang==="es"?"Invitación para colaborar con Home Away":lang==="fr"?"Invitation Home Away":"Home Away invitation: help with a property";
 const body=lang==="es"?"Te invitaron a completar una actualización de la propiedad, incluidos gastos y comprobantes.":lang==="fr"?"Vous avez été invité à donner des nouvelles de la propriété et à joindre des justificatifs.":"You have been invited to update a property, including work details, expenses and receipts.";
 try{
  const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"authorization":"Bearer "+api,"content-type":"application/json"},body:JSON.stringify({from:process.env.HOMFETTI_FROM,to:[address],subject,text:body+"\n\n"+home+"\n"+link+"\n\nDo not share this private invitation link."})});
  if(!r.ok){console.error("Home Away invitation email",r.status);return false}
  return true;
 }catch(e){console.error("Home Away mail unavailable");return false}
}
export default async req=>{
 if(req.method!=="POST")return answer(405,{error:"POST only"});
 if(Number(req.headers.get("content-length")||0)>2400000)return answer(413,{error:"Request too large."});
 let b;
 try{const body=await req.text();if(body.length>2400000)return answer(413,{error:"Request too large."});b=JSON.parse(body)}catch{return answer(400,{error:"Invalid request."})}
 try{
  if(b.op==="inviteDetails"){
   const i=await inviteFor(b.invite);
   const h=await read("home/"+i.owner+"/"+i.propertyId);
   if(!h)return answer(410,{error:"This home is no longer available."});
   return answer(200,{home:summary(h),contactName:i.contactName||"",language:i.language,expires:i.expires});
  }
  if(b.op==="submit"){
   const i=await inviteFor(b.invite);
   const subject=text(b.subject,100),work=text(b.work,1500),notes=text(b.notes,1000),status=text(b.status,30);
   if(!subject||!work)throw {code:400,message:"Describe the work or update."};
   if(!["quote","pending","completed"].includes(status))throw {code:400,message:"Choose an update status."};
   const amount=b.amount===""||b.amount==null?null:Number(b.amount);
   if(amount!==null&&(!Number.isFinite(amount)||amount<0||amount>1000000000))throw {code:400,message:"Invalid amount."};
   const proof=validReceipt(b.receipt);
   const id=token().slice(0,24),now=new Date().toISOString();
   const entry={id,owner:i.owner,propertyId:i.propertyId,invitationId:i.id,subject,work,notes,status,amount,currency:i.currency,completedOn:text(b.completedOn,10),submittedAt:now,receiptId:proof?id:null,receiptName:proof?.name||""};
   // Reserve an invitation report slot; limits reduce spamming by leaked links.
   await change("invite/"+hash(b.invite),()=>i,x=>{if(x.expires<Date.now()||x.revoked)throw {code:410,message:"Invitation expired."};if(x.submissions>=20)throw {code:429,message:"This invitation reached its report limit."};x.submissions=(x.submissions||0)+1;});
   await store().setJSON("report/"+i.owner+"/"+id,entry,{onlyIfNew:true});
   if(proof)await store().setJSON("receipt/"+i.owner+"/"+id,proof,{onlyIfNew:true});
   await change("reports/"+i.owner,()=>({ids:[]}),x=>{x.ids=[id,...x.ids].slice(0,500)});
   return answer(200,{saved:true,reportId:id});
  }
  const account=await owner(b);
  if(b.op==="list"){
   const s=await read("homes/"+account),ids=s?.ids||[];
   const homes=(await Promise.all(ids.slice(0,20).map(id=>read("home/"+account+"/"+id)))).filter(Boolean).map(summary);
   const p=await read("reports/"+account),reports=(await Promise.all((p?.ids||[]).slice(0,150).map(id=>read("report/"+account+"/"+id)))).filter(Boolean).map(safeReport);
   const n=await read("invites/"+account),invites=(await Promise.all((n?.ids||[]).slice(0,80).map(id=>read("inviteMeta/"+account+"/"+id)))).filter(Boolean);
   return answer(200,{homes,reports,invites});
  }
  if(b.op==="addHome"){
   const name=text(b.name,90),city=text(b.city,90),country=text(b.country,10).toUpperCase();
   if(!name||!city||!countries[country])throw {code:400,message:"Enter a home name, city and country."};
   const id=token().slice(0,24),home={id,name,city,country,currency:countries[country][0],created:new Date().toISOString()};
   await change("homes/"+account,()=>({ids:[]}),x=>{if(x.ids.length>=20)throw {code:429,message:"Maximum number of homes reached."};x.ids.push(id)});
   await store().setJSON("home/"+account+"/"+id,home,{onlyIfNew:true});
   return answer(200,{home:summary(home)});
  }
  if(b.op==="invite"){
   const id=text(b.homeId,100);if(!idOk(id))throw {code:404,message:"Choose a home."};
   const h=await read("home/"+account+"/"+id);if(!h)throw {code:404,message:"Home not found."};
   const email=text(b.email,180).toLowerCase(),name=text(b.name,100),language=text(b.language,10)||countries[h.country][1];
   if(!emailOk(email))throw {code:400,message:"Enter your contact's valid email."};
   const code=token(),nonce=hash(code),inviteId=token().slice(0,24),expiry=Date.now()+30*24*3600*1000;
   const i={id:inviteId,owner:account,propertyId:id,contactName:name,email,language,currency:h.currency,created:Date.now(),expires:expiry,submissions:0,revoked:false};
   await change("invites/"+account,()=>({ids:[]}),x=>{if(x.ids.length>=80)throw {code:429,message:"Invitation limit reached."};x.ids.unshift(inviteId)});
   await store().setJSON("invite/"+nonce,i,{onlyIfNew:true});
   await store().setJSON("inviteMeta/"+account+"/"+inviteId,{id:inviteId,homeId:id,name,email,language,expires:expiry,created:i.created},{onlyIfNew:true});
   const origin=new URL(req.url).origin,link=origin+"/home-away/?invite="+encodeURIComponent(code);
   const sent=await mail(email,link,h.name,language);
   return answer(200,{inviteId,link,sent,expires:expiry,currency:h.currency});
  }
  if(b.op==="decide"){
   const id=text(b.reportId,80),decision=text(b.decision,30);
   if(!idOk(id)||!["approved","rejected"].includes(decision))throw {code:400,message:"Invalid approval request."};
   const key="report/"+account+"/"+id,existing=await read(key);
   if(!existing)throw {code:404,message:"Report not found."};
   const {data}=await change(key,()=>existing,x=>{x.decision=decision;x.decidedAt=new Date().toISOString();});
   return answer(200,{report:safeReport(data)});
  }
  if(b.op==="receipt"){
   const id=text(b.reportId,80);if(!idOk(id))throw {code:404,message:"Report not found."};
   const report=await read("report/"+account+"/"+id);
   if(!report||!report.receiptId)throw {code:404,message:"Receipt not found."};
   const proof=await read("receipt/"+account+"/"+id);
   if(!proof)throw {code:404,message:"Receipt is unavailable."};
   return answer(200,{receipt:proof});
  }
  return answer(400,{error:"Unknown request."});
 }catch(e){if(e?.code)return answer(e.code,{error:e.message});console.error("Home Away",e);return answer(503,{error:"Home Away is temporarily unavailable."})}
};