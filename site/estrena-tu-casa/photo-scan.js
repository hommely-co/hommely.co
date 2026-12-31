/* Move-In Kit: photo-first AI inventory. No manual count before scan. */
(function () {
  "use strict";
  const endpoint = "/api/move-in-scan";
  let current = null;
  const labels = {
    en: {
      scanning:"Looking at your photo and counting visible belongings…",
      pending:"Your photo is being prepared…",
      ready:"Here's what I can see",
      describe:"Review AI suggestions. Counts may be estimates when items overlap or are hidden.",
      save:"Add these items to my packing list",
      saved:"Items added to your inventory. You can assign boxes below.",
      retry:"Try another picture",
      noitems:"I couldn't confidently identify any items in this photo. Try a brighter, closer picture.",
      unavailable:"Automatic photo reading isn't activated on this preview yet. The secure AI service needs to be configured.",
      failed:"I couldn't analyze this photo. Please try another one.",
      name:"Item",qty:"Estimated quantity",confidence:"Estimate",tip:"Packing tip",
      uncertain:"Not visible / unknown",remove:"Remove",
      privacy:"This photo is sent securely to the configured AI service for analysis, only if you choose it. Images are not added to your inventory or saved as photo files.",
      tooLarge:"Choose a photo below 12 MB.",loading:"Reading photo…"
    },
    es: {
      scanning:"Analizando la foto y contando los objetos visibles…",
      pending:"Preparando tu fotografía…",
      ready:"Esto es lo que puedo ver",
      describe:"Revisa las sugerencias. Las cantidades pueden ser aproximadas si hay objetos ocultos.",
      save:"Agregar estos objetos a mi inventario",
      saved:"Objetos agregados. Ahora puedes asignar cajas.",
      retry:"Probar con otra foto",
      noitems:"No pude identificar objetos con confianza. Intenta una foto más iluminada y cercana.",
      unavailable:"El reconocimiento automático todavía no está activado en esta versión de prueba. Falta configurar el servicio seguro de IA.",
      failed:"No pude analizar esta foto. Prueba con otra.",
      name:"Objeto",qty:"Cantidad estimada",confidence:"Estimado",tip:"Cómo empacarlo",
      uncertain:"No visible / desconocido",remove:"Quitar",
      privacy:"Esta foto se envía de forma segura al servicio de IA configurado para analizarla. Las fotos no se guardan en tu inventario.",
      tooLarge:"Selecciona una foto de menos de 12 MB.",loading:"Analizando foto…"
    }
  };
  function t(){return document.documentElement.lang.toLowerCase().startsWith("es")?labels.es:labels.en}
  function escape(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
  function getArea(){
    const preview=document.getElementById("packPreview");
    if(!preview)return null;
    let area=document.getElementById("aiPhotoResult");
    if(!area){area=document.createElement("div");area.id="aiPhotoResult";area.setAttribute("aria-live","polite");area.style.cssText="margin-top:14px";preview.insertAdjacentElement("afterend",area)}
    return area;
  }
  function say(message){const el=getArea();if(el)el.innerHTML='<div style="padding:15px;border-radius:12px;background:#f4f1e5" role="status">'+escape(message)+'</div>'}
  function compress(file){
    return new Promise((resolve,reject)=>{
      const img=new Image();const url=URL.createObjectURL(file);
      img.onload=()=>{
        try {
          const max=1350,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
          const c=document.createElement("canvas");
          c.width=Math.max(1,Math.round(img.naturalWidth*scale));
          c.height=Math.max(1,Math.round(img.naturalHeight*scale));
          c.getContext("2d",{alpha:false}).drawImage(img,0,0,c.width,c.height);
          resolve(c.toDataURL("image/jpeg",0.78));
        }catch(e){reject(e)}finally{URL.revokeObjectURL(url)}
      };
      img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Image could not be read"))};
      img.src=url;
    });
  }
  async function analyze(file){
    current=null;
    if(!file||!file.type.startsWith("image/"))return;
    if(file.size>12*1024*1024){say(t().tooLarge);return}
    say(t().pending);
    try{
      const img=await compress(file);
      say(t().scanning);
      const res=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({image:img,language:document.documentElement.lang.toLowerCase().startsWith("es")?"es":"en"})});
      const result=await res.json().catch(()=>({}));
      if(!res.ok){say(result.error==="AI_SCAN_NOT_CONFIGURED"?t().unavailable:result.error||t().failed);return}
      if(!Array.isArray(result.items)||!result.items.length){say(t().noitems);return}
      current=result.items.map((it)=>({...it,quantity:Number(it.quantity)||0}));
      display();
    }catch(e){say(t().failed)}
  }
  function display(){
    if(!current)return;
    const area=getArea(),d=t();
    area.innerHTML='<div style="border:1px solid #cfcab8;background:#fffdf7;padding:16px;border-radius:16px">'
      +'<h3 style="margin:0 0 7px">'+escape(d.ready)+'</h3><p class="pack-msg">'+escape(d.describe)+'</p>'
      +'<div id="aiDetectedList">'+current.map((item,i)=>'<div class="pack-item" data-index="'+i+'"><div style="flex:1;min-width:0"><label class="pack-msg">'+escape(d.name)
      +'<input data-field="name" data-index="'+i+'" maxlength="100" value="'+escape(item.name)+'" style="width:100%;font:inherit;border:1px solid #d6cdbb;border-radius:8px;padding:8px"></label>'
      +'<small>'+escape(item.packingTip||"")+'</small></div><div style="min-width:75px;max-width:110px"><label class="pack-msg">'+escape(d.qty)
      +'<input data-field="quantity" data-index="'+i+'" type="number" min="0" max="500" value="'+(item.quantity||0)+'" style="width:100%;font:inherit;border:1px solid #d6cdbb;border-radius:8px;padding:8px"></label><small>'
      +escape(item.countConfidence==="visible"?"":item.countConfidence==="estimate"?d.confidence:d.uncertain)
      +'</small></div><button class="btn tiny warn" data-remove-index="'+i+'" type="button" aria-label="'+escape(d.remove)+'">×</button></div>').join("")
      +'</div><button type="button" id="addPhotoItems" class="btn" style="margin:16px 0 6px">'+escape(d.save)+'</button><p class="pack-msg">'+escape(d.privacy)+'</p></div>';
  }
  // Delegate to document because Packing screen is recreated after every interaction.
  document.addEventListener("change",function(e){
    if(e.target?.id==="packImage"){
      const file=e.target.files?.[0];
      if(file)analyze(file);
    }
    if(current&&e.target?.matches("#aiDetectedList [data-field]")){
      const idx=Number(e.target.dataset.index),field=e.target.dataset.field;
      if(!current[idx])return;
      if(field==="name")current[idx].name=e.target.value.trim();
      if(field==="quantity")current[idx].quantity=Math.max(0,Math.min(500,Math.round(Number(e.target.value)||0)));
    }
  });
  document.addEventListener("click",function(e){
    const rm=e.target.closest("[data-remove-index]");
    if(rm&&current){current.splice(Number(rm.dataset.removeIndex),1);display();return}
    if(e.target.closest("#addPhotoItems")&&current){
      let saved=0;
      const key="hommely-packing-v1";
      let state;
      try{state=JSON.parse(localStorage.getItem(key)||"null")}catch(e){}
      if(!state||!Array.isArray(state.items)){say(t().failed);return}
      const existing=Array.isArray(state.boxes)?state.boxes:[];
      current.forEach((it)=>{
        if(!it.name?.trim())return;
        state.items.push({
          id:"ai-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9),
          name:it.name.trim().slice(0,100),
          room:existing.length?existing[0].room:"kitchen",
          kind:it.category||"misc",
          quantity:Math.max(0,Math.min(500,Math.round(it.quantity||0))),
          countConfidence:it.countConfidence||"unknown",
          packingTip:String(it.packingTip||"").slice(0,220),
          fragile:!!it.fragile,packed:false,boxId:""
        });saved++;
      });
      try{localStorage.setItem(key,JSON.stringify(state))}catch(e){say(t().failed);return}
      current=null;
      const p=document.getElementById("packMenu");if(p)p.click();
      say(t().saved+" ("+saved+")");
      document.getElementById("packSearch")?.scrollIntoView({block:"center",behavior:"smooth"});
    }
  });
})();
