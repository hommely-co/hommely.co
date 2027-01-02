#!/usr/bin/env python3
"""Build the Knook Hub static site (hommelyhub.com) into the folder given as argv[1].

Knook Hub is the action tool inside Home Passport (hommely.co/passport):
maintenance, warranties, claims, repairs, parts and replacement for the
things a person owns. hommelyhub.com explains it and sends people to
Home Passport. It is not a contractor marketplace any more: the old
request and provider pages redirect to the home page.

English is the main language at /, Spanish lives under /es/.
"""
import os, sys, json, html

OUT = sys.argv[1]
SITE = "https://hommelyhub.com"
WA_NUM = "19059369958"  # phone/WhatsApp published on the old site's terms page
YEAR = 2027
PASSPORT = {"en": "https://hommely.co/passport/", "es": "https://hommely.co/pasaporte"}

# The six Knook Hub actions, with the same names the Home Passport item page uses.
ACTIONS = [
    ("receipt",
     "Find receipt", "Upload the receipt, or search your email for it with your permission where that's available. You choose the right purchase before it's linked.",
     "Buscar recibo", "Sube el recibo o búscalo en tu correo con tu permiso, donde esté disponible. Tú eliges la compra correcta antes de enlazarla.",
     '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6"/><path d="M9 12h6"/>'),
    ("protection",
     "View protection", "Keep manufacturer warranties, store protection plans and insurance side by side. Dates appear only when a document supports them; otherwise it says Needs confirmation.",
     "Ver protección", "Guarda garantías del fabricante, planes de protección de la tienda y seguros juntos. Las fechas aparecen solo si un documento las respalda; si no, dice Falta confirmar.",
     '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
    ("maintenance",
     "Maintenance", "One-time and recurring tasks with reminders. Nook can suggest tasks from a manual you upload, and you confirm the schedule.",
     "Mantenimiento", "Tareas de una vez o periódicas, con recordatorios. Nook puede sugerir tareas a partir de un manual que subas, y tú confirmas el calendario.",
     '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/>'),
    ("call",
     "Who to call", "Keep the support line, installer or repair shop for each item, with call and website buttons and the date you last checked the number.",
     "A quién llamar", "Guarda la línea de soporte, el instalador o el taller de cada artículo, con botones para llamar y abrir la web, y la fecha en que revisaste el número.",
     '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),
    ("claim",
     "Prepare claim", "Put together a factual warranty or home insurance claim: timeline, amounts, attachments and what's still missing, as a PDF and ZIP you review and send yourself.",
     "Preparar reclamo", "Arma un reclamo de garantía o de seguro del hogar con datos reales: cronología, montos, adjuntos y lo que aún falta, en PDF y ZIP que revisas y envías tú.",
     '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>'),
    ("repair",
     "Repair or replace", "Compare repair and replacement, keeping quotes apart from estimates. Record a replacement and the old item keeps its full history.",
     "Reparar o reemplazar", "Compara reparar y reemplazar, con cotizaciones separadas de estimaciones. Registra un reemplazo y el artículo anterior conserva todo su historial.",
     '<path d="M14 6l4 4"/><path d="M3 21l9-9"/><path d="M13 3l8 8-3 3-8-8z"/>'),
]

T = {
 "es": {
  "lang": "es", "prefix": "/es", "other_label": "English",
  "nav": [("#acciones", "Qué hace Nook"), ("#como", "Cómo funciona")], "nav_pp": "Home Passport",
  "home_title": "Knook Hub | Todo lo que tienes, organizado y protegido",
  "home_desc": "Home Passport guarda tus pertenencias, compras, propiedades y pólizas de seguro en un solo lugar privado. Knook Hub, su herramienta de acción, te ayuda con mantenimiento, garantías, reclamos, reparaciones, repuestos y reemplazos.",
  "eyebrow": "Parte de Home Passport de Hommely",
  "h1": "Todo lo que tienes, organizado y protegido.",
  "lead": "Nook te ayuda con garantías, reclamos, reparaciones y cuidado. Home Passport guarda tus pertenencias, compras, propiedades y pólizas de seguro en un solo lugar privado, y Knook Hub es donde actúas sobre ellas: mantenimiento, reclamos de garantía y de seguro, reparaciones, repuestos y reemplazos.",
  "open": "Abrir Home Passport", "see": "Ver qué hace Nook",
  "trust": ["Empieza con una foto", "Tú confirmas antes de guardar", "En español e inglés"],
  "act_id": "acciones", "act_eyebrow": "En cada artículo", "act_h2": "¿Qué necesitas hacer?",
  "act_cta": "Abrir en Home Passport",
  "how_id": "como", "how_eyebrow": "Cómo funciona", "how_h2": "Una foto y listo",
  "how": [("Toma una foto o sube un archivo", "La foto del producto, el recibo, la tarjeta de garantía, el manual, la póliza o un PDF."),
          ("Revisa lo que encontró Nook", "Nook sugiere solo lo que se ve en tus archivos y marca lo que no es seguro. Lo que no sepas lo puedes dejar para después."),
          ("Guárdalo en privado", "El registro queda en tu cuenta de Hommely y las acciones de Knook Hub aparecen en él.")],
  "band_eyebrow": "Home Passport", "band_h2": "Todo lo importante, en un solo lugar",
  "band_p": "Pertenencias, compras, propiedades en uno o varios países, habitaciones y pólizas de seguro. Knook Hub es la parte que te ayuda a actuar cuando algo pasa.",
  "band_list": ["Televisores, computadoras, electrodomésticos, muebles, joyas, bicicletas, herramientas y recuerdos", "Recibos, garantías, manuales e historial de reparaciones", "Recordatorios de garantías, renovaciones y mantenimiento", "No necesitas recibo, número de serie ni valor para empezar"],
  "cast_eyebrow": "La bandada", "cast_h2": "Conoce a quienes te ayudan",
  "cast": [("nook", "Nook", "Una casita con alas. Abre cada artículo y te muestra qué hacer."),
           ("pip", "Pip", "Te da la bienvenida y te acompaña con tus primeras cosas."),
           ("flit", "Flit", "Siempre en movimiento: lleva tus recordatorios a tiempo."),
           ("spark", "Spark", "Sale a celebrar cuando tu reclamo está listo o un arreglo queda bien.")],
  "safe_eyebrow": "Sin letra pequeña", "safe_h2": "Lo que Knook Hub hace y no hace",
  "safe": [("Tú decides", "Nook nunca envía un reclamo, manda un correo ni compra nada por ti. Tú revisas cada paquete y lo envías."),
           ("Nada inventado", "Números de serie, fechas de compra, precios, garantías y condiciones de pólizas salen de tus documentos o de ti. Si algo no está documentado, queda marcado para confirmar."),
           ("Privado", "Tus registros están ligados a tu cuenta y tus archivos se guardan cifrados en los servidores de Hommely, no en páginas públicas ni en tu navegador.")],
  "faq_h2": "Preguntas frecuentes",
  "faq": [("¿Todavía puedo pedir un maestro aquí?", "No. Knook Hub ya no recibe pedidos de maestros ni registros de proveedores. Si nos enviaste un pedido o una solicitud antes, no se perdió: escríbenos por WhatsApp al (905) 936-9958 si necesitas algo."),
          ("¿Tengo que descargar una app?", "No. Home Passport funciona en el navegador del celular o la computadora. Si quieres, añádelo a tu pantalla de inicio."),
          ("¿Home Passport me dice si estoy cubierto?", "No. Organiza tus garantías y pólizas, enlaza cada resumen con su documento y señala lo que no es seguro. Solo la aseguradora o quien da la garantía decide la cobertura."),
          ("¿Knook Hub es parte de Hommely?", "Sí. Knook Hub es la herramienta de acción dentro de Home Passport de Hommely. Homfetti, la app de celebraciones de Hommely, es aparte.")],
  "final_h2": "Empieza tu Home Passport",
  "final_p": "Agrega una cosa hoy. Nook estará ahí cuando la necesites.",
  "foot_about": "Knook Hub es parte de Hommely.",
  "foot_terms": ("/es/terminos", "Términos y privacidad"), "foot_shop": "Productos para el hogar en hommely.co",
  "foot_wa": "WhatsApp", "home_link": "Volver al inicio",
  "nf_title": "Página no encontrada | Knook Hub", "nf_h1": "Hmm, esta página no está.",
  "nf_p": "Pip buscó por todas partes. Vuelve al inicio o abre Home Passport.",
  "terms_title": "Términos y privacidad | Knook Hub", "terms_h1": "Términos y privacidad",
  "terms": [
    ("Qué es Knook Hub", "Knook Hub es la parte de acción de Home Passport, una herramienta privada de Hommely para llevar el registro de pertenencias, compras, propiedades y seguros. Este sitio lo explica; los registros se guardan en Home Passport, en hommely.co/passport. Hommely es un negocio con sede en Loretto, Ontario."),
    ("Ya no es un directorio de maestros", "Knook Hub ya no conecta clientes con maestros ni recibe solicitudes de proveedores. Los pedidos y solicitudes enviados antes de enero de 2027 se guardan en privado y solo se usan para responderte. Puedes pedirnos que borremos los tuyos en cualquier momento."),
    ("Reclamos y cobertura", "Los paquetes de reclamo son borradores para que tú los revises. Hommely no envía reclamos, no decide coberturas y no reemplaza ningún formulario que pida tu aseguradora o quien da la garantía."),
    ("Tu información", "Home Passport guarda lo que tú agregas: archivos, los datos que confirmas y los recordatorios que programas. No vendemos tu información. Puedes descargar o borrar todos tus datos desde Home Passport."),
    ("Contacto", "Teléfono o WhatsApp: (905) 936-9958."),
  ],
  "terms_updated": "Última actualización: enero de 2027.",
 },
 "en": {
  "lang": "en", "prefix": "", "other_label": "Español",
  "nav": [("#actions", "What Nook does"), ("#how", "How it works")], "nav_pp": "Home Passport",
  "home_title": "Knook Hub | Everything you own, organized and protected",
  "home_desc": "Home Passport keeps your belongings, purchases, properties and insurance policies in one private place. Knook Hub, its action tool, helps with maintenance, warranties, claims, repairs, parts and replacement.",
  "eyebrow": "Part of Home Passport by Hommely",
  "h1": "Everything you own, organized and protected.",
  "lead": "Nook helps with warranties, claims, repairs and care. Home Passport keeps your belongings, purchases, properties and insurance policies in one private place, and Knook Hub is where you act on them: maintenance, warranty and insurance claims, repairs, parts and replacement.",
  "open": "Open Home Passport", "see": "See what Nook does",
  "trust": ["Start with a photo", "You confirm before anything is saved", "English and Spanish"],
  "act_id": "actions", "act_eyebrow": "On every item", "act_h2": "What do you need to do?",
  "act_cta": "Open in Home Passport",
  "how_id": "how", "how_eyebrow": "How it works", "how_h2": "One photo and you're started",
  "how": [("Take a photo or upload a file", "A product photo, receipt, warranty card, manual, insurance policy or PDF."),
          ("Check what Nook found", "Nook suggests only what it can see in your files and flags anything uncertain. Skip what you don't know and add it later."),
          ("Save it privately", "The record is saved to your Hommely account, and Knook Hub's actions appear on it.")],
  "band_eyebrow": "Home Passport", "band_h2": "Everything important, in one place",
  "band_p": "Belongings, purchases, properties in one country or several, rooms and insurance policies. Knook Hub is the part that helps you act when something happens.",
  "band_list": ["TVs, computers, appliances, furniture, jewellery, bicycles, tools and keepsakes", "Receipts, warranties, manuals and repair history", "Reminders for warranties, renewals and maintenance", "No receipt, serial number or value needed to start"],
  "cast_eyebrow": "The flock", "cast_h2": "Meet the birds who help you",
  "cast": [("nook", "Nook", "A little house with wings. Opens every item and shows you what to do next."),
           ("pip", "Pip", "Welcomes you and helps you add your first things."),
           ("flit", "Flit", "Always on the move: keeps your reminders flying on time."),
           ("spark", "Spark", "Comes out to celebrate when a claim is ready or a fix is done.")],
  "safe_eyebrow": "No fine print", "safe_h2": "What Knook Hub will and won't do",
  "safe": [("You stay in charge", "Nook never submits a claim, sends an email or buys anything for you. You review every package and send it yourself."),
           ("Nothing made up", "Serial numbers, purchase dates, prices, warranty periods and policy terms come from your documents or from you. If something isn't documented, it's marked as needing confirmation."),
           ("Private", "Records are tied to your account and files are stored encrypted on Hommely's servers, not on public pages or in your browser.")],
  "faq_h2": "Questions people ask",
  "faq": [("Can I still book a contractor here?", "No. Knook Hub no longer takes contractor requests or provider sign-ups. If you sent us a request or application before, it hasn't been lost: message us on WhatsApp at (905) 936-9958 if you need anything."),
          ("Do I need to download an app?", "No. Home Passport works in your browser on a phone or computer. You can add it to your home screen if you like."),
          ("Will Home Passport tell me if I'm covered?", "No. It organizes your warranties and policies, links every summary to its source document and points out what's uncertain. Only the insurer or warranty provider decides coverage."),
          ("Is Knook Hub part of Hommely?", "Yes. Knook Hub is the action tool inside Hommely's Home Passport. Homfetti, Hommely's celebration app, is separate.")],
  "final_h2": "Start your Home Passport",
  "final_p": "Add one thing today. Nook will be there when you need it.",
  "foot_about": "Knook Hub is part of Hommely.",
  "foot_terms": ("/terms", "Terms and privacy"), "foot_shop": "Shop home finds at hommely.co",
  "foot_wa": "WhatsApp", "home_link": "Back to home",
  "nf_title": "Page not found | Knook Hub", "nf_h1": "Hmm, this page isn't here.",
  "nf_p": "Pip looked everywhere. Go back home or open Home Passport.",
  "terms_title": "Terms and privacy | Knook Hub", "terms_h1": "Terms and privacy",
  "terms": [
    ("What Knook Hub is", "Knook Hub is the action part of Home Passport, a private tool by Hommely for keeping records of belongings, purchases, properties and insurance. This site explains it; the records themselves are kept in Home Passport at hommely.co/passport. Hommely is a business based in Loretto, Ontario."),
    ("No longer a contractor directory", "Knook Hub no longer connects customers with contractors or accepts provider applications. Requests and applications sent before January 2027 are kept privately and used only to reply to you. You can ask us to delete yours at any time."),
    ("Claims and coverage", "Claim packages are drafts for you to review. Hommely doesn't submit claims, decide coverage, or replace any form your insurer or warranty provider requires."),
    ("Your information", "Home Passport keeps what you add: files, the details you confirm and the reminders you set. We never sell your information. You can download or delete all your data from Home Passport."),
    ("Contact", "Phone or WhatsApp: (905) 936-9958."),
  ],
  "terms_updated": "Last updated: January 2027.",
 },
}

e = html.escape

CSS = """
:root{--cream:#FBF6EE;--card:#FFFFFF;--ink:#2B2A33;--muted:#55535F;--line:#E9E1D3;--teal:#2A9D8F;--teal-d:#1C6B62;--teal-soft:#DDF2EE;--coral:#B8432B;--coral-d:#93331F;--sun:#F6C453;--sun-soft:#FFF3CF;--plum:#6E53A6;--plum-soft:#EEE8F7;--display:'Fredoka',ui-rounded,system-ui,sans-serif;--body:'Nunito',system-ui,-apple-system,'Segoe UI',sans-serif}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--cream);color:var(--ink);font-family:var(--body);font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased}
img{max-width:100%;display:block}a{color:var(--teal-d)}a:hover{color:var(--ink)}
h1,h2,h3{font-family:var(--display);font-weight:600;line-height:1.1;margin:0;text-wrap:balance}
h1{font-size:clamp(2.2rem,5.4vw,3.8rem)}h2{font-size:clamp(1.8rem,3.8vw,2.6rem)}h3{font-size:1.3rem}p{margin:0}
.wrap{max-width:1160px;margin:0 auto;padding-inline:clamp(18px,4vw,32px)}
.skip{position:absolute;left:-999px;top:8px;background:var(--ink);color:#fff;padding:10px 16px;border-radius:10px;z-index:20}.skip:focus{left:12px}
:focus-visible{outline:3px solid var(--coral);outline-offset:3px}
.top{position:sticky;top:0;z-index:10;background:rgba(251,246,238,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.top .wrap{display:flex;align-items:center;gap:16px;min-height:72px;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink)}
.logo img{width:46px;height:46px}.logo b{font-family:var(--display);font-weight:600;font-size:1.45rem;letter-spacing:-.01em}
.nav{display:flex;gap:4px;margin-left:auto;flex-wrap:wrap;align-items:center}
.nav a{text-decoration:none;color:var(--ink);font-weight:700;font-size:.95rem;padding:10px 14px;border-radius:999px;min-height:44px;display:inline-flex;align-items:center}
.nav a:hover{background:var(--teal-soft)}.nav a.lang{border:2px solid var(--line)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 26px;border-radius:999px;font:700 1.02rem var(--body);text-decoration:none;border:2px solid transparent;cursor:pointer;transition:transform .15s ease,background .15s ease}
.btn:hover{transform:translateY(-2px)}
.btn.need{background:var(--coral);color:#fff}.btn.need:hover{background:var(--coral-d);color:#fff}
.btn.am{background:var(--teal-d);color:#fff}.btn.am:hover{background:#14524B;color:#fff}
.btn.ghost{background:#fff;color:var(--ink);border-color:var(--ink)}.btn.ghost:hover{background:var(--ink);color:#fff}
.hero{padding-block:clamp(36px,6vw,72px) clamp(40px,6vw,80px)}
.hero .wrap{display:grid;grid-template-columns:1.1fr .9fr;gap:clamp(24px,4vw,56px);align-items:center}
.eyebrow{display:inline-block;font-weight:800;font-size:.8rem;letter-spacing:.12em;text-transform:uppercase;color:var(--teal-d)}
.hero p.lead{font-size:1.15rem;color:var(--muted);margin-top:18px;max-width:52ch}
.ctas{display:flex;gap:14px;flex-wrap:wrap;margin-top:28px}
.ctas .btn{min-height:60px;font-size:1.1rem;padding:0 30px}
.ticks{display:flex;gap:10px 20px;flex-wrap:wrap;margin:22px 0 0;padding:0;list-style:none;font-weight:700;font-size:.95rem}
.ticks li{display:flex;align-items:center;gap:8px}.ticks svg{flex:none;color:var(--teal)}
.stage{position:relative;aspect-ratio:1/1;max-width:460px;width:100%;justify-self:center;border-radius:40px;background:radial-gradient(circle at 50% 42%,#FFFFFF 0,#FFF3CF 55%,#F7E3B4 100%);border:1px solid var(--line)}
.stage .main{position:absolute;inset:8% 10% 10% 10%;width:80%;height:auto;animation:float 4.5s ease-in-out infinite}
.stage .side{position:absolute;width:30%;height:auto}
.stage .s1{left:-6%;top:6%;animation:drift 6s ease-in-out infinite}.stage .s2{right:-6%;bottom:2%}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes drift{0%,100%{transform:translate(0,0) rotate(-4deg)}50%{transform:translate(8px,-6px) rotate(3deg)}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.stage .main,.stage .s1{animation:none}.btn,.btn:hover{transition:none;transform:none}}
.section{padding-block:clamp(48px,7vw,88px)}.section.alt{background:#fff;border-block:1px solid var(--line)}
.head{display:grid;gap:8px;margin-bottom:30px;max-width:60ch}
.svc{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px}
.svc a{display:flex;flex-direction:column;gap:8px;padding:22px;border-radius:24px;background:#fff;border:2px solid var(--line);text-decoration:none;color:var(--ink);min-height:44px}
.section.alt .svc a{background:var(--cream)}
.svc a:hover{border-color:var(--teal)}.svc .ic{width:52px;height:52px;border-radius:16px;background:var(--teal-soft);color:var(--teal-d);display:grid;place-items:center}
.svc .ic svg{width:28px;height:28px}.svc p{color:var(--muted);font-size:.96rem}.svc span.go{margin-top:auto;font-weight:800;color:var(--coral)}
.how{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;counter-reset:s;padding:0;margin:0;list-style:none}
.how li{background:#fff;border:1px solid var(--line);border-radius:24px;padding:24px;display:grid;gap:8px}
.how li::before{counter-increment:s;content:counter(s);font-family:var(--display);font-weight:600;font-size:1.3rem;width:44px;height:44px;border-radius:50%;background:var(--sun);display:grid;place-items:center}
.how p{color:var(--muted)}
.howwrap{display:grid;grid-template-columns:1fr 200px;gap:28px;align-items:center}
.howwrap img{width:200px}
.fund{background:var(--teal-d);color:#fff;border-radius:36px;padding:clamp(26px,5vw,52px);display:grid;grid-template-columns:1fr 240px;gap:30px;align-items:center}
.fund .eyebrow{color:var(--sun)}.fund p{margin-top:12px;opacity:.95;max-width:56ch}
.fund ul{margin:18px 0 0;padding:0;list-style:none;display:grid;gap:10px;font-weight:700}
.fund li{display:flex;gap:10px;align-items:flex-start}.fund li svg{flex:none;margin-top:3px;color:var(--sun)}
.fund .ctas .btn.ghost{border-color:#fff;background:transparent;color:#fff}.fund .ctas .btn.ghost:hover{background:#fff;color:var(--teal-d)}
.fund .btn.sun{background:var(--sun);color:var(--ink)}.fund .btn.sun:hover{background:#FFD873;color:var(--ink)}
.cast{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.cast figure{margin:0;background:#fff;border:1px solid var(--line);border-radius:24px;padding:18px;text-align:center;display:grid;gap:6px;justify-items:center}
.section.alt .cast figure{background:var(--cream)}
.cast img{width:140px;height:140px}.cast figcaption{display:grid;gap:4px}.cast p{color:var(--muted);font-size:.95rem}
.safe{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.safe div{border-radius:24px;padding:24px;background:var(--plum-soft)}.safe div:nth-child(2){background:var(--sun-soft)}.safe div:nth-child(3){background:var(--teal-soft)}
.safe p{margin-top:8px;color:var(--muted)}
.faq{display:grid;gap:12px;max-width:820px}
.faq details{background:#fff;border:1px solid var(--line);border-radius:18px;padding:0 20px}
.faq summary{cursor:pointer;font-weight:800;padding:18px 0;min-height:44px;list-style:none;display:flex;justify-content:space-between;gap:12px}
.faq summary::-webkit-details-marker{display:none}.faq summary::after{content:"+";font-family:var(--display);font-size:1.4rem;line-height:1}
.faq details[open] summary::after{content:"–"}.faq details p{padding-bottom:18px;color:var(--muted)}
.notice{background:var(--sun-soft);border:2px solid var(--sun);border-radius:18px;padding:14px 18px;margin-top:22px;font-weight:700;max-width:60ch}.notice a{font-weight:800}
.final{text-align:center;display:grid;justify-items:center;gap:12px}.final img{width:150px}.final .ctas{justify-content:center}
footer{background:var(--ink);color:#E9E6EF;padding-block:34px;font-size:.95rem}
footer .wrap{display:flex;gap:16px 28px;flex-wrap:wrap;align-items:center;justify-content:space-between}
footer a{color:#fff;font-weight:700}footer nav{display:flex;gap:8px 20px;flex-wrap:wrap}
.page{padding-block:clamp(32px,5vw,64px)}
.note{color:var(--muted);font-size:.92rem}
.done{text-align:center;display:grid;gap:16px;justify-items:center;max-width:640px;margin:0 auto}
.done img{width:220px}.done p{color:var(--muted);font-size:1.1rem}
.terms{max-width:72ch}.terms h2{font-size:1.5rem;margin-top:30px}.terms p{margin-top:8px}
@media (max-width:900px){.hero .wrap,.fund,.howwrap{grid-template-columns:1fr}.stage{max-width:340px}.fund img,.howwrap img{width:160px;justify-self:center}.cast{grid-template-columns:repeat(2,1fr)}.how,.safe{grid-template-columns:1fr}}
@media (max-width:520px){.ctas .btn{width:100%}.nav{margin-left:0;width:100%}.nav a{padding:8px 10px;font-size:.9rem}.cast img{width:110px;height:110px}}
"""


CHECK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'


def icon(paths):
    return ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>')


# Spanish path -> English path
PAIRS = {"/es/": "/", "/es/terminos": "/terms"}
PAIRS_REV = {v: k for k, v in PAIRS.items()}


def other_path(L, path):
    if L["lang"] == "es":
        return PAIRS.get(path, "/")
    return PAIRS_REV.get(path, "/es/")


def head(L, title, desc, path, noindex=False):
    canon = SITE + path
    pair = (path, PAIRS.get(path)) if L["lang"] == "es" else (PAIRS_REV.get(path), path)
    alts = ""
    if pair[0] and pair[1] and not noindex:
        alts = (f'<link rel="alternate" hreflang="es" href="{SITE}{pair[0]}">\n'
                f'<link rel="alternate" hreflang="en" href="{SITE}{pair[1]}">\n'
                f'<link rel="alternate" hreflang="x-default" href="{SITE}{pair[1]}">')
    ld = {"@context": "https://schema.org", "@type": "Organization", "name": "Knook Hub",
          "url": SITE + "/", "logo": SITE + "/icon-512.png",
          "parentOrganization": {"@type": "Organization", "name": "Hommely", "url": "https://hommely.co/"}}
    return f"""<!doctype html>
<html lang="{L['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{'<meta name="robots" content="noindex">' if noindex else ''}
{"" if noindex else f'<link rel="canonical" href="{canon}">'}
{alts}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Knook Hub">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{SITE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1C6B62">
<meta name="apple-mobile-web-app-title" content="Knook Hub">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Nunito:wght@400;600;700;800&display=swap">
<link rel="stylesheet" href="/knook.css">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
<a class="skip" href="#main">{'Saltar al contenido' if L['lang']=='es' else 'Skip to content'}</a>
"""


def topbar(L, home=True, path="/"):
    p = L["prefix"]
    links = []
    for href, label in L["nav"]:
        if not home:
            href = (p or "") + "/" + href
        links.append(f'<a href="{href}">{e(label)}</a>')
    links.append(f'<a href="{PASSPORT[L["lang"]]}">{e(L["nav_pp"])}</a>')
    other = other_path(L, path)
    ol = "en" if L["lang"] == "es" else "es"
    links.append(f'<a class="lang" href="{other}" hreflang="{ol}" lang="{ol}">{L["other_label"]}</a>')
    return f"""<header class="top"><div class="wrap">
<a class="logo" href="{p or ''}/"><img src="/img/nook.svg" alt="" width="46" height="46"><b>Knook Hub</b></a>
<nav class="nav" aria-label="{'Principal' if L['lang']=='es' else 'Main'}">{''.join(links)}</nav>
</div></header>
"""


def footer(L):
    t_href, t_label = L["foot_terms"]
    return f"""<footer><div class="wrap">
<p>© {YEAR} Knook Hub · {e(L['foot_about'])}</p>
<nav aria-label="{'Pie de página' if L['lang']=='es' else 'Footer'}"><a href="{PASSPORT[L['lang']]}">Home Passport</a><a href="{t_href}">{e(t_label)}</a><a href="https://wa.me/{WA_NUM}">{L['foot_wa']}</a><a href="https://hommely.co/">{e(L['foot_shop'])}</a></nav>
</div></footer>
</body>
</html>
"""


def home(L):
    p = L["prefix"]
    pp = PASSPORT[L["lang"]]
    es = L["lang"] == "es"
    ticks = "".join(f"<li>{CHECK}{e(t)}</li>" for t in L["trust"])
    acts = []
    for key, en_n, en_d, es_n, es_d, paths in ACTIONS:
        n, d = (es_n, es_d) if es else (en_n, en_d)
        acts.append(f'<a href="{pp}"><span class="ic">{icon(paths)}</span><h3>{e(n)}</h3><p>{e(d)}</p><span class="go">{e(L["act_cta"])} →</span></a>')
    how = "".join(f"<li><h3>{e(a)}</h3><p>{e(b)}</p></li>" for a, b in L["how"])
    band = "".join(f"<li>{CHECK}<span>{e(x)}</span></li>" for x in L["band_list"])
    cast = "".join(f'<figure><img src="/img/{k}.svg" alt="{e(n)}" width="140" height="140" loading="lazy"><figcaption><h3>{e(n)}</h3><p>{e(d)}</p></figcaption></figure>' for k, n, d in L["cast"])
    safe = "".join(f"<div><h3>{e(a)}</h3><p>{e(b)}</p></div>" for a, b in L["safe"])
    faq = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in L["faq"])
    body = f"""{topbar(L, True, (p or '') + '/')}
<main id="main">
<section class="hero"><div class="wrap">
<div>
<span class="eyebrow">{e(L['eyebrow'])}</span>
<h1 style="margin-top:12px">{e(L['h1'])}</h1>
<p class="lead">{e(L['lead'])}</p>
<div class="ctas"><a class="btn need" href="{pp}">{e(L['open'])}</a><a class="btn am" href="#{L['act_id']}">{e(L['see'])}</a></div>
<ul class="ticks">{ticks}</ul>
</div>
<div class="stage" aria-hidden="true">
<img class="side s1" src="/img/flit.svg" alt="" width="140" height="140">
<img class="main" src="/img/nook.svg" alt="" width="360" height="360">
<img class="side s2" src="/img/pip-hello.svg" alt="" width="140" height="140">
</div>
</div></section>

<section class="section alt" id="{L['act_id']}"><div class="wrap">
<div class="head"><span class="eyebrow">{e(L['act_eyebrow'])}</span><h2>{e(L['act_h2'])}</h2></div>
<div class="svc">{''.join(acts)}</div>
</div></section>

<section class="section" id="{L['how_id']}"><div class="wrap">
<div class="head"><span class="eyebrow">{e(L['how_eyebrow'])}</span><h2>{e(L['how_h2'])}</h2></div>
<div class="howwrap"><ol class="how">{how}</ol><img src="/img/flit.svg" alt="" width="200" height="200" loading="lazy"></div>
</div></section>

<section class="section" style="padding-top:0"><div class="wrap">
<div class="fund">
<div>
<span class="eyebrow">{e(L['band_eyebrow'])}</span>
<h2 style="margin-top:8px">{e(L['band_h2'])}</h2>
<p>{e(L['band_p'])}</p>
<ul>{band}</ul>
<div class="ctas"><a class="btn sun" href="{pp}">{e(L['open'])}</a></div>
</div>
<img src="/img/spark.svg" alt="" width="240" height="240" loading="lazy">
</div>
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><span class="eyebrow">{e(L['safe_eyebrow'])}</span><h2>{e(L['safe_h2'])}</h2></div>
<div class="safe">{safe}</div>
</div></section>

<section class="section"><div class="wrap">
<div class="head"><span class="eyebrow">{e(L['cast_eyebrow'])}</span><h2>{e(L['cast_h2'])}</h2></div>
<div class="cast">{cast}</div>
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><h2>{e(L['faq_h2'])}</h2></div>
<div class="faq">{faq}</div>
</div></section>

<section class="section"><div class="wrap final">
<img src="/img/pip-yay.svg" alt="" width="150" height="150" loading="lazy">
<h2>{e(L['final_h2'])}</h2>
<p class="note" style="font-size:1.1rem">{e(L['final_p'])}</p>
<div class="ctas"><a class="btn need" href="{pp}">{e(L['open'])}</a></div>
</div></section>
</main>
"""
    return head(L, L["home_title"], L["home_desc"], (p or "") + "/") + body + footer(L)


def simple(L, title, h1, para, img, path):
    p = L["prefix"]
    btns = (f'<div class="ctas" style="justify-content:center"><a class="btn ghost" href="{p}/">{e(L["home_link"])}</a>'
            f'<a class="btn need" href="{PASSPORT[L["lang"]]}">{e(L["open"])}</a></div>')
    body = f"""{topbar(L, False, path)}
<main id="main" class="page"><div class="wrap done">
<img src="/img/{img}.svg" alt="" width="220" height="220">
<h1>{e(h1)}</h1>
<p>{e(para)}</p>
{btns}
</div></main>
"""
    return head(L, title, para, path, noindex=True) + body + footer(L)


def terms_page(L):
    path = L["foot_terms"][0]
    secs = "".join(f"<h2>{e(h)}</h2><p>{e(t)}</p>" for h, t in L["terms"])
    body = f"""{topbar(L, False, path)}
<main id="main" class="page"><div class="wrap terms">
<h1>{e(L['terms_h1'])}</h1>
{secs}
<p class="note" style="margin-top:30px">{e(L['terms_updated'])}</p>
</div></main>
"""
    return head(L, L["terms_title"], L["terms"][0][1], path) + body + footer(L)


def w(rel, text):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)


# Pages from the contractor version of the site. Their URLs redirect (see _redirects).
OLD_PAGES = ["request.html", "pros.html", "thanks.html", "thanks-contractor.html", "knook.js",
             "es/request.html", "es/pros.html", "es/gracias.html", "es/gracias-maestro.html"]


def main():
    es, en = T["es"], T["en"]
    for rel in OLD_PAGES:
        if os.path.exists(os.path.join(OUT, rel)):
            os.remove(os.path.join(OUT, rel))
    w("knook.css", CSS.strip() + "\n")
    w("index.html", home(en))
    w("es/index.html", home(es))
    w("404.html", simple(en, en["nf_title"], en["nf_h1"], en["nf_p"], "pip-hmm", "/404"))
    w("terms.html", terms_page(en))
    w("es/terminos.html", terms_page(es))
    w("manifest.webmanifest", json.dumps({
        "name": "Knook Hub", "short_name": "Knook Hub", "lang": "en", "start_url": "/",
        "display": "standalone", "background_color": "#FBF6EE", "theme_color": "#1C6B62",
        "description": en["home_desc"],
        "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                  {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                  {"src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]},
        ensure_ascii=False, indent=2) + "\n")
    w("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: {SITE}/sitemap.xml\n")
    urls = ["/", "/terms", "/es/", "/es/terminos"]
    w("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      "".join(f"  <url><loc>{SITE}{u}</loc><lastmod>2027-01-01</lastmod></url>\n" for u in urls) + "</urlset>\n")
    w("_redirects", "\n".join([
        "# Knook Hub is no longer a contractor marketplace: old request and provider pages go to the home page",
        "/request              /                 301!",
        "/pros                 /                 301!",
        "/thanks               /                 301!",
        "/thanks-contractor    /                 301!",
        "/es/request           /es/              301!",
        "/es/pros              /es/              301!",
        "/es/gracias           /es/              301!",
        "/es/gracias-maestro   /es/              301!",
        "# English is the main language; old /en/ and Spanish root paths move here",
        "/en                   /                 301!",
        "/en/                  /                 301!",
        "/en/terms             /terms            301!",
        "/en/*                 /                 301",
        "/terminos             /es/terminos      301!",
        "/gracias              /es/              301!",
        "/gracias-maestro      /es/              301!",
        "/es/terms             /es/terminos      301!",
        "/homzy-logo-128.png   /icon-192.png     301",
    ]) + "\n")


if __name__ == "__main__":
    main()
