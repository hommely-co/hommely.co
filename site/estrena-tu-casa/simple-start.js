/* A simple front door to Estrena tu Casa. Preserves existing planner. */
(function(){
'use strict';
var en={home:'🏠 Start here',eyebrow:'ESTRENA TU CASA · MOVE-IN KIT',title:'Moving made simpler.',sub:'Choose one thing to do. We’ll help you from there.',scan:'Take a photo',scanSub:'Start your packing inventory',boxes:'My boxes',boxesSub:'Organize and find your things',plan:'Plan my move',planSub:'Set up rooms, dates and budget',other:'See all moving tools',disclosure:'Preview: photos are not automatically recognized by AI yet. Your progress stays on this device.'};
var es={home:'🏠 Empezar aquí',eyebrow:'ESTRENA TU CASA · MOVE-IN KIT',title:'Mudarte puede ser más fácil.',sub:'Elige qué quieres hacer. Te acompañamos paso a paso.',scan:'Tomar una foto',scanSub:'Comienza tu inventario de empaque',boxes:'Mis cajas',boxesSub:'Organiza y encuentra tus cosas',plan:'Planear mi mudanza',planSub:'Habitaciones, fechas y presupuesto',other:'Ver todas las herramientas',disclosure:'Vista previa: la IA todavía no reconoce objetos de fotos. Tus datos quedan en este dispositivo.'};
var side=document.querySelector('.side'),main=document.querySelector('main');if(!side||!main)return;
var homeButton=document.createElement('button');homeButton.type='button';homeButton.className='mk-home-nav';homeButton.dataset.tab='home';side.insertBefore(homeButton,side.firstChild);
var panel=document.createElement('section');panel.className='panel mk-home';panel.dataset.panel='home';main.insertBefore(panel,main.firstChild);
function current(){return document.documentElement.lang==='es'?es:en}
function paint(){var t=current();homeButton.textContent=t.home;panel.innerHTML='<div class="mk-home-header"><div class="eyebrow">'+t.eyebrow+'</div><h1>'+t.title+'</h1><p>'+t.sub+'</p></div><div class="mk-choices"><button type="button" class="mk-choice primary" data-action="scan"><span class="mk-emoji">📷</span><span><strong>'+t.scan+'</strong><small>'+t.scanSub+'</small></span></button><button type="button" class="mk-choice" data-action="boxes"><span class="mk-emoji">📦</span><span><strong>'+t.boxes+'</strong><small>'+t.boxesSub+'</small></span></button><button type="button" class="mk-choice" data-action="plan"><span class="mk-emoji">🏡</span><span><strong>'+t.plan+'</strong><small>'+t.planSub+'</small></span></button></div><p class="mk-footer">'+t.disclosure+'</p><div class="mk-secondary"><button type="button" data-action="all">'+t.other+'</button></div>'}
function home(){paint();document.querySelectorAll('[data-panel]').forEach(function(p){p.hidden=p!==panel});document.querySelectorAll('.side [data-tab]').forEach(function(b){b.removeAttribute('aria-current')});homeButton.setAttribute('aria-current','page');}
homeButton.onclick=home;
panel.addEventListener('click',function(e){var button=e.target.closest('[data-action]');if(!button)return;var which=button.dataset.action;
if(which==='scan'||which==='boxes'){var p=document.getElementById('packMenu');if(p){p.click();setTimeout(function(){var focus=which==='scan'?'#packImage':'#packBoxForm';var el=document.querySelector(focus);if(el)el.scrollIntoView({behavior:'smooth',block:'start'})},50)}}
else if(which==='plan'){var b=side.querySelector('[data-tab="setup"]');if(b)b.click();}
else if(which==='all'){var b=side.querySelector('[data-tab="plan"]');if(b)b.click()}
});
var language=document.getElementById('lang');if(language)language.addEventListener('click',function(){setTimeout(function(){if(!panel.hidden)paint();else homeButton.textContent=current().home},0)});
home();
})();