(function(){
"use strict";
const LOGIN="/api/homfetti",CLOUD="/api/move-in-account",SK="hommely-move-session-v1",PK="hommely-move-kit-v1",BK="hommely-packing-v1";
let auth=null,rev=0,canSave=false,saving=false,changed=false,task=null,cloudCopy=null;
try{auth=JSON.parse(sessionStorage.getItem(SK)||"null")}catch{}
if(!auth?.acct||!auth?.token)auth=null;
const dictionary={
en:{sign:"Sign in",account:"My account",heading:"Save your move on any device",intro:"Enter your email for a one-time 6-digit sign-in code. No password.",email:"Email address",send:"Send my code",code:"6-digit code",verify:"Sign in",out:"Sign out",sync:"Save to my account",loading:"Loading your move…",sending:"Sending a code…",sent:"Check your email for your code. The message may say Homfetti, another Hommely app.",checking:"Checking your code…",saving:"Saving…",saved:"Saved in your account.",offline:"Saved on this phone. Cloud saving is currently unavailable.",choose:"This account already has a saved move",chooseText:"There is different information on your phone. Choose which version to use.",useCloud:"Use saved account version",usePhone:"Keep this phone version",back:"Back",note:"We back up the phone's existing progress before replacing it.",fail:"Something went wrong. Please try again.",closed:"Close"},
es:{sign:"Iniciar sesión",account:"Mi cuenta",heading:"Guarda tu mudanza en cualquier dispositivo",intro:"Escribe tu correo para recibir un código de seis dígitos. Sin contraseña.",email:"Correo electrónico",send:"Enviar código",code:"Código de 6 dígitos",verify:"Entrar",out:"Cerrar sesión",sync:"Guardar en mi cuenta",loading:"Abriendo tu mudanza…",sending:"Enviando código…",sent:"Revisa tu correo. El mensaje puede decir Homfetti, otra app de Hommely.",checking:"Verificando código…",saving:"Guardando…",saved:"Guardado en tu cuenta.",offline:"Guardado en este teléfono. No pudimos sincronizar en la nube.",choose:"Ya hay una mudanza guardada en tu cuenta",chooseText:"Este teléfono tiene información diferente. Elige qué versión usar.",useCloud:"Usar versión de mi cuenta",usePhone:"Conservar versión del teléfono",back:"Volver",note:"Guardamos una copia del progreso del teléfono antes de reemplazarlo.",fail:"Algo salió mal. Inténtalo otra vez.",closed:"Cerrar"}
};
function t(){return document.documentElement.lang==="es"?dictionary.es:dictionary.en}
function e(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function read(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch{return null}}
function local(){return {plan:read(PK),packing:read(BK)}}
function empty(d){return !d.packing?.items?.length&&!d.packing?.boxes?.length&&!d.plan?.tasks?.length&&!d.plan?.rooms?.length&&!d.plan?.purchases?.length&&!Object.keys(d.plan?.done||{}).length&&!d.plan?.profile?.date&&!d.plan?.profile?.name}
function load(d){if(!d)return;try{localStorage.setItem("hommely-move-backup-"+Date.now(),JSON.stringify(local()));if(d.plan)localStorage.setItem(PK,JSON.stringify(d.plan));if(d.packing)localStorage.setItem(BK,JSON.stringify(d.packing));location.reload()}catch(err){notice(err.message)}}
async function req(endpoint,data){const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});const out=await response.json().catch(()=>({}));if(!response.ok)throw {message:out.error||t().fail,status:response.status};return out}
const style=document.createElement("style");
style.textContent=".mk-account-trigger{border-radius:22px;background:#fff7e5;border:1px solid #b39b71;color:#23352d;padding:8px 13px;font-weight:700;white-space:nowrap;font-size:13px}.mk-account-modal[hidden]{display:none}.mk-account-modal{position:fixed;inset:0;background:#1c2935bb;display:grid;place-items:center;z-index:9999;padding:16px}.mk-account-card{width:min(450px,100%);max-height:90vh;overflow-y:auto;border-radius:20px;background:#fffdf8;padding:22px;box-shadow:0 20px 80px #0004}.mk-account-card h2{font-size:29px;margin:0 0 10px}.mk-account-card p{color:#58636d}.mk-account-card input{display:block;width:100%;padding:12px;border-radius:10px;border:1px solid #c6bead;font-size:17px;margin-top:6px}.mk-account-card label{display:block;font-weight:700;margin:13px 0}.mk-account-card button.mk-act{border:0;border-radius:12px;background:#33473d;color:#fff;padding:13px 16px;width:100%;font-weight:700;margin-top:12px}.mk-account-card button.mk-alt{border:1px solid #b3b0a4;border-radius:12px;background:#f4f0e7;color:#24323c;padding:13px 16px;width:100%;font-weight:700;margin-top:12px}.mk-account-bar{display:flex;align-items:center;justify-content:space-between;gap:12px}.mk-account-close{border:0;background:none;font-size:26px}.mk-account-status{min-height:28px;font-weight:600;overflow-wrap:anywhere}@media(max-width:600px){.mk-account-trigger{font-size:12px;padding:8px}}";
document.head.appendChild(style);
const trigger=document.createElement("button");trigger.type="button";trigger.className="mk-account-trigger";
(document.querySelector(".topnav")||document.body).appendChild(trigger);
const modal=document.createElement("div");modal.className="mk-account-modal";modal.hidden=true;modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");
modal.innerHTML='<div class="mk-account-card"><div class="mk-account-bar"><h2 id="mkAccountTitle"></h2><button type="button" id="mkAccountClose" class="mk-account-close" aria-label="Close">×</button></div><div id="mkAccountContent"></div><p id="mkAccountStatus" class="mk-account-status" role="status" aria-live="polite"></p></div>';
document.body.appendChild(modal);
const title=document.getElementById("mkAccountTitle"),content=document.getElementById("mkAccountContent"),status=document.getElementById("mkAccountStatus");
function notice(s){status.textContent=s||""}
function header(){trigger.textContent=auth?"☁ "+t().account:"◯ "+t().sign}
function signin(){
const a=t();title.textContent=a.heading;
content.innerHTML="<p>"+e(a.intro)+"</p><form id='mkEmailForm'><label>"+e(a.email)+"<input id='mkEmail' required type='email' autocomplete='email' maxlength='200'></label><button class='mk-act' type='submit'>"+e(a.send)+"</button></form>";
document.getElementById("mkEmailForm").onsubmit=async event=>{
 event.preventDefault();const f=event.target,b=f.querySelector("button"),mail=f.querySelector("input").value.trim();b.disabled=true;notice(a.sending);
 try{await req(LOGIN,{op:"signinStart",email:mail});code(mail);notice(a.sent)}catch(err){notice(err.message);b.disabled=false}
};
}
function code(mail){
const a=t();title.textContent=a.heading;
content.innerHTML="<p>"+e(a.sent)+"</p><form id='mkCodeForm'><label>"+e(a.code)+"<input id='mkCode' required inputmode='numeric' autocomplete='one-time-code' pattern='[0-9]{6}' maxlength='6'></label><button class='mk-act' type='submit'>"+e(a.verify)+"</button></form><button id='mkBack' class='mk-alt'>"+e(a.back)+"</button>";
document.getElementById("mkBack").onclick=()=>{notice("");signin()};
document.getElementById("mkCodeForm").onsubmit=async event=>{
 event.preventDefault();const b=event.target.querySelector("button");b.disabled=true;notice(a.checking);
 try{const x=await req(LOGIN,{op:"signinCheck",email:mail,code:document.getElementById("mkCode").value});auth={acct:x.acct,token:x.token,email:mail};sessionStorage.setItem(SK,JSON.stringify(auth));header();await fetchCloud()}catch(err){notice(err.message||a.fail);b.disabled=false}
};
}
function signed(){
const a=t();title.textContent=a.account;
content.innerHTML="<p>"+e(auth.email||"")+"</p><p>"+e(canSave?a.saved:a.offline)+"</p><button class='mk-act' id='mkSync'>"+e(a.sync)+"</button><button class='mk-alt' id='mkSignout'>"+e(a.out)+"</button>";
document.getElementById("mkSync").onclick=()=>{changed=true;save()};
document.getElementById("mkSignout").onclick=async()=>{try{await req(LOGIN,{op:"signout",acct:auth.acct,token:auth.token})}catch{}auth=null;canSave=false;changed=false;sessionStorage.removeItem(SK);header();signin();notice("")};
}
function choice(){
const a=t();title.textContent=a.choose;
content.innerHTML="<p>"+e(a.chooseText)+"</p><button id='mkUseCloud' class='mk-act'>"+e(a.useCloud)+"</button><button id='mkUsePhone' class='mk-alt'>"+e(a.usePhone)+"</button><p>"+e(a.note)+"</p>";
document.getElementById("mkUseCloud").onclick=()=>{canSave=true;changed=false;load(cloudCopy)};
document.getElementById("mkUsePhone").onclick=async()=>{canSave=true;changed=true;signed();await save()};
}
async function fetchCloud(){
notice(t().loading);canSave=false;
try{
 const x=await req(CLOUD,{op:"load",acct:auth.acct,token:auth.token});rev=x.revision||0;
 const phone=local();
 if(x.saved&&x.data){
  if(JSON.stringify(phone)===JSON.stringify(x.data)){canSave=true;changed=false;signed();notice(t().saved);return}
  if(empty(phone)){canSave=true;load(x.data);return}
  cloudCopy=x.data;modal.hidden=false;choice();notice(t().chooseText);return;
 }
 canSave=true;changed=true;signed();await save();
}catch(err){canSave=false;signed();notice(err.message||t().offline)}
}
async function save(){
if(!auth||!canSave||saving)return;
saving=true;const snap=local();notice(t().saving);
try{
const x=await req(CLOUD,{op:"save",acct:auth.acct,token:auth.token,revision:rev,data:snap});
rev=x.revision;changed=JSON.stringify(snap)!==JSON.stringify(local());notice(t().saved);
}catch(err){
changed=true;
if(err.status===409){canSave=false;await fetchCloud()}else notice(err.message||t().offline);
}finally{saving=false}
if(changed&&canSave)queue();
}
function queue(){changed=true;if(!auth||!canSave)return;clearTimeout(task);task=setTimeout(()=>{if(!saving)save();else queue()},1700)}
window.addEventListener("moveInLocalChange",queue);
window.addEventListener("storage",event=>{if(event.key===PK||event.key===BK)queue()});
trigger.onclick=()=>{modal.hidden=false;notice("");auth?signed():signin()};
document.getElementById("mkAccountClose").onclick=()=>modal.hidden=true;
modal.addEventListener("click",event=>{if(event.target===modal)modal.hidden=true});
document.addEventListener("keydown",event=>{if(event.key==="Escape")modal.hidden=true});
document.getElementById("lang")?.addEventListener("click",()=>setTimeout(()=>{header();if(!modal.hidden)auth?signed():signin()},40));
header();if(auth)fetchCloud();
// Links from hommely.co/signin open the sign-in window straight away.
if(!auth&&(/[?&]signin=1/.test(location.search)||location.hash==="#signin"))trigger.click();
})();