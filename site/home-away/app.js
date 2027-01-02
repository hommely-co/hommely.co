/* Home Away by Hommely — invitation-led cross-border home coordination. */
(()=>{"use strict";
const API="/api/home-away",AUTH="/api/homfetti",SESSION="hommely-home-away-session";
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dict={
en:{headline:"Your home. Even when you're away.",intro:"Invite someone you trust in another city or country to send updates, submit quotes, and attach receipts. See everything in one place.",guestTitle:"You're invited to help with a property",guestIntro:"Complete a work update, estimate or receipt for the property owner.",subject:"Work or expense",work:"What happened? What needs doing?",status:"Progress",amount:"Quote or expense amount (optional)",completedOn:"Completion date (optional)",attachment:"Attach receipt, quote or photo (up to 1.5 MB)",notes:"Extra notes",sendUpdate:"Send update to property owner",guestPrivacy:"The property owner will see this report and attachment. Never include door codes, passwords, identity documents or banking credentials.",loginTitle:"Sign in to manage your homes",loginIntro:"Enter your email to receive a six-digit sign-in code. No password required.",email:"Email address",sendCode:"Send my code",code:"Six-digit code",verify:"Verify and continue",signout:"Sign out",dashboardTitle:"My homes",newHome:"Add a home in another country",homeName:"Home name",city:"City",country:"Country",addHome:"Add home",inviteTitle:"Invite someone at your home",inviteIntro:"They open a private link, fill in the work details and upload receipts. No sign-in required for guests.",selectHome:"Choose property",contactName:"Contact name",contactEmail:"Contact email",inviteLang:"Invitation language",createInvite:"Create and send invitation",copy:"Copy invitation link",share:"Share invitation",reportsTitle:"Updates, quotes & receipts",noHomes:"No homes yet. Add one to get started.",noReports:"No reports yet. Invite someone to send the first update.",invalid:"That invitation is unavailable or expired.",sent:"Your update was saved and is available to the property owner.",check:"Check your email for the sign-in code. It may arrive with Homfetti branding.",signed:"Signed in. Your property dashboard is ready.",sendError:"Email delivery isn't configured. The invitation link is ready to copy or share.",inviteSent:"Invitation email sent. You can also copy the private link.",waiting:"Saving…",quote:"Quote · awaiting approval",pending:"In progress",completed:"Completed",view:"View receipt",note:"Invitation links are private and expire after 30 days. This beta tracks requests and submitted evidence; it does not transfer money.",noReceipt:"No receipt attached.",approve:"Approve",reject:"Reject",approved:"Approved",rejected:"Rejected"},
es:{headline:"Tu casa, incluso desde lejos.",intro:"Invita a alguien de confianza en otra ciudad o país para enviar novedades, presupuestos y recibos. Todo en un solo lugar.",guestTitle:"Te invitaron a colaborar con una propiedad",guestIntro:"Completa una actualización de trabajo, un presupuesto o adjunta un recibo para el propietario.",subject:"Trabajo o gasto",work:"¿Qué ocurrió? ¿Qué falta por hacer?",status:"Estado",amount:"Valor del presupuesto o gasto (opcional)",completedOn:"Fecha de finalización (opcional)",attachment:"Adjuntar recibo, presupuesto o foto (máximo 1,5 MB)",notes:"Notas adicionales",sendUpdate:"Enviar actualización al propietario",guestPrivacy:"El propietario verá este informe y archivo. No incluyas contraseñas, códigos de entrada, documentos personales ni datos bancarios.",loginTitle:"Inicia sesión para administrar tus casas",loginIntro:"Escribe tu correo para recibir un código de seis dígitos. Sin contraseña.",email:"Correo electrónico",sendCode:"Enviar código",code:"Código de seis dígitos",verify:"Verificar y continuar",signout:"Cerrar sesión",dashboardTitle:"Mis casas",newHome:"Agrega una casa en otro país",homeName:"Nombre de la casa",city:"Ciudad",country:"País",addHome:"Agregar casa",inviteTitle:"Invita a alguien que está en tu casa",inviteIntro:"Esa persona abre un enlace privado, llena el reporte y adjunta recibos. No necesita iniciar sesión.",selectHome:"Seleccionar propiedad",contactName:"Nombre del contacto",contactEmail:"Correo del contacto",inviteLang:"Idioma de la invitación",createInvite:"Crear y enviar invitación",copy:"Copiar enlace",share:"Compartir invitación",reportsTitle:"Actualizaciones, presupuestos y recibos",noHomes:"Aún no has agregado una casa.",noReports:"Todavía no hay informes. Invita a alguien para recibir la primera actualización.",invalid:"La invitación no está disponible o venció.",sent:"Tu actualización quedó guardada y está disponible para el propietario.",check:"Revisa tu correo para el código. El mensaje puede tener el nombre Homfetti.",signed:"Sesión iniciada. Tu panel está listo.",sendError:"No está configurado el envío de correos. Puedes copiar o compartir el enlace de invitación.",inviteSent:"El correo de invitación fue enviado. También puedes copiar el enlace privado.",waiting:"Guardando…",quote:"Presupuesto · esperando aprobación",pending:"En progreso",completed:"Terminado",view:"Ver recibo",note:"Los enlaces son privados y duran 30 días. Esta versión registra informes y comprobantes; no transfiere dinero.",noReceipt:"No se adjuntó recibo.",approve:"Aprobar",reject:"Rechazar",approved:"Aprobado",rejected:"Rechazado"},
fr:{headline:"Votre maison, même à distance.",intro:"Invitez une personne de confiance à envoyer des nouvelles, des devis et des justificatifs.",guestTitle:"Invitation pour une propriété",guestIntro:"Ajoutez une mise à jour des travaux, un devis ou un justificatif.",subject:"Travail ou dépense",work:"Que s'est-il passé ? Que reste-t-il à faire ?",status:"État",amount:"Montant du devis ou de la dépense",completedOn:"Date d'achèvement",attachment:"Joindre un justificatif ou une photo (1,5 Mo maximum)",notes:"Notes complémentaires",sendUpdate:"Envoyer au propriétaire",guestPrivacy:"Le propriétaire peut consulter votre rapport. N'incluez pas de mots de passe ou de codes d'accès.",quote:"Devis en attente",pending:"En cours",completed:"Terminé",sent:"Votre rapport a été enregistré.",invalid:"Cette invitation est expirée ou indisponible."}
};
let lang="en",auth=null,homes=[],reports=[],invites=[],inviteCode=new URL(location.href).searchParams.get("invite");
try{auth=JSON.parse(sessionStorage.getItem(SESSION)||"null")}catch{}if(!auth?.acct||!auth?.token)auth=null;
const t=k=>dict[lang]?.[k]||dict.en[k]||k;
function announce(s){const el=$("#appStatus");el.hidden=!s;el.textContent=s||""}
async function api(url,obj){const r=await fetch(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(obj),cache:"no-store"}),v=await r.json().catch(()=>({}));if(!r.ok)throw Error(v.error||"Request failed");return v}
function countryOption(h){return '<option value="'+esc(h.id)+'">'+esc(h.name+" — "+h.city+" · "+h.currency)+'</option>'}
function translate(){
document.documentElement.lang=lang;$("#lang").textContent=lang==="en"?"Español":"English";
$("#headline").textContent=t("headline");$("#introText").textContent=t("intro");
for(const id of ["guestTitle","guestIntro","guestPrivacy","loginTitle","loginIntro","dashboardTitle","newHome","inviteTitle","inviteIntro","reportsTitle"]){const el=$("#"+id);if(el)el.textContent=t(id)}
all("[data-i18n]").forEach(el=>el.textContent=t(el.dataset.i18n));
$("#reportStatus").innerHTML=['quote','pending','completed'].map(k=>'<option value="'+k+'">'+esc(t(k))+'</option>').join("");
$("#privacyNote").textContent=t("note");
}
function setLang(value){lang=value in dict?value:"en";translate()}
$("#lang").onclick=()=>setLang(lang==="en"?"es":"en");
function setGuest(){
$("#owner").hidden=true;$("#guest").hidden=false;
const form=$("#reportForm");form.hidden=true;
api(API,{op:"inviteDetails",invite:inviteCode}).then(v=>{
window.guestInfo=v;setLang(["es","en","fr"].includes(v.language)?v.language:"en");
$("#guestHome").textContent=v.home.name+" · "+v.home.city+", "+v.home.country+" · "+v.home.currency;
form.hidden=false;
}).catch(err=>{announce(t("invalid")+" "+err.message);$("#guestHome").textContent=t("invalid")});
}
function fillUI(){
$("#homes").innerHTML=homes.length?homes.map(h=>'<div class="item"><h3>🏡 '+esc(h.name)+'</h3><p>'+esc(h.city)+', '+esc(h.country)+' · '+esc(h.currency)+'</p></div>').join(""):'<p class="empty">'+esc(t("noHomes"))+'</p>';
$("#inviteHome").innerHTML=homes.map(countryOption).join("");
$("#reports").innerHTML=reports.length?reports.map(x=>{
const h=homes.find(z=>z.id===x.propertyId),state=t(x.status),amount=x.amount==null?"":x.amount+" "+x.currency;
return '<div class="item"><h3>'+esc(x.subject)+'</h3><p>'+esc(h?.name||"")+' · '+esc(x.work)+'</p><span class="pill">'+esc(state)+'</span><p>'+esc(amount)+'</p><p>'+esc(x.notes)+'</p><small class="muted">'+esc(x.submittedAt?.slice(0,10)||"")+'</small>'
+(x.hasReceipt?'<div class="actions"><button class="btn alt" type="button" data-receipt="'+esc(x.id)+'">'+esc(t("view"))+' · '+esc(x.receiptName)+'</button></div>':'')
+'<div class="actions">'+(x.decision==="unreviewed"?'<button class="btn" type="button" data-decision="approved" data-report="'+esc(x.id)+'">'+esc(t("approve"))+'</button><button class="btn warn" type="button" data-decision="rejected" data-report="'+esc(x.id)+'">'+esc(t("reject"))+'</button>':'<span class="pill">'+esc(t(x.decision))+'</span>')+'</div></div>'
}).join(""):'<p class="empty">'+esc(t("noReports"))+'</p>';
}
async function refresh(){
const v=await api(API,{op:"list",acct:auth.acct,token:auth.token});
homes=v.homes||[];reports=v.reports||[];invites=v.invites||[];
fillUI();$("#loginCard").hidden=true;$("#dashboard").hidden=false;
}
$("#emailForm").onsubmit=async ev=>{
ev.preventDefault();const button=ev.target.querySelector("button");button.disabled=true;
try{const email=ev.target.elements.email.value.trim();await api(AUTH,{op:"signinStart",email});window.loginEmail=email;$("#emailForm").hidden=true;$("#codeForm").hidden=false;announce(t("check"))}catch(err){announce(err.message)}finally{button.disabled=false}
};
$("#codeForm").onsubmit=async ev=>{
ev.preventDefault();const button=ev.target.querySelector("button");button.disabled=true;
try{const v=await api(AUTH,{op:"signinCheck",email:window.loginEmail,code:ev.target.elements.code.value});auth={acct:v.acct,token:v.token,email:window.loginEmail};sessionStorage.setItem(SESSION,JSON.stringify(auth));await refresh();announce(t("signed"))}catch(err){announce(err.message)}finally{button.disabled=false}
};
$("#signout").onclick=async()=>{
if(auth)try{await api(AUTH,{op:"signout",acct:auth.acct,token:auth.token})}catch{}
auth=null;sessionStorage.removeItem(SESSION);$("#dashboard").hidden=true;$("#loginCard").hidden=false;$("#emailForm").hidden=false;$("#codeForm").hidden=true;announce("");
};
$("#homeForm").onsubmit=async ev=>{
ev.preventDefault();if(!auth)return;
const b=ev.target.querySelector("button");b.disabled=true;
try{const f=ev.target.elements;await api(API,{op:"addHome",acct:auth.acct,token:auth.token,name:f.name.value,city:f.city.value,country:f.country.value});ev.target.reset();await refresh();announce("✓")}catch(err){announce(err.message)}finally{b.disabled=false}
};
$("#inviteHome").onchange=()=>{
const home=homes.find(h=>h.id===$("#inviteHome").value);
const preferred={CO:"es",MX:"es",ES:"es",FR:"fr",CH:"fr"};
$("#inviteLang").value=preferred[home?.country]||"en";
};
$("#inviteForm").onsubmit=async ev=>{
ev.preventDefault();const f=ev.target.elements,b=ev.target.querySelector("button");b.disabled=true;
try{const v=await api(API,{op:"invite",acct:auth.acct,token:auth.token,homeId:f.homeId.value,name:f.name.value,email:f.email.value,language:f.language.value});
$("#share").hidden=false;$("#shareLink").value=v.link;$("#inviteResult").textContent=v.sent?t("inviteSent"):t("sendError");announce(v.sent?t("inviteSent"):t("sendError"));
await refresh();
}catch(err){announce(err.message)}finally{b.disabled=false}
};
$("#copy").onclick=async()=>{try{await navigator.clipboard.writeText($("#shareLink").value);announce("✓")}catch{const x=$("#shareLink");x.select();document.execCommand("copy")}};
$("#shareButton").onclick=()=>{const url=$("#shareLink").value;if(navigator.share)navigator.share({title:"Home Away invitation",url}).catch(()=>{});else window.open("mailto:?subject="+encodeURIComponent("Home Away invitation")+"&body="+encodeURIComponent(url),"_self")};
async function fileData(file){
if(!file)return null;if(file.size>1500000)throw Error("Receipt must be under 1.5 MB");
const mime=file.type,name=file.name;
const base64=await new Promise((ok,bad)=>{const r=new FileReader();r.onerror=()=>bad(new Error("Unable to read attachment"));r.onload=()=>ok(String(r.result).split(",")[1]);r.readAsDataURL(file)});
return {mime,name,base64};
}
$("#reportForm").onsubmit=async ev=>{
ev.preventDefault();const button=$("#submitGuest");button.disabled=true;announce(t("waiting"));
try{
const f=ev.target.elements,receipt=await fileData(f.attachment.files[0]);
await api(API,{op:"submit",invite:inviteCode,subject:f.subject.value,work:f.work.value,status:f.status.value,amount:f.amount.value,completedOn:f.completedOn.value,notes:f.notes.value,receipt});
ev.target.reset();announce(t("sent"));
}catch(err){announce(err.message)}finally{button.disabled=false}
};
$("#reports").addEventListener("click",async ev=>{
const decide=ev.target.closest("[data-decision]");
if(decide&&auth){decide.disabled=true;try{await api(API,{op:"decide",acct:auth.acct,token:auth.token,reportId:decide.dataset.report,decision:decide.dataset.decision});await refresh();announce("✓")}catch(err){announce(err.message);decide.disabled=false}return}

const target=ev.target.closest("[data-receipt]");if(!target||!auth)return;target.disabled=true;
try{
const v=await api(API,{op:"receipt",acct:auth.acct,token:auth.token,reportId:target.dataset.receipt}),r=v.receipt;
const raw=atob(r.base64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
const blob=new Blob([bytes],{type:r.mime}),url=URL.createObjectURL(blob),a=document.createElement("a");
a.href=url;a.download=r.name||"receipt";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}catch(err){announce(err.message)}finally{target.disabled=false}
});
if(inviteCode)setGuest();else{translate();if(auth)refresh().catch(err=>announce(err.message))}
})();