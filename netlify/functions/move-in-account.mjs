// Authenticated Move-In Kit cloud storage. Shares Hommely/Homfetti emailed-code identity,
// but has a separate private document and does not expose Homfetti event data.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual, createHash } from "node:crypto";
export const config = { path: "/api/move-in-account" };
const HEAD={"cache-control":"no-store","content-type":"application/json; charset=utf-8","x-content-type-options":"nosniff"};
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:HEAD});
const isObject=v=>v&&typeof v==="object"&&!Array.isArray(v);
const goodDoc=d=>{
 if(!isObject(d))return false;
 if(d.plan!==null && d.plan!==undefined && (!isObject(d.plan)||!isObject(d.plan.profile)||!Array.isArray(d.plan.rooms)||!Array.isArray(d.plan.tasks)||!Array.isArray(d.plan.purchases)))return false;
 if(d.packing!==null && d.packing!==undefined && (!isObject(d.packing)||!Array.isArray(d.packing.items)||!Array.isArray(d.packing.boxes)))return false;
 if(d.plan && (d.plan.rooms.length>100||d.plan.tasks.length>300||d.plan.purchases.length>300))return false;
 if(d.packing && (d.packing.items.length>1000||d.packing.boxes.length>500))return false;
 return true;
};
const hash=v=>createHash("sha256").update(String(v)).digest("hex");
export default async req=>{
 if(req.method!=="POST")return reply(405,{error:"POST only."});
 if(Number(req.headers.get("content-length")||0)>230000)return reply(413,{error:"Saved data is too large."});
 let body;try{const raw=await req.text();if(raw.length>230000)return reply(413,{error:"Saved data is too large."});body=JSON.parse(raw)}catch{return reply(400,{error:"Invalid request."})}
 const acct=body?.acct,token=body?.token;
 if(typeof acct!=="string"||!/^[a-f0-9]{64}$/.test(acct)||typeof token!=="string"||!/^[a-f0-9]{48}$/.test(token))return reply(401,{error:"Sign in to continue."});
 try {
  const ident=getStore({name:"homfetti",consistency:"strong"});
  const session=await ident.get("a/"+acct,{type:"json"});
  if(!session||!Array.isArray(session.sessions)||!session.sessions.some(s=>typeof s.h==="string"&&s.h.length===64&&timingSafeEqual(Buffer.from(s.h),Buffer.from(hash(token)))))return reply(401,{error:"Your session expired. Sign in again."});
  const store=getStore({name:"move-in-accounts",consistency:"strong"}),key="v1/"+acct;
  if(body.op==="load"){
   const r=await store.getWithMetadata(key,{type:"json"});
   return reply(200,{saved:!!r?.data,revision:r?.data?.revision||0,updatedAt:r?.data?.updatedAt||null,data:r?.data?.data||null});
  }
  if(body.op==="save"){
   if(!goodDoc(body.data))return reply(400,{error:"Invalid saved data."});
   const expected=body.revision;
   if(!Number.isInteger(expected)||expected<0)return reply(400,{error:"Revision required."});
   for(let i=0;i<4;i++){
    const r=await store.getWithMetadata(key,{type:"json"}),actual=r?.data?.revision||0;
    if(actual!==expected)return reply(409,{error:"This account has newer data. Review before replacing it.",revision:actual});
    const doc={revision:actual+1,updatedAt:new Date().toISOString(),data:body.data};
    const write=await store.setJSON(key,doc,r?{onlyIfMatch:r.etag}:{onlyIfNew:true});
    if(write.modified)return reply(200,{saved:true,revision:doc.revision,updatedAt:doc.updatedAt});
   }
   return reply(409,{error:"Your data changed elsewhere. Please reload it."});
  }
  return reply(400,{error:"Unknown operation."});
 }catch(e){console.error("move-in-account",e);return reply(503,{error:"Account storage is temporarily unavailable."})}
};
