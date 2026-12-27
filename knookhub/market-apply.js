// Provider application: also creates the provider's marketplace profile and private portal link,
// then the Netlify form submits exactly as before.
(function(){
var es=document.documentElement.lang==='es';
var f=document.querySelector('form[name="pro-application"]');
if(f){var sent=false;f.addEventListener('submit',function(ev){if(sent)return;ev.preventDefault();
 var d={op:'apply'};new FormData(f).forEach(function(v,k){if(typeof v!=='string')return;if(k==='services'){(d.services=d.services||[]).push(v);}else d[k]=v;});
 var go=function(){sent=true;f.submit();};
 fetch('/api/market',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json()})
  .then(function(r){if(r.providerId&&r.token){try{sessionStorage.setItem('knookPortal',JSON.stringify({p:r.providerId,t:r.token}));}catch(e){}}}).catch(function(){}).then(go);
 setTimeout(go,4000);});}
// Thank-you page: show the provider's private portal link.
var box=document.getElementById('portal-link');if(!box)return;var s=null;try{s=JSON.parse(sessionStorage.getItem('knookPortal')||'null');}catch(e){}
if(!s)return;var url=location.origin+(es?'/es/proveedor':'/provider')+'?p='+s.p+'&t='+encodeURIComponent(s.t);
var p=document.createElement('p');p.textContent=es?'Tu portal privado de proveedor (guárdalo, es tu acceso):':'Your private provider portal (keep this link, it is your login):';
var a=document.createElement('a');a.href=url;a.textContent=url;a.style.wordBreak='break-all';box.append(p,a);box.hidden=false;
})();
