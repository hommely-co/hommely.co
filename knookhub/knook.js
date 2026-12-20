(function(){
var f=document.getElementById('reqform');
var q=new URLSearchParams(location.search);
var map={organizing:'cleaning',seasonal:'other',dogs:'other',beauty:'other',moving:'other'};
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
