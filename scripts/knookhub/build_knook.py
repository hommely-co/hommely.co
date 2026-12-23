#!/usr/bin/env python3
"""Build the Knook Hub static site into the folder given as argv[1].

English is the main language at /, Spanish lives under /es/.
Forms keep the Netlify form names used by the old Homzy site
(service-request, pro-application) so submissions keep landing
in the same Netlify form inbox.
"""
import os, sys, json, html

OUT = sys.argv[1]
SITE = "https://hommelyhub.com"
WA_NUM = "19059369958"  # phone/WhatsApp published on the old site's terms page
YEAR = 2026

SERVICES = [
    ("plumbing", "Plomería", "Fugas, lavamanos tapados, sanitarios, grifos y calentadores.",
     "Plumbing", "Leaks, slow drains, toilets, taps and water heaters.",
     '<path d="M7 3v5a5 5 0 0 0 10 0V3"/><path d="M12 13v8"/><path d="M8 21h8"/>'),
    ("electrical", "Electricidad", "Tomas, interruptores, lámparas y revisión de breakers.",
     "Electrical", "Outlets, switches, light fixtures and breaker checks.",
     '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
    ("painting", "Pintura", "Paredes, techos, retoques y huecos resanados.",
     "Painting", "Walls, ceilings, touch-ups and patched holes.",
     '<rect x="3" y="3" width="15" height="6" rx="1.5"/><path d="M18 6h3v5h-9v3"/><path d="M12 14v7"/>'),
    ("handyman", "Arreglos y montaje", "Muebles, repisas, cortinas, puertas y pequeños arreglos.",
     "Handyman and assembly", "Furniture, shelves, blinds, doors and small repairs.",
     '<path d="M14 6l4 4"/><path d="M3 21l9-9"/><path d="M13 3l8 8-3 3-8-8z"/>'),
    ("cleaning", "Limpieza", "Limpieza general, profunda o después de una obra.",
     "House cleaning", "Regular, deep or after-renovation cleaning.",
     '<path d="M12 3v4"/><path d="M12 17v4"/><path d="M3 12h4"/><path d="M17 12h4"/><path d="M6 6l2.5 2.5"/><path d="M15.5 15.5 18 18"/><path d="M6 18l2.5-2.5"/><path d="M15.5 8.5 18 6"/>'),
    ("organizing", "Organización del hogar", "Clósets, cocina, garaje y mudanzas: todo en su lugar.",
     "Home organizing", "Closets, kitchen, garage and moving: everything in its place.",
     '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18"/><path d="M10 8h4"/><path d="M10 16h4"/>'),
    ("seasonal", "Ayuda de temporada", "Guardar la Navidad, limpieza de primavera, ventanas, patio y preparar la casa para cada estación.",
     "Seasonal help", "Put away Christmas, spring cleaning, windows, yard and getting the house ready for each season.",
     '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.9 4.9l1.4 1.4"/><path d="M17.7 17.7l1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M4.9 19.1l1.4-1.4"/><path d="M17.7 6.3l1.4-1.4"/>'),
    ("pets", "Cuidado de mascotas", "Paseos, cuidado en casa y guardería para tu perro o gato.",
     "Pet care and dog sitting", "Dog walking, sitting at home and pet boarding.",
     '<circle cx="5" cy="10" r="2"/><circle cx="9" cy="5.5" r="2"/><circle cx="15" cy="5.5" r="2"/><circle cx="19" cy="10" r="2"/><path d="M12 11c-3 0-6 4-6 7 0 2 2 3 3.5 2.5S11 19 12 19s1 1 2.5 1.5S18 20 18 18c0-3-3-7-6-7z"/>'),
    ("tutoring", "Profesores y clases", "Tareas, idiomas, música y clases particulares en casa o en línea.",
     "Teachers and tutoring", "Homework help, languages, music and private lessons at home or online.",
     '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>'),
    ("seniors", "Ayuda para adultos mayores", "Compañía, mandados, citas, comidas y ayuda en casa para personas mayores.",
     "Senior help and companionship", "Companionship, errands, rides to appointments, meals and help around the house for older adults.",
     '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>'),
    ("installation", "Instalaciones", "Electrodomésticos, TV en la pared, lámparas y accesorios.",
     "Installations", "Appliances, wall-mounted TVs, lights and fixtures.",
     '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/>'),
]
OTHER = ("other", "Otro trabajo en casa", "Other home job")

T = {
 "es": {
  "lang": "es", "prefix": "/es", "other_prefix": "", "other_label": "English",
  "brand_tag": "Maestros de confianza para tu casa",
  "nav": [("#servicios", "Servicios"), ("#como", "Cómo funciona"), ("/es/pros", "Soy maestro")],
  "home_title": "Knook Hub | Maestros de confianza para tu casa",
  "home_desc": "Knook Hub te conecta con plomeros, electricistas, pintores, maestros de obra, limpieza e instaladores de confianza cerca de ti. Pide tu cotización gratis.",
  "eyebrow": "Plomeros, electricistas, pintores y más",
  "h1": "¿Algo se dañó en casa? Nook te consigue un maestro.",
  "lead": "Knook Hub conecta tu casa con maestros de confianza cerca de ti. Cuéntanos qué necesitas y recibe una cotización gratis, sin descargar ninguna app.",
  "need": "Necesito un maestro", "am": "Soy maestro",
  "trust": ["Cotización gratis", "Sin descargar apps", "Maestros revisados uno por uno"],
  "svc_eyebrow": "Servicios", "svc_h2": "¿Qué hay que arreglar?",
  "svc_cta": "Pedir cotización",
  "how_eyebrow": "Cómo funciona", "how_h2": "Tres pasos y listo",
  "how": [("Cuéntanos qué pasa", "Elige el servicio, describe el trabajo y dinos tu zona. Toma unos dos minutos."),
          ("Te conectamos", "Flit lleva tu pedido a un maestro de confianza que trabaja cerca de ti."),
          ("Recibes tu cotización", "Ves el precio antes de empezar. Si te sirve, acuerdas el día con tu maestro.")],
  "fund_eyebrow": "Para maestros", "fund_h2": "Buscamos 50 Fundadores Knook",
  "fund_p": "Plomeros, electricistas, pintores, maestros de obra, limpieza e instaladores: los primeros 50 llevan la insignia de Fundador Knook en su perfil.",
  "fund_list": ["Perfil gratis, sin descargar apps", "Más clientes cerca de ti", "Un video corto de tu mejor trabajo para tus redes", "Te armamos el perfil en 2 minutos por WhatsApp"],
  "fund_btn": "Quiero ser Fundador", "fund_wa": "Escribir por WhatsApp",
  "cast_eyebrow": "La bandada", "cast_h2": "Conoce a quienes te ayudan",
  "cast": [("nook", "Nook", "Una casita con alas. Encuentra al maestro que tu casa necesita."),
           ("pip", "Pip", "Te da la bienvenida y te acompaña en cada pedido."),
           ("flit", "Flit", "Siempre en movimiento: lleva tu pedido volando al maestro."),
           ("spark", "Spark", "Sale a celebrar cada arreglo bien hecho.")],
  "safe_eyebrow": "Confianza", "safe_h2": "Cómo elegimos a los maestros",
  "safe": [("Revisamos cada perfil", "Antes de publicar a un maestro verificamos su identidad, fotos de trabajos anteriores y referencias."),
           ("Precio antes de empezar", "Cada trabajo empieza con una cotización gratis. Nada se agenda hasta que aceptas el precio."),
           ("Te acompañamos", "Si algo no queda bien, escríbenos dentro de las 48 horas y lo resolvemos contigo y tu maestro.")],
  "faq_h2": "Preguntas frecuentes",
  "faq": [("¿Cuánto cuesta pedir una cotización?", "Nada. Pedir una cotización en Knook Hub es gratis y no te compromete a nada."),
          ("¿Tengo que descargar una app?", "No. Knook Hub funciona desde el navegador. Si quieres tenerlo a mano, añádelo a la pantalla de inicio de tu celular desde el menú del navegador."),
          ("¿Cómo pago el trabajo?", "Los detalles de pago vienen con tu cotización. Nunca le pagues a alguien que te contacte por fuera de tu cotización de Knook Hub."),
          ("¿Knook Hub es parte de Hommely?", "Sí. Knook Hub es el servicio de arreglos para el hogar de Hommely.")],
  "final_h2": "Encuentra tu maestro en Knook Hub",
  "final_p": "Cuéntanos qué necesitas y Nook se encarga del resto.",
  "foot_about": "Knook Hub es parte de Hommely.",
  "foot_terms": ("/es/terminos", "Términos y privacidad"), "foot_shop": "Productos para el hogar en hommely.co",
  "foot_wa": "WhatsApp",
  # request page
  "req_title": "Pide tu cotización gratis | Knook Hub",
  "req_desc": "Cuéntanos qué necesitas en casa y te conectamos con un maestro de confianza cerca de ti. Cotización gratis.",
  "req_h1": "Pide tu cotización gratis",
  "req_lead": "Tres pasos cortos. Un maestro de confianza te responde con el precio antes de empezar.",
  "steps": ["Servicio", "Detalles", "Contacto"],
  "f_service": "Servicio", "f_service_ph": "Elige un servicio",
  "f_what": "¿Qué hay que hacer?", "f_what_ph": "Ej.: el lavamanos del baño está tapado",
  "f_details": "Cuéntanos más (opcional)", "f_details_ph": "Tamaño, materiales, fotos que puedas enviar después, acceso, etc.",
  "f_city": "Ciudad o municipio", "f_area": "Barrio o zona",
  "f_date": "¿Para qué fecha? (opcional)", "f_time": "Horario preferido",
  "times": [("morning", "Mañana"), ("afternoon", "Tarde"), ("evening", "Noche"), ("any", "Cualquier hora")],
  "f_freq": "¿Es una sola vez?", "freqs": [("once", "Una sola vez"), ("recurring", "Lo necesito seguido")],
  "f_name": "Tu nombre", "f_phone": "Celular o WhatsApp", "f_email": "Correo electrónico",
  "f_contact": "¿Cómo prefieres que te contactemos?",
  "contacts": [("whatsapp", "WhatsApp"), ("call", "Llamada"), ("email", "Correo")],
  "f_consent": "Acepto que Knook Hub comparta mi pedido solo con el maestro que tome el trabajo, según los",
  "terms_word": "términos",
  "next": "Siguiente", "back": "Atrás", "send_req": "Enviar mi pedido",
  "req_side_h": "Lo que pasa después",
  "req_side": ["Revisamos tu pedido.", "Un maestro de confianza te contacta con el precio.", "Tú decides si lo aceptas."],
  # pros page
  "pro_title": "Soy maestro: únete a Knook Hub | Knook Hub",
  "pro_desc": "¿Eres plomero, electricista, pintor, maestro de obra, de limpieza o instalador? Únete gratis a Knook Hub y consigue más clientes cerca de ti.",
  "pro_eyebrow": "Fundadores Knook", "pro_h1": "¿Eres maestro? Consigue más clientes con Knook Hub",
  "pro_lead": "Buscamos 50 Fundadores Knook. Perfil gratis, insignia de Fundador y un video corto de tu mejor trabajo para tus redes.",
  "pro_wa": "¿Prefieres WhatsApp? Escríbenos “SOY MAESTRO” y te armamos el perfil en 2 minutos.",
  "p_name": "Tu nombre", "p_phone": "Celular o WhatsApp", "p_email": "Correo electrónico (opcional)",
  "p_city": "Ciudad o municipio donde trabajas", "p_years": "Años de experiencia",
  "p_services": "¿Qué trabajos haces?",
  "p_tools": "¿Tienes herramientas, materiales y transporte propios?",
  "tools": [("yes", "Sí"), ("some", "Algunos"), ("no", "No")],
  "p_ins": "¿Tienes seguro de responsabilidad civil?",
  "ins": [("yes", "Sí"), ("no", "No"), ("not_required", "No lo necesito para mi trabajo")],
  "p_about": "Cuéntanos de tu experiencia", "p_about_ph": "Trabajos que haces, zonas que cubres, horarios…",
  "p_consent": "Confirmo que esta información es verdadera y acepto que Knook Hub verifique mi identidad y mis referencias, según los",
  "p_photos": "Después te pedimos 3 fotos de trabajos anteriores por WhatsApp.",
  "send_pro": "Enviar mi solicitud",
  # thanks
  "ty_title": "¡Recibimos tu pedido! | Knook Hub", "ty_h1": "¡Listo! Recibimos tu pedido.",
  "ty_p": "Un maestro de confianza te contactará con el precio. Si tienes fotos del trabajo, tenlas a mano: ayudan a cotizar mejor.",
  "typ_title": "¡Recibimos tu solicitud! | Knook Hub", "typ_h1": "¡Gracias! Recibimos tu solicitud.",
  "typ_p": "Revisamos cada perfil uno por uno y te escribimos por WhatsApp para pedirte 3 fotos de tu trabajo.",
  "home_link": "Volver al inicio",
  # 404
  "nf_title": "Página no encontrada | Knook Hub", "nf_h1": "Hmm, esta página no está.",
  "nf_p": "Pip buscó por todas partes. Vuelve al inicio o pide tu cotización.",
  # terms
  "terms_title": "Términos y privacidad | Knook Hub", "terms_h1": "Términos y privacidad",
  "terms": [
    ("Qué hace Knook Hub", "Knook Hub conecta a personas que necesitan trabajos en casa con maestros independientes cerca de ellas. Knook Hub es operado por Hommely, empresa de Loretto, Ontario."),
    ("Maestros independientes", "Los maestros son negocios independientes o trabajadores por cuenta propia, no empleados de Knook Hub. Cada maestro responde por su trabajo, herramientas, licencias, impuestos y seguros cuando se requieran."),
    ("Cotizaciones y pagos", "Cada trabajo empieza con una cotización gratis y solo se agenda cuando aceptas el precio. Los detalles de pago vienen con la cotización, en la moneda local."),
    ("Cambios y cancelaciones", "Si tus planes cambian, avísanos lo antes posible. Tu cotización incluye las condiciones de cambio y cancelación de tu maestro."),
    ("Tu información", "Solo guardamos lo que nos envías: tu nombre, tus datos de contacto y tu pedido. Compartimos tu pedido únicamente con el maestro que toma el trabajo y nunca vendemos tu información. Puedes pedir que la borremos cuando quieras."),
    ("Si algo no queda bien", "Escríbenos dentro de las 48 horas. Trabajaremos contigo y con tu maestro para resolverlo."),
    ("Contacto", "Teléfono o WhatsApp: (905) 936-9958."),
  ],
  "terms_updated": "Última actualización: diciembre de 2026.",
 },
 "en": {
  "lang": "en", "prefix": "", "other_prefix": "/es", "other_label": "Español",
  "brand_tag": "Trusted contractors for your home",
  "nav": [("#services", "Services"), ("#how", "How it works"), ("/pros", "I'm a provider")],
  "home_title": "Knook Hub | Trusted contractors for your home",
  "home_desc": "Knook Hub connects you with trusted plumbers, electricians, painters, handymen, cleaners and installers near you. Get a free quote.",
  "eyebrow": "Plumbers, electricians, painters and more",
  "h1": "Something broke at home? Nook finds you a pro.",
  "lead": "Knook Hub connects your home with trusted contractors near you. Tell us what you need and get a free quote, with no app to download.",
  "need": "I need a contractor", "am": "I'm a contractor",
  "trust": ["Free quote", "No app to download", "Every pro reviewed one by one"],
  "svc_eyebrow": "Services", "svc_h2": "What needs fixing?",
  "svc_cta": "Get a quote",
  "how_eyebrow": "How it works", "how_h2": "Three steps and you're done",
  "how": [("Tell us what's wrong", "Pick the service, describe the job and tell us your area. It takes about two minutes."),
          ("We connect you", "Flit carries your request to a trusted contractor who works near you."),
          ("You get your quote", "You see the price before any work starts. If it suits you, you set the day with your contractor.")],
  "fund_eyebrow": "For contractors", "fund_h2": "We're looking for 50 Knook Founders",
  "fund_p": "Plumbers, electricians, painters, handymen, cleaners and installers: the first 50 get the Knook Founder badge on their profile.",
  "fund_list": ["Free profile, no app to download", "More clients near you", "A short video of your best job for your social media", "We build your profile in 2 minutes over WhatsApp"],
  "fund_btn": "Become a Founder", "fund_wa": "Message us on WhatsApp",
  "cast_eyebrow": "The flock", "cast_h2": "Meet the birds who help you",
  "cast": [("nook", "Nook", "A little house with wings. Finds the contractor your home needs."),
           ("pip", "Pip", "Welcomes you and stays with you through every request."),
           ("flit", "Flit", "Always on the move: flies your request to the contractor."),
           ("spark", "Spark", "Comes out to celebrate every job done right.")],
  "safe_eyebrow": "Trust", "safe_h2": "How we choose contractors",
  "safe": [("We review every profile", "Before a contractor goes live we check their identity, photos of past work and references."),
           ("Price before work starts", "Every job starts with a free quote. Nothing is booked until you accept the price."),
           ("We stay with you", "If something isn't right, write to us within 48 hours and we'll sort it out with you and your contractor.")],
  "faq_h2": "Questions people ask",
  "faq": [("How much does a quote cost?", "Nothing. Asking for a quote on Knook Hub is free and doesn't commit you to anything."),
          ("Do I need to download an app?", "No. Knook Hub works in your browser. To keep it handy, add it to your phone's home screen from the browser menu."),
          ("How do I pay for the work?", "Payment details come with your quote. Never pay anyone who contacts you outside your Knook Hub quote."),
          ("Is Knook Hub part of Hommely?", "Yes. Knook Hub is Hommely's home repair service.")],
  "final_h2": "Find your contractor on Knook Hub",
  "final_p": "Tell us what you need and Nook takes care of the rest.",
  "foot_about": "Knook Hub is part of Hommely.",
  "foot_terms": ("/terms", "Terms and privacy"), "foot_shop": "Shop home finds at hommely.co",
  "foot_wa": "WhatsApp",
  "req_title": "Get your free quote | Knook Hub",
  "req_desc": "Tell us what you need at home and we'll connect you with a trusted contractor near you. Free quote.",
  "req_h1": "Get your free quote",
  "req_lead": "Three short steps. A trusted contractor replies with the price before any work starts.",
  "steps": ["Service", "Details", "Contact"],
  "f_service": "Service", "f_service_ph": "Choose a service",
  "f_what": "What needs doing?", "f_what_ph": "E.g. the bathroom sink is clogged",
  "f_details": "Tell us more (optional)", "f_details_ph": "Size, materials, photos you can send later, access, etc.",
  "f_city": "City or town", "f_area": "Neighbourhood or postal code",
  "f_date": "Preferred date (optional)", "f_time": "Preferred time",
  "times": [("morning", "Morning"), ("afternoon", "Afternoon"), ("evening", "Evening"), ("any", "Any time")],
  "f_freq": "Is this a one-off?", "freqs": [("once", "Just once"), ("recurring", "I need it regularly")],
  "f_name": "Your name", "f_phone": "Phone or WhatsApp", "f_email": "Email",
  "f_contact": "How should we contact you?",
  "contacts": [("whatsapp", "WhatsApp"), ("call", "Phone call"), ("email", "Email")],
  "f_consent": "I agree that Knook Hub shares my request only with the contractor who takes the job, as set out in the",
  "terms_word": "terms",
  "next": "Next", "back": "Back", "send_req": "Send my request",
  "req_side_h": "What happens next",
  "req_side": ["We review your request.", "A trusted contractor contacts you with the price.", "You decide whether to accept it."],
  "pro_title": "I'm a contractor: join Knook Hub | Knook Hub",
  "pro_desc": "Plumber, electrician, painter, handyman, cleaner or installer? Join Knook Hub for free and get more clients near you.",
  "pro_eyebrow": "Knook Founders", "pro_h1": "Are you a contractor? Get more clients with Knook Hub",
  "pro_lead": "We're looking for 50 Knook Founders. Free profile, a Founder badge and a short video of your best job for your social media.",
  "pro_wa": "Prefer WhatsApp? Send us “CONTRACTOR” and we'll build your profile in 2 minutes.",
  "p_name": "Your name", "p_phone": "Phone or WhatsApp", "p_email": "Email (optional)",
  "p_city": "City or town where you work", "p_years": "Years of experience",
  "p_services": "What work do you do?",
  "p_tools": "Do you have your own tools, supplies and transport?",
  "tools": [("yes", "Yes"), ("some", "Some"), ("no", "No")],
  "p_ins": "Do you have liability insurance?",
  "ins": [("yes", "Yes"), ("no", "No"), ("not_required", "Not required for my work")],
  "p_about": "Tell us about your experience", "p_about_ph": "Jobs you do, areas you cover, hours…",
  "p_consent": "I confirm this information is true and agree that Knook Hub may check my identity and references, as set out in the",
  "p_photos": "We'll ask you for 3 photos of past jobs over WhatsApp afterwards.",
  "send_pro": "Send my application",
  "ty_title": "We got your request! | Knook Hub", "ty_h1": "Done! We got your request.",
  "ty_p": "A trusted contractor will contact you with the price. If you have photos of the job, keep them handy: they help with the quote.",
  "typ_title": "We got your application! | Knook Hub", "typ_h1": "Thank you! We got your application.",
  "typ_p": "We review every profile one by one and will message you on WhatsApp to ask for 3 photos of your work.",
  "home_link": "Back to home",
  "nf_title": "Page not found | Knook Hub", "nf_h1": "Hmm, this page isn't here.",
  "nf_p": "Pip looked everywhere. Go back home or get your free quote.",
  "terms_title": "Terms and privacy | Knook Hub", "terms_h1": "Terms and privacy",
  "terms": [
    ("What Knook Hub does", "Knook Hub connects people who need work done at home with independent contractors near them. Knook Hub is operated by Hommely, a business based in Loretto, Ontario."),
    ("Independent contractors", "Contractors are independent businesses or self-employed people, not Knook Hub employees. Each contractor is responsible for their own work, tools, licences, taxes and insurance where required."),
    ("Quotes and payment", "Every job starts with a free quote and is booked only after you accept the price. Payment details come with the quote, in the local currency."),
    ("Changes and cancellations", "If your plans change, tell us as soon as possible. Your quote includes your contractor's change and cancellation terms."),
    ("Your information", "We keep only what you send us: your name, contact details and request. We share your request only with the contractor who takes the job, and we never sell your information. You can ask us to delete it at any time."),
    ("If something isn't right", "Write to us within 48 hours. We'll work with you and your contractor to fix it."),
    ("Contact", "Phone or WhatsApp: (905) 936-9958."),
  ],
  "terms_updated": "Last updated: December 2026.",
 },
}

e = html.escape

CSS = """
.jobban{background:#fff4d6;border:2px solid #f2b632;border-radius:16px;padding:14px 18px;margin:16px auto;max-width:1100px}.jobban b{font-size:1.1rem}.jobban p{margin:4px 0 0}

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
.final{text-align:center;display:grid;justify-items:center;gap:12px}.final img{width:150px}.final .ctas{justify-content:center}
footer{background:var(--ink);color:#E9E6EF;padding-block:34px;font-size:.95rem}
footer .wrap{display:flex;gap:16px 28px;flex-wrap:wrap;align-items:center;justify-content:space-between}
footer a{color:#fff;font-weight:700}footer nav{display:flex;gap:8px 20px;flex-wrap:wrap}
.page{padding-block:clamp(32px,5vw,64px)}
.formgrid{display:grid;grid-template-columns:1fr 300px;gap:32px;align-items:start}
.card{background:#fff;border:1px solid var(--line);border-radius:28px;padding:clamp(20px,4vw,36px)}
.stepper{display:flex;gap:8px;margin:0 0 20px;padding:0;list-style:none;flex-wrap:wrap}
.stepper li{font-weight:800;font-size:.88rem;padding:8px 14px;border-radius:999px;background:var(--cream);color:var(--muted)}
.stepper li.on{background:var(--teal-d);color:#fff}
fieldset{border:0;margin:0;padding:0;display:grid;gap:16px}
legend{font-family:var(--display);font-weight:600;font-size:1.4rem;margin-bottom:6px;padding:0}
.js fieldset.step{display:none}.js fieldset.step.on{display:grid}
label,.q{font-weight:800;font-size:.95rem}
.field{display:grid;gap:6px}
input[type=text],input[type=tel],input[type=email],input[type=date],input[type=number],select,textarea{width:100%;font:inherit;font-size:1rem;padding:13px 14px;border:2px solid #CFC6B6;border-radius:14px;background:#fff;color:var(--ink);min-height:50px}
textarea{min-height:110px;resize:vertical}
input:focus,select:focus,textarea:focus{outline:3px solid var(--teal);outline-offset:1px;border-color:var(--teal)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.opts{display:flex;flex-wrap:wrap;gap:8px}
.opts label{display:inline-flex;align-items:center;gap:8px;font-weight:700;padding:10px 14px;border:2px solid var(--line);border-radius:999px;cursor:pointer;min-height:46px;background:var(--cream)}
.opts input{width:18px;height:18px;accent-color:var(--teal-d)}
.consent{display:flex;gap:10px;align-items:flex-start;font-weight:600}.consent input{width:20px;height:20px;margin-top:3px;flex:none;accent-color:var(--teal-d)}
.row{display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between;margin-top:8px}
.hp{position:absolute;left:-9999px}
.aside{display:grid;gap:14px;justify-items:center;text-align:center}
.aside img{width:200px}.aside ol{text-align:left;margin:0;padding-left:20px;display:grid;gap:6px;color:var(--muted)}
.wa{display:flex;gap:12px;align-items:center;background:var(--teal-soft);border-radius:18px;padding:14px 18px;font-weight:700;margin-bottom:22px}
.wa a{font-weight:800}
.note{color:var(--muted);font-size:.92rem}
.done{text-align:center;display:grid;gap:16px;justify-items:center;max-width:640px;margin:0 auto}
.done img{width:220px}.done p{color:var(--muted);font-size:1.1rem}
.terms{max-width:72ch}.terms h2{font-size:1.5rem;margin-top:30px}.terms p{margin-top:8px}
@media (max-width:900px){.hero .wrap,.formgrid,.fund,.howwrap{grid-template-columns:1fr}.stage{max-width:340px}.fund img,.howwrap img{width:160px;justify-self:center}.cast{grid-template-columns:repeat(2,1fr)}.how,.safe{grid-template-columns:1fr}.aside{order:-1}.aside img{width:140px}.aside ol{display:none}}
@media (max-width:520px){.two{grid-template-columns:1fr}.ctas .btn{width:100%}.nav{margin-left:0;width:100%}.nav a{padding:8px 10px;font-size:.9rem}.cast img{width:110px;height:110px}}
"""

CHECK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'


def icon(paths):
    return ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>')


# Spanish path -> English path
PAIRS = {"/es/": "/", "/es/request": "/request", "/es/pros": "/pros", "/es/terminos": "/terms",
         "/es/gracias": "/thanks", "/es/gracias-maestro": "/thanks-contractor"}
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
<script>document.documentElement.classList.add('js')</script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
<a class="skip" href="#main">{'Saltar al contenido' if L['lang']=='es' else 'Skip to content'}</a>
"""


def topbar(L, home=True, path="/"):
    p = L["prefix"]
    links = []
    for href, label in L["nav"]:
        if href.startswith("#") and not home:
            href = (p or "") + "/" + href
        links.append(f'<a href="{href}">{e(label)}</a>')
    other = other_path(L, path)
    links.append(f'<a class="lang" href="{other}" hreflang="{"en" if L["lang"]=="es" else "es"}" lang="{"en" if L["lang"]=="es" else "es"}">{L["other_label"]}</a>')
    return f"""<header class="top"><div class="wrap">
<a class="logo" href="{p or ''}/"><img src="/img/nook.svg" alt="" width="46" height="46"><b>Knook Hub</b></a>
<nav class="nav" aria-label="{'Principal' if L['lang']=='es' else 'Main'}">{''.join(links)}</nav>
</div></header>
"""


def footer(L):
    t_href, t_label = L["foot_terms"]
    wa = f"https://wa.me/{WA_NUM}"
    return f"""<footer><div class="wrap">
<p>© {YEAR} Knook Hub · {e(L['foot_about'])}</p>
<nav aria-label="{'Pie de página' if L['lang']=='es' else 'Footer'}"><a href="{t_href}">{e(t_label)}</a><a href="{wa}">{L['foot_wa']}</a><a href="https://hommely.co/">{e(L['foot_shop'])}</a></nav>
</div></footer>
</body>
</html>
"""


def home(L):
    p = L["prefix"]
    svc_id = "servicios" if L["lang"] == "es" else "services"
    how_id = "como" if L["lang"] == "es" else "how"
    ticks = "".join(f"<li>{CHECK}{e(t)}</li>" for t in L["trust"])
    svcs = []
    for key, es_n, es_d, en_n, en_d, paths in SERVICES:
        n, d = (es_n, es_d) if L["lang"] == "es" else (en_n, en_d)
        svcs.append(f'<a href="{p}/request?service={key}"><span class="ic">{icon(paths)}</span><h3>{e(n)}</h3><p>{e(d)}</p><span class="go">{e(L["svc_cta"])} →</span></a>')
    how = "".join(f"<li><h3>{e(a)}</h3><p>{e(b)}</p></li>" for a, b in L["how"])
    fund = "".join(f"<li>{CHECK}<span>{e(x)}</span></li>" for x in L["fund_list"])
    wa_text = "SOY MAESTRO" if L["lang"] == "es" else "CONTRACTOR"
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
<div class="ctas"><a class="btn need" href="{p}/request">{e(L['need'])}</a><a class="btn am" href="{p}/pros">{e(L['am'])}</a></div>
<ul class="ticks">{ticks}</ul>
</div>
<div class="stage" aria-hidden="true">
<img class="side s1" src="/img/flit.svg" alt="" width="140" height="140">
<img class="main" src="/img/nook.svg" alt="" width="360" height="360">
<img class="side s2" src="/img/pip-hello.svg" alt="" width="140" height="140">
</div>
</div></section>

<section class="section alt" id="{svc_id}"><div class="wrap">
<div class="head"><span class="eyebrow">{e(L['svc_eyebrow'])}</span><h2>{e(L['svc_h2'])}</h2></div>
<div class="svc">{''.join(svcs)}</div>
</div></section>

<section class="section" id="{how_id}"><div class="wrap">
<div class="head"><span class="eyebrow">{e(L['how_eyebrow'])}</span><h2>{e(L['how_h2'])}</h2></div>
<div class="howwrap"><ol class="how">{how}</ol><img src="/img/flit.svg" alt="" width="200" height="200" loading="lazy"></div>
</div></section>

<section class="section" style="padding-top:0"><div class="wrap">
<div class="fund">
<div>
<span class="eyebrow">{e(L['fund_eyebrow'])}</span>
<h2 style="margin-top:8px">{e(L['fund_h2'])}</h2>
<p>{e(L['fund_p'])}</p>
<ul>{fund}</ul>
<div class="ctas"><a class="btn sun" href="{p}/pros">{e(L['fund_btn'])}</a><a class="btn ghost" href="https://wa.me/{WA_NUM}?text={wa_text.replace(' ', '%20')}">{e(L['fund_wa'])}</a></div>
</div>
<img src="/img/spark.svg" alt="" width="240" height="240" loading="lazy">
</div>
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><span class="eyebrow">{e(L['cast_eyebrow'])}</span><h2>{e(L['cast_h2'])}</h2></div>
<div class="cast">{cast}</div>
</div></section>

<section class="section"><div class="wrap">
<div class="head"><span class="eyebrow">{e(L['safe_eyebrow'])}</span><h2>{e(L['safe_h2'])}</h2></div>
<div class="safe">{safe}</div>
</div></section>

<section class="section alt"><div class="wrap">
<div class="head"><h2>{e(L['faq_h2'])}</h2></div>
<div class="faq">{faq}</div>
</div></section>

<section class="section"><div class="wrap final">
<img src="/img/pip-yay.svg" alt="" width="150" height="150" loading="lazy">
<h2>{e(L['final_h2'])}</h2>
<p class="note" style="font-size:1.1rem">{e(L['final_p'])}</p>
<div class="ctas"><a class="btn need" href="{p}/request">{e(L['need'])}</a><a class="btn am" href="{p}/pros">{e(L['am'])}</a></div>
</div></section>
</main>
"""
    return head(L, L["home_title"], L["home_desc"], (p or "") + "/") + body + footer(L)


def radios(name, opts, required=False):
    r = " required" if required else ""
    return '<div class="opts">' + "".join(
        f'<label><input type="radio" name="{name}" value="{v}"{r if i == 0 else ""}> {e(l)}</label>' for i, (v, l) in enumerate(opts)) + "</div>"


def request(L):
    p = L["prefix"]
    lang = L["lang"]
    names = [(k, (a if lang == "es" else c)) for k, a, b, c, d, _ in SERVICES] + [(OTHER[0], OTHER[1] if lang == "es" else OTHER[2])]
    opts = f'<option value="">{e(L["f_service_ph"])}</option>' + "".join(f'<option value="{k}">{e(n)}</option>' for k, n in names)
    steps = "".join(f'<li data-s="{i}"{" class=\"on\"" if i == 0 else ""}>{i+1}. {e(s)}</li>' for i, s in enumerate(L["steps"]))
    side = "".join(f"<li>{e(x)}</li>" for x in L["req_side"])
    thanks = "/es/gracias" if lang == "es" else "/thanks"
    terms = L["foot_terms"][0]
    body = f"""{topbar(L, False, (p or '') + '/request')}
<main id="main" class="page"><div class="wrap">
<div class="head"><span class="eyebrow">Knook Hub</span><h1>{e(L['req_h1'])}</h1><p class="note" style="font-size:1.1rem">{e(L['req_lead'])}</p></div>
<div class="formgrid">
<div class="card">
<ol class="stepper" aria-hidden="true">{steps}</ol>
<form name="service-request" method="POST" action="{thanks}" data-netlify="true" netlify-honeypot="bot-field" id="reqform">
<input type="hidden" name="form-name" value="service-request">
<input type="hidden" name="language" value="{lang}">
<p class="hp"><label>Leave empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
<fieldset class="step on" data-step="0">
<legend>{e(L['steps'][0])}</legend>
<div class="field"><label for="service">{e(L['f_service'])}</label><select id="service" name="service" required>{opts}</select></div>
<div class="field"><label for="what">{e(L['f_what'])}</label><input type="text" id="what" name="what" required placeholder="{e(L['f_what_ph'])}"></div>
<div class="row"><span></span><button type="button" class="btn am" data-next>{e(L['next'])}</button></div>
</fieldset>
<fieldset class="step" data-step="1">
<legend>{e(L['steps'][1])}</legend>
<div class="field"><label for="details">{e(L['f_details'])}</label><textarea id="details" name="details" placeholder="{e(L['f_details_ph'])}"></textarea></div>
<div class="two"><div class="field"><label for="city">{e(L['f_city'])}</label><input type="text" id="city" name="city" required autocomplete="address-level2"></div>
<div class="field"><label for="area">{e(L['f_area'])}</label><input type="text" id="area" name="postal_or_area"></div></div>
<div class="field"><label for="date">{e(L['f_date'])}</label><input type="date" id="date" name="date"></div>
<div class="field"><span class="q" id="tq">{e(L['f_time'])}</span><div role="radiogroup" aria-labelledby="tq">{radios('time', L['times'])}</div></div>
<div class="field"><span class="q" id="fq">{e(L['f_freq'])}</span><div role="radiogroup" aria-labelledby="fq">{radios('frequency', L['freqs'])}</div></div>
<div class="row"><button type="button" class="btn ghost" data-back>{e(L['back'])}</button><button type="button" class="btn am" data-next>{e(L['next'])}</button></div>
</fieldset>
<fieldset class="step" data-step="2">
<legend>{e(L['steps'][2])}</legend>
<div class="field"><label for="name">{e(L['f_name'])}</label><input type="text" id="name" name="name" required autocomplete="name"></div>
<div class="two"><div class="field"><label for="phone">{e(L['f_phone'])}</label><input type="tel" id="phone" name="phone" required autocomplete="tel"></div>
<div class="field"><label for="email">{e(L['f_email'])}</label><input type="email" id="email" name="email" autocomplete="email"></div></div>
<div class="field"><span class="q" id="cq">{e(L['f_contact'])}</span><div role="radiogroup" aria-labelledby="cq">{radios('contact_by', L['contacts'])}</div></div>
<label class="consent"><input type="checkbox" name="consent" value="yes" required> <span>{e(L['f_consent'])} <a href="{terms}">{e(L['terms_word'])}</a>.</span></label>
<div class="row"><button type="button" class="btn ghost" data-back>{e(L['back'])}</button><button type="submit" class="btn need">{e(L['send_req'])}</button></div>
</fieldset>
</form>
</div>
<aside class="aside"><img src="/img/pip-hello.svg" alt="" width="200" height="200"><h2 style="font-size:1.4rem">{e(L['req_side_h'])}</h2><ol>{side}</ol></aside>
</div>
</div></main>
<script src="/knook.js" defer></script>
"""
    return head(L, L["req_title"], L["req_desc"], (p or "") + "/request") + body + footer(L)


def pros(L):
    p = L["prefix"]
    lang = L["lang"]
    names = [(k, (a if lang == "es" else c)) for k, a, b, c, d, _ in SERVICES] + [(OTHER[0], OTHER[1] if lang == "es" else OTHER[2])]
    checks = '<div class="opts">' + "".join(f'<label><input type="checkbox" name="services" value="{k}"> {e(n)}</label>' for k, n in names) + "</div>"
    thanks = "/es/gracias-maestro" if lang == "es" else "/thanks-contractor"
    terms = L["foot_terms"][0]
    wa_text = "SOY MAESTRO" if lang == "es" else "CONTRACTOR"
    body = f"""{topbar(L, False, (p or '') + '/pros')}
<main id="main" class="page"><div class="wrap">
<div class="head"><span class="eyebrow">{e(L['pro_eyebrow'])}</span><h1>{e(L['pro_h1'])}</h1><p class="note" style="font-size:1.1rem">{e(L['pro_lead'])}</p></div>
<div class="formgrid">
<div class="card">
<p class="wa">{CHECK}<span><a href="https://wa.me/{WA_NUM}?text={wa_text.replace(' ', '%20')}">{e(L['pro_wa'])}</a></span></p>
<form name="pro-application" method="POST" action="{thanks}" data-netlify="true" netlify-honeypot="bot-field">
<input type="hidden" name="form-name" value="pro-application">
<input type="hidden" name="language" value="{lang}">
<input type="hidden" name="job_id" id="job_id" value="">
<p class="hp"><label>Leave empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
<fieldset>
<div class="field"><label for="pname">{e(L['p_name'])}</label><input type="text" id="pname" name="name" required autocomplete="name"></div>
<div class="two"><div class="field"><label for="pphone">{e(L['p_phone'])}</label><input type="tel" id="pphone" name="phone" required autocomplete="tel"></div>
<div class="field"><label for="pemail">{e(L['p_email'])}</label><input type="email" id="pemail" name="email" autocomplete="email"></div></div>
<div class="two"><div class="field"><label for="pcity">{e(L['p_city'])}</label><input type="text" id="pcity" name="city" required></div>
<div class="field"><label for="pyears">{e(L['p_years'])}</label><input type="number" id="pyears" name="years_experience" min="0" max="70" inputmode="numeric"></div></div>
<div class="field"><span class="q" id="sq">{e(L['p_services'])}</span><div role="group" aria-labelledby="sq">{checks}</div></div>
<div class="field"><span class="q" id="oq">{e(L['p_tools'])}</span><div role="radiogroup" aria-labelledby="oq">{radios('own_tools', L['tools'])}</div></div>
<div class="field"><span class="q" id="iq">{e(L['p_ins'])}</span><div role="radiogroup" aria-labelledby="iq">{radios('insurance', L['ins'])}</div></div>
<div class="field"><label for="pabout">{e(L['p_about'])}</label><textarea id="pabout" name="about" placeholder="{e(L['p_about_ph'])}"></textarea></div>
<p class="note">{e(L['p_photos'])}</p>
<label class="consent"><input type="checkbox" name="consent" value="yes" required> <span>{e(L['p_consent'])} <a href="{terms}">{e(L['terms_word'])}</a>.</span></label>
<div class="row"><span></span><button type="submit" class="btn am">{e(L['send_pro'])}</button></div>
</fieldset>
</form>
</div>
<aside class="aside"><img src="/img/spark.svg" alt="" width="200" height="200"><h2 style="font-size:1.4rem">{e(L['fund_h2'])}</h2><ol>{''.join(f'<li>{e(x)}</li>' for x in L['fund_list'])}</ol></aside>
</div>
</div></main>
"""
    return head(L, L["pro_title"], L["pro_desc"], (p or "") + "/pros") + body + footer(L)


def simple(L, title, h1, para, img, path, extra_btn=True, noindex=True):
    p = L["prefix"]
    btns = f'<div class="ctas" style="justify-content:center"><a class="btn ghost" href="{p}/">{e(L["home_link"])}</a>' + (f'<a class="btn need" href="{p}/request">{e(L["need"])}</a>' if extra_btn else "") + "</div>"
    body = f"""{topbar(L, False, path)}
<main id="main" class="page"><div class="wrap done">
<img src="/img/{img}.svg" alt="" width="220" height="220">
<h1>{e(h1)}</h1>
<p>{e(para)}</p>
{btns}
</div></main>
"""
    return head(L, title, para, path, noindex=noindex) + body + footer(L)


def terms_page(L):
    p = L["prefix"]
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


JS = r"""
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
"""


def w(rel, text):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)


def main():
    es, en = T["es"], T["en"]
    w("knook.css", CSS.strip() + "\n")
    w("knook.js", JS.strip() + "\n")
    w("index.html", home(en))
    w("es/index.html", home(es))
    w("request.html", request(en))
    w("es/request.html", request(es))
    w("pros.html", pros(en))
    w("es/pros.html", pros(es))
    w("thanks.html", simple(en, en["ty_title"], en["ty_h1"], en["ty_p"], "pip-yay", "/thanks", extra_btn=False))
    w("thanks-contractor.html", simple(en, en["typ_title"], en["typ_h1"], en["typ_p"], "spark", "/thanks-contractor", extra_btn=False))
    w("es/gracias.html", simple(es, es["ty_title"], es["ty_h1"], es["ty_p"], "pip-yay", "/es/gracias", extra_btn=False))
    w("es/gracias-maestro.html", simple(es, es["typ_title"], es["typ_h1"], es["typ_p"], "spark", "/es/gracias-maestro", extra_btn=False))
    w("404.html", simple(en, en["nf_title"], en["nf_h1"], en["nf_p"], "pip-hmm", "/404"))
    w("terms.html", terms_page(en))
    w("es/terminos.html", terms_page(es))
    w("manifest.webmanifest", json.dumps({
        "name": "Knook Hub", "short_name": "Knook Hub", "lang": "en", "start_url": "/",
        "display": "standalone", "background_color": "#FBF6EE", "theme_color": "#1C6B62",
        "description": en["home_desc"],
        "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
                  {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
                  {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]},
        ensure_ascii=False, indent=2) + "\n")
    w("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: {SITE}/sitemap.xml\n")
    urls = ["/", "/request", "/pros", "/terms", "/es/", "/es/request", "/es/pros", "/es/terminos"]
    w("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      "".join(f"  <url><loc>{SITE}{u}</loc><lastmod>2026-12-20</lastmod></url>\n" for u in urls) + "</urlset>\n")
    w("_redirects", "\n".join([
        "# English is now the main language; old /en/ and Spanish root paths move here",
        "/en                  /                   301!",
        "/en/                 /                   301!",
        "/en/request          /request            301!",
        "/en/pros             /pros               301!",
        "/en/terms            /terms              301!",
        "/en/thanks           /thanks             301!",
        "/en/thanks-contractor /thanks-contractor 301!",
        "/en/*                /                   301",
        "/terminos            /es/terminos        301!",
        "/gracias             /es/gracias         301!",
        "/gracias-maestro     /es/gracias-maestro 301!",
        "/es/terms            /es/terminos        301!",
        "/homzy-logo-128.png  /icon-192.png 301",
    ]) + "\n")


if __name__ == "__main__":
    main()
