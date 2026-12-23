(function(){
// Send each request to the matcher too (the Netlify form still records it as before).
var rf=document.getElementById('reqform');
if(rf){rf.addEventListener('submit',function(){try{var d={op:'request'};new FormData(rf).forEach(function(v,k){if(typeof v==='string')d[k]=v;});
 navigator.sendBeacon('/api/knook',new Blob([JSON.stringify(d)],{type:'application/json'}));}catch(e){}});}
// A provider arriving from an invite link sees the job they were invited to.
var q=new URLSearchParams(location.search),job=q.get('job'),hid=document.getElementById('job_id');
if(job&&hid&&/^[a-z0-9]{10}$/.test(job)){hid.value=job;
 fetch('/api/knook',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op:'job',jobId:job})}).then(function(r){return r.json()}).then(function(r){
  if(!r.job)return;var es=document.documentElement.lang==='es',j=r.job;
  var b=document.createElement('div');b.className='jobban';
  var t=document.createElement('b');t.textContent=es?'Un cliente cerca de ti necesita '+j.label:'A customer near you needs '+j.label;
  var p=document.createElement('p');p.textContent=[j.what,j.city,j.date].filter(Boolean).join(' · ')+(es?'. Regístrate abajo para recibir este trabajo.':'. Sign up below to get this job.');
  b.appendChild(t);b.appendChild(p);var main=document.getElementById('main')||document.body;main.insertBefore(b,main.firstChild);}).catch(function(){});}
})();

(function(){
var f=document.getElementById('reqform');
var q=new URLSearchParams(location.search);
var map={dogs:'pets',beauty:'other',moving:'organizing'};
var s=q.get('service');
if(f&&s){s=map[s]||s;var sel=f.querySelector('#service');if(sel&&sel.querySelector('option[value="'+s+'"]'))sel.value=s;}
if(!f)return;
var steps=[].slice.call(f.querySelectorAll('fieldset.step'));
var dots=[].slice.call(document.querySelectorAll('.stepper li'));
var cur=0;
function show(i){steps.forEach(function(st,j){st.classList.toggle('on',j===i);});dots.forEach(function(d,j){d.classList.toggle('on',j===i);});cur=i;
var first=steps[i].querySelector('input:not([type=hidden]),select,textarea');if(first)first.focus({preventScroll:true});
var top=f.getBoundingClientRect().top+window.scrollY-110;if(window.scrollY>top)window.scrollTo(0,top);}
function ok(st){var els=st.querySelectorAll('input,select,textarea');for(var k=0;k<els.length;k++){if(!els[k].checkValidity()){els[k].reportValidity();return false;}}return true;}
f.addEventListener('click',function(ev){var t=ev.target.closest('button');if(!t)return;
if(t.hasAttribute('data-next')){if(ok(steps[cur]))show(Math.min(cur+1,steps.length-1));}
if(t.hasAttribute('data-back'))show(Math.max(cur-1,0));});
f.addEventListener('submit',function(ev){for(var k=0;k<steps.length;k++){if(!ok(steps[k])){ev.preventDefault();show(k);ok(steps[k]);return;}}});
})();
