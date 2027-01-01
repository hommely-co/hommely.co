/* Homfetti interactive invitations: pick one of ten designs, make it yours, invite people, and keep what they send afterwards.
   The openings are in invite-scenes.js. The first invitations (groups with wish lists and draws) stay in app.js. */
(function () {
  "use strict";
  var API = "/api/homfetti-invites", STORY = "/api/homfetti-story", GAMES = "/api/homfetti", STORE = "homfetti:invites", MINE = "homfetti:replies", SENT = "homfetti:wishes", UI = "homfetti:ui", PART = 2400000, X = null, Z = window.HomfettiScenes;
  var T = {
    en: {
      G: { startT: "Who is the gift for?", names: "Their name", namesP: "Isabel", host: "Who is it from?", hostP: "Nico and Ana", langMain: "Language of the card", create: "Start my gift card", tabs: { edit: "Gift card", share: "Send" }, pCard: "Card", sample: "This is an example. Yours will have your gift, your words and your photo.", title: "Title of the card", message: "Your message", photosT: "Add a photo of you together, or of the gift. The first one is the main picture. Location data hidden in photos is removed.", voiceT: "A short message they can play. It never starts by itself.",
        pub: "Send your gift card", pubB: "Create the private link", needP: "This card uses {why}. Choose a plan to send it. You pay once.", isLive: "Your gift card is ready", shareT: "Send this link. It opens in their browser, with no app and no account. Anyone who has the link can see the code.", shareMsg: "{names}, there's a gift for you. Open it here:", copyL: "Private link to the gift", notLive: "First finish the card and create the private link.", paused: "The link is paused. The gift can't be opened now.", ownT: "Keep it to open this page on another device. Anyone who has it can change your gift card.", del: "Delete this gift card", delSure: "The card and the code will be deleted. Tap again", newsHi: "A gift for you", again: "Open the box again", made: "Make your own gift card", scan: "Scan to open your gift", privacy: "Private link. Anyone who has it can see this gift, so keep it to yourself.", noOpen: "This gift can't be opened", until: "Kept until {d}, then deleted. Ask them to save the code before then." },
      s9: "The gift", gWhat: "What's the gift?", gWhatP: "Dinner for two at their favourite place", gCode: "Gift or store code (if it has one)", gPin: "PIN (if it has one)", gLink: "Page where they can use it", gUntil: "Use it by", gNote: "How to use it", gNoteP: "Call to book a table. Ask for the terrace.", gAbout: "Buy the gift wherever you like, then add it here. Homfetti only presents it. It doesn't sell gift cards or hold money.", gSee: "Anyone who has the private link can see the code. Send it only to the person it's for.",
      gYour: "Your gift", gCodeL: "Your code", gCopy: "Copy the code", gCopied: "Copied", gUse: "Go to the page", gBy: "Use it by {d}", gOpened: "Times opened: {n}", gNot: "Not opened yet", gHelp: "a short message that goes with a gift",
      mk: "Create your own invitation", mkB: "Start from a blank invitation", mkBt: "Your words, colours and lettering. Free to send.", mkU: "Upload your own design", mkUt: "A picture you already made. Free to send.",
      name: "Interactive invitations", tag: "Playful designs for children, elegant ones for grown-ups, and a gift card. Each opens in its own way. Pick one, make it yours and share a private link.", door: "From balloons for a child to candlelight for a grandmother. Your guests open a small surprise, then reply in one tap.", other: "Español", K: { birthday: "Birthdays", newborn: "New baby", shower: "Baby showers", wedding: "Weddings", anniversary: "Anniversaries", gift: "Gift cards" },
      N: { adventure: "Magical Birthday Adventure", candles: "Elegant Birthday Celebration", mobile: "Welcome Little One", star: "Our Little Star", bear: "Little Bear's Celebration", bloom: "A Baby Is Blooming", romance: "Timeless Romance", modern: "Modern Love Story", years: "Our Love Story", golden: "Golden Memories", present: "The Gift Box" },
      B: { adventure: "Pop balloons, find three clues and follow Pip to the treasure.", candles: "Candlelight slowly reveals a favourite photograph. For a grandmother, a parent or any birthday that deserves an evening.", mobile: "Turn the crib mobile to meet the baby, then lift the blanket.", star: "Join five stars and the photo shines inside.", bear: "Find four forest friends playing hide and seek.", bloom: "Hold the watering can and the garden grows. Guests plant their own flowers.", romance: "Break the wax seal and the card rises from an envelope lined with roses.", modern: "Your story in full-page photographs, then the date under a layer of silver.", years: "Move through the years in photographs as two gold rings come together.", golden: "A quiet family gallery. Guests light each picture and add their own photo, words or voice.", present: "They pull a satin ribbon, lift the lid and find your message with the gift or store code you bought for them." },
      mine: "My invitations", open: "Open", gone: "No longer there", remove: "Remove", draft: "Not shared yet", live: "Shared", coming: "{n} coming", waiting: "{n} waiting for your OK", inAlbum: "Memory collection", tryIt: "Try it", use: "Use this design", freeTag: "Free", back: "All designs", sample: "This is an example. Yours will have your names, photos and words.", again: "Play the opening again",
      startT: "Who are we celebrating?", names: "Names", namesP: "Sofia, or Ana & Leo", host: "Who is inviting?", hostP: "The Rivera family", langMain: "Language of the invitation", create: "Start my invitation", busy: "One moment...",
      tabs: { edit: "Design", share: "Share", guests: "Guests", messages: "Messages", after: "After the party" }, saved: "Saved", saving: "Saving...", notSaved: "Not saved yet: ", preview: "Preview", pOpen: "Opening", pCard: "Invitation", closeP: "Back to editing",
      s1: "Design and colours", s2: "Words", s3: "Photos", s4: "Your story, step by step", s5: "When and where", s6: "Voice and music", s7: "Replies and questions", s8: "What guests can do", change: "Change the design", colours: "Colours", accent: "Your own main colour", accentR: "Use the original colour", font: "Lettering", F: { playful: "Playful", elegant: "Elegant", script: "Calligraphy", modern: "Modern", classic: "Classic", hand: "Handwritten" },
      also: "Also write it in {l}", L: { en: "English", es: "Spanish" }, inL: "In {l}", title: "Event title", message: "Message to your guests", dress: "What to wear", gift: "About gifts", note: "Good to know", noteP: "Parking, allergies, a surprise to keep...", help: "Help me write it", helpNote: "The helper uses AI. Read it and change anything before you use it.",
      photosT: "Up to 8. The first one is the main picture. Location data hidden in photos is removed.", addPhoto: "Add photos", alt: "Describe this photo (read aloud to people who can't see it)", first: "Make first", up: "Uploading...", momentsT: "Moments with a year or a date. They appear inside the opening of {n}.", mWhen: "When", mWhenP: "2015", mTitle: "What happened", mText: "A few words", mPhoto: "Photo", none: "No photo", photoN: "Photo {n}", addMoment: "Add a moment", momentsAll: "Moments with a year or a date. Guests see them as a small timeline.",
      gather: "There's a gathering to come to", gatherT: "Leave this off to simply share the news. Then there's no date, place or reply.", date: "Date", time: "Starts at", end: "Ends at", zone: "Time zone", venue: "Place", venueP: "Grandma's garden", address: "Address", online: "Link to join online", born: "Born on", hour: "At", weight: "Weight", length: "Length",
      voiceT: "A short welcome your guests can play. It never starts by itself.", rec: "Record my voice", stop: "Stop", reader: "Let the storyteller read it", readerT: "The storyteller is a computer voice and guests are told so.", listen: "Listen", tune: "Music", M: { "": "No music", party: "Ode to Joy", birthday: "Happy Birthday", canon: "Canon", garden: "Lullaby", film: "Soft chords" }, tuneT: "Old melodies that belong to everyone, played by our music box. Guests turn the sound on themselves.", ownVoice: "Your recording", aiVoice: "Storyteller (computer voice)",
      rsvpOn: "Ask guests to reply", by: "Reply by", plus: "Extra adults each guest can bring", kids: "Guests can bring children", who: "Show guests the first names of who's coming", qs: "Questions for your guests", q: "Question", qP: "Any allergies?", opts: "Answers to choose from, separated by commas (leave empty for free text)", addQ: "Add a question",
      E: { wishes: "Write wishes", photos: "Send photos", voices: "Leave voice greetings", films: "Send short videos" }, extrasT: "You approve each one before other guests see it.", games: "Party games", gamesT: "Add a Homfetti game night. Guests join from their phones with a tap.", gamesAdd: "Add party games", gamesOpen: "Open the games", gamesOff: "Remove from the invitation",
      parent: "I'm the baby's parent or guardian, or I have their OK to share this news and these photos.", pub: "Share it with your guests", pubReady: "Everything is ready.", pubB: "Open the invitation to my guests", needP: "This invitation uses {why}. Choose a plan to share it. You pay once, and your guests never pay.", WHY: { design: "a premium design", more: "more than 2 photos", photos: "guest photos", voice: "a spoken welcome", music: "music", two: "two languages", questions: "several questions", wishes: "guest wishes", films: "guest videos", voices: "voice greetings", games: "party games", album: "the memory collection" }, and: " and ",
      P: { free: "Free", ipremium: "Premium invitation", iparty: "Interactive celebration", ifull: "Full event package" }, PF: { free: "Gift cards and the Magical Birthday Adventure design, 25 guests, 2 photos and replies", ipremium: "All ten designs, 100 guests, 8 photos, voice, music and two languages", iparty: "200 guests, plus wishes, photos and voice greetings from guests", ifull: "400 guests, plus videos, party games and the memory collection, kept for 3 years" }, pay: "Continue to payment", payNote: "Payment page by Stripe. We never see your card.", off: "Paid plans open soon. Your invitation is saved.", have: "You have: {p}", plans: "Prices", paidT: "Payment received. Thank you!", paidW: "We're waiting for the payment to be confirmed. This page checks by itself.", paidF: "The payment didn't go through, and nothing was unlocked. You can try again.", bigger: "Get the {p}",
      isLive: "Your invitation is open", shareT: "Send this link. Guests open it in their browser, with no app and no account.", shareMsg: "You're invited! {title}. Open your invitation:", newsMsg: "News from {names}:", copyL: "Private link for your guests", qr: "QR code", qrSave: "Save the QR code", print: "Print a card", pause: "Pause the link", resume: "Open the link again", renew: "Replace the link", renewSure: "The old link and QR code will stop working. Tap again", unshare: "Go back to editing only", notLive: "First finish the design and open the invitation to your guests.", paused: "The link is paused. Guests can't open it now.",
      news: "News for your guests", newsT: "It appears at the top of the invitation. Homfetti doesn't send messages for you, so share it yourself after posting.", newsP: "The party moves indoors because of the rain", post: "Post it", own: "Your private organizer link", ownT: "Keep it to open this page on another device. Anyone who has it can change your invitation.", copy: "Copy", del: "Delete this invitation", delSure: "Everything will be deleted, with all replies and photos. Tap again", deleted: "Deleted.", until: "Kept until {d}, then deleted.",
      st: { yes: "Coming", maybe: "Maybe", no: "Can't come", heads: "People coming", kids: "Children", opens: "Times opened" }, noReplies: "No replies yet.", csv: "Download the list", addG: "Add someone who told you in person", dropSure: "Tap again to remove", with: "With", room: "Your plan has room for {n} people.",
      msgsT: "What your guests sent", noMsgs: "Nothing yet. When guests send wishes, photos or recordings, they wait here for your OK.", show: "Show to guests", hide: "Hide", shown: "Guests can see it", hidden: "Waiting for your OK", refresh: "Look for new ones", addOwn: "Add one yourself", keepNo: "Asked not to be moved to a family collection",
      AL: { birthday: "Birthday memory album", newborn: "Welcome album", shower: "Family wishes", wedding: "Our wedding story", anniversary: "Family memory timeline" }, afterT: "Turn the invitation into a private memory collection. The same link then shows everything you approved, and guests can keep adding photographs, letters, videos and voices.", thanks: "Your thank-you message", thanksP: "Thank you for being part of this day...", albumOn: "Open the memory collection", albumOff: "Go back to the invitation", albumIs: "The memory collection is open", zip: "Download everything", zipping: "Getting your files ready...", lane: "Move to Memory Lane", laneT: "Copies what you approved into a private family space. Only things whose sender agreed are copied.", laneMe: "Your name", laneDone: "{a} added. {b} didn't fit.", laneNone: "There's nothing to move yet.",
      hi: "You're invited", newsHi: "We have news", from: "With love, {h}", count: ["days", "hours", "minutes"], today: "It's today!", past: "What a day it was", yourTime: "{t} your time", cal: "Add to calendar", calA: "Apple or other calendar", map: "Directions", join: "Join online", wear: "What to wear", gifts: "Gifts", know: "Good to know", ourStory: "Our story", photosH: "Photos", play: "Play the welcome", pauseV: "Pause", aiSay: "Read by a computer voice", latest: "Latest news", sound: "Music on", soundOff: "Music off",
      rT: "Will you join us?", rBy: "Please reply by {d}", yes: "Yes, I'll be there", maybe: "Maybe", no: "Sorry, I can't", yn: "Your name", adults: "Adults, including you", children: "Children", withW: "Who is coming with you?", noteH: "A note for the host", send: "Send my reply", rYes: "See you there, {n}!", rMaybe: "Thanks, {n}. Tell us when you know.", rNo: "We'll miss you, {n}.", edit: "Change my reply", undoR: "Take my reply back", going: "Coming so far", closed: "Replies are closed.",
      wT: "Leave something for {n}", gardenT: "Plant a flower for the baby", wall: "From family and friends", garden: "Our garden of wishes", w: "Your words", wP: "A wish, a memory, some advice...", ph: "Add a photo", phR: "Remove photo", vo: "Record a greeting", voR: "Remove recording", fi: "Add a short video", fiR: "Remove video", look: "Your flower", agree: "Everyone in what I send agrees to it. If a child appears, their parent said yes.", keepOk: "It can also be kept in the family's private memory collection.", put: "Send it", putting: "Sending...", got: "Thank you! It appears here once the host says OK.", gotOn: "Added.", more: "Send another", takeBack: "Take back what I sent", took: "It's been removed.",
      gT: "Play together", gB: "Join the party games", privacy: "Private link. Only people who have it can see this page. Homfetti never sells your data.", made: "Make your own invitation", noOpen: "This invitation can't be opened", see: "See the details", mic: "This browser can't record. Open the link in Safari or Chrome.", micNo: "Homfetti needs your permission to use the microphone. Allow it and try again.", long: "The video can be up to one minute and 38 MB.", offline: "You seem to be offline. Check your connection and try again.", wrong: "Something went wrong. Please try again.", drop: "Remove", cancel: "Cancel", scan: "Scan to open your invitation"
    },
    es: {
      G: { startT: "¿Para quién es el regalo?", names: "Su nombre", namesP: "Isabel", host: "¿De parte de quién?", hostP: "Nico y Ana", langMain: "Idioma de la tarjeta", create: "Empezar mi tarjeta", tabs: { edit: "Tarjeta de regalo", share: "Enviar" }, pCard: "Tarjeta", sample: "Es un ejemplo. La tuya tendrá tu regalo, tus palabras y tu foto.", title: "Título de la tarjeta", message: "Tu mensaje", photosT: "Agrega una foto de ustedes, o del regalo. La primera es la foto principal. Quitamos la ubicación escondida en las fotos.", voiceT: "Un mensaje corto que puede escuchar. Nunca empieza solo.",
        pub: "Envía tu tarjeta de regalo", pubB: "Crear el enlace privado", needP: "Esta tarjeta usa {why}. Elige un plan para enviarla. Pagas una sola vez.", isLive: "Tu tarjeta de regalo está lista", shareT: "Envía este enlace. Se abre en el navegador, sin aplicación y sin cuenta. Quien tenga el enlace puede ver el código.", shareMsg: "{names}, hay un regalo para ti. Ábrelo aquí:", copyL: "Enlace privado del regalo", notLive: "Primero termina la tarjeta y crea el enlace privado.", paused: "El enlace está en pausa. El regalo no se puede abrir ahora.", ownT: "Guárdalo para abrir esta página en otro dispositivo. Quien lo tenga puede cambiar tu tarjeta.", del: "Borrar esta tarjeta", delSure: "Se borrarán la tarjeta y el código. Toca otra vez", newsHi: "Un regalo para ti", again: "Abrir la caja otra vez", made: "Haz tu propia tarjeta de regalo", scan: "Escanea para abrir tu regalo", privacy: "Enlace privado. Quien lo tenga puede ver este regalo, así que no lo compartas.", noOpen: "Este regalo no se puede abrir", until: "Se guarda hasta el {d} y luego se borra. Pide que guarden el código antes." },
      s9: "El regalo", gWhat: "¿Cuál es el regalo?", gWhatP: "Cena para dos en su lugar favorito", gCode: "Código del regalo o de la tienda (si tiene)", gPin: "PIN (si tiene)", gLink: "Página donde se usa", gUntil: "Usar antes del", gNote: "Cómo usarlo", gNoteP: "Llama para reservar. Pide la terraza.", gAbout: "Compra el regalo donde quieras y agrégalo aquí. Homfetti solo lo presenta. No vende tarjetas de regalo ni guarda dinero.", gSee: "Quien tenga el enlace privado puede ver el código. Envíalo solo a la persona que lo recibe.",
      gYour: "Tu regalo", gCodeL: "Tu código", gCopy: "Copiar el código", gCopied: "Copiado", gUse: "Ir a la página", gBy: "Úsalo antes del {d}", gOpened: "Veces abierta: {n}", gNot: "Todavía no se ha abierto", gHelp: "un mensaje corto que acompaña un regalo",
      mk: "Crea tu propia invitación", mkB: "Empezar con una invitación en blanco", mkBt: "Tus palabras, colores y letra. Enviarla es gratis.", mkU: "Subir tu propio diseño", mkUt: "Una imagen que ya hiciste. Enviarla es gratis.",
      name: "Invitaciones interactivas", tag: "Diseños divertidos para niños, elegantes para adultos y una tarjeta de regalo. Cada uno se abre a su manera. Elige uno, hazlo tuyo y comparte un enlace privado.", door: "Desde globos para un niño hasta velas para una abuela. Tus invitados abren una sorpresa y responden con un toque.", other: "English", K: { birthday: "Cumpleaños", newborn: "Recién nacidos", shower: "Baby showers", wedding: "Bodas", anniversary: "Aniversarios", gift: "Tarjetas de regalo" },
      N: { adventure: "Aventura mágica de cumpleaños", candles: "Cumpleaños elegante", mobile: "Bienvenida, pequeña vida", star: "Nuestra estrellita", bear: "La fiesta de Osito", bloom: "Un bebé que florece", romance: "Romance eterno", modern: "Historia de amor moderna", years: "Nuestra historia de amor", golden: "Recuerdos dorados", present: "La caja de regalo" },
      B: { adventure: "Revienta globos, encuentra tres pistas y sigue a Pip hasta el tesoro.", candles: "La luz de las velas revela una foto querida. Para una abuela, mamá, papá o cualquier cumpleaños que merece una noche especial.", mobile: "Gira el móvil de la cuna para conocer al bebé y levanta la cobijita.", star: "Une cinco estrellas y la foto brilla adentro.", bear: "Encuentra a cuatro amigos del bosque que juegan a las escondidas.", bloom: "Mantén presionada la regadera y el jardín crece. Cada invitado planta su flor.", romance: "Rompe el sello de cera y la tarjeta sale de un sobre forrado de rosas.", modern: "Su historia en fotos a toda página, y la fecha bajo una capa de plata.", years: "Recorre los años en fotos mientras dos anillos de oro se unen.", golden: "Una galería familiar. Cada invitado ilumina los cuadros y agrega su foto, sus palabras o su voz.", present: "Tira de una cinta de satén, abre la caja y encuentra tu mensaje con el regalo o el código que le compraste." },
      mine: "Mis invitaciones", open: "Abrir", gone: "Ya no está", remove: "Quitar", draft: "Sin compartir", live: "Compartida", coming: "Vienen {n}", waiting: "{n} esperan tu permiso", inAlbum: "Colección de recuerdos", tryIt: "Probar", use: "Usar este diseño", freeTag: "Gratis", back: "Todos los diseños", sample: "Es un ejemplo. La tuya tendrá tus nombres, tus fotos y tus palabras.", again: "Ver la apertura otra vez",
      startT: "¿A quién celebramos?", names: "Nombres", namesP: "Sofía, o Ana & Leo", host: "¿Quién invita?", hostP: "La familia Rivera", langMain: "Idioma de la invitación", create: "Empezar mi invitación", busy: "Un momento...",
      tabs: { edit: "Diseño", share: "Compartir", guests: "Invitados", messages: "Mensajes", after: "Después de la fiesta" }, saved: "Guardado", saving: "Guardando...", notSaved: "Aún sin guardar: ", preview: "Vista previa", pOpen: "Apertura", pCard: "Invitación", closeP: "Volver a editar",
      s1: "Diseño y colores", s2: "Palabras", s3: "Fotos", s4: "Tu historia, paso a paso", s5: "Cuándo y dónde", s6: "Voz y música", s7: "Respuestas y preguntas", s8: "Qué pueden hacer los invitados", change: "Cambiar el diseño", colours: "Colores", accent: "Tu propio color principal", accentR: "Usar el color original", font: "Letra", F: { playful: "Divertida", elegant: "Elegante", script: "Caligrafía", modern: "Moderna", classic: "Clásica", hand: "A mano" },
      also: "Escribirla también en {l}", L: { en: "inglés", es: "español" }, inL: "En {l}", title: "Título del evento", message: "Mensaje para tus invitados", dress: "Cómo vestirse", gift: "Sobre los regalos", note: "Bueno saberlo", noteP: "Estacionamiento, alergias, una sorpresa que guardar...", help: "Ayúdame a escribirlo", helpNote: "El ayudante usa IA. Léelo y cambia lo que quieras antes de usarlo.",
      photosT: "Hasta 8. La primera es la foto principal. Quitamos la ubicación escondida en las fotos.", addPhoto: "Agregar fotos", alt: "Describe esta foto (se lee en voz alta a quien no puede verla)", first: "Poner primera", up: "Subiendo...", momentsT: "Momentos con un año o una fecha. Aparecen en la apertura de {n}.", mWhen: "Cuándo", mWhenP: "2015", mTitle: "Qué pasó", mText: "Unas palabras", mPhoto: "Foto", none: "Sin foto", photoN: "Foto {n}", addMoment: "Agregar un momento", momentsAll: "Momentos con un año o una fecha. Los invitados los ven como una pequeña línea del tiempo.",
      gather: "Hay una reunión para asistir", gatherT: "Déjalo apagado para solo dar la noticia. Así no hay fecha, lugar ni respuesta.", date: "Fecha", time: "Empieza a las", end: "Termina a las", zone: "Zona horaria", venue: "Lugar", venueP: "El jardín de la abuela", address: "Dirección", online: "Enlace para conectarse", born: "Nació el", hour: "A las", weight: "Peso", length: "Medida",
      voiceT: "Una bienvenida corta que tus invitados pueden escuchar. Nunca empieza sola.", rec: "Grabar mi voz", stop: "Parar", reader: "Que la lea la narradora", readerT: "La narradora es una voz de computadora y los invitados lo saben.", listen: "Escuchar", tune: "Música", M: { "": "Sin música", party: "Himno a la alegría", birthday: "Cumpleaños feliz", canon: "Canon", garden: "Canción de cuna", film: "Acordes suaves" }, tuneT: "Melodías antiguas que son de todos, en nuestra caja de música. Los invitados encienden el sonido.", ownVoice: "Tu grabación", aiVoice: "Narradora (voz de computadora)",
      rsvpOn: "Pedir respuesta a los invitados", by: "Responder antes del", plus: "Adultos extra que puede traer cada invitado", kids: "Pueden traer niños", who: "Mostrar a los invitados los nombres de quienes vienen", qs: "Preguntas para tus invitados", q: "Pregunta", qP: "¿Alguna alergia?", opts: "Respuestas para elegir, separadas por comas (vacío para texto libre)", addQ: "Agregar una pregunta",
      E: { wishes: "Escribir deseos", photos: "Enviar fotos", voices: "Dejar saludos de voz", films: "Enviar videos cortos" }, extrasT: "Tú apruebas cada uno antes de que otros invitados lo vean.", games: "Juegos", gamesT: "Agrega una noche de juegos de Homfetti. Los invitados entran desde su teléfono con un toque.", gamesAdd: "Agregar juegos", gamesOpen: "Abrir los juegos", gamesOff: "Quitar de la invitación",
      parent: "Soy mamá, papá o tutor del bebé, o tengo su permiso para compartir esta noticia y estas fotos.", pub: "Compártela con tus invitados", pubReady: "Todo está listo.", pubB: "Abrir la invitación a mis invitados", needP: "Esta invitación usa {why}. Elige un plan para compartirla. Pagas una sola vez y tus invitados nunca pagan.", WHY: { design: "un diseño premium", more: "más de 2 fotos", photos: "fotos de los invitados", voice: "una bienvenida hablada", music: "música", two: "dos idiomas", questions: "varias preguntas", wishes: "deseos de los invitados", films: "videos de los invitados", voices: "saludos de voz", games: "juegos", album: "la colección de recuerdos" }, and: " y ",
      P: { free: "Gratis", ipremium: "Invitación premium", iparty: "Celebración interactiva", ifull: "Paquete completo" }, PF: { free: "Tarjetas de regalo y el diseño Aventura mágica de cumpleaños, 25 invitados, 2 fotos y respuestas", ipremium: "Los diez diseños, 100 invitados, 8 fotos, voz, música y dos idiomas", iparty: "200 invitados, más deseos, fotos y saludos de voz", ifull: "400 invitados, más videos, juegos y la colección de recuerdos, guardada 3 años" }, pay: "Ir al pago", payNote: "Página de pago de Stripe. Nunca vemos tu tarjeta.", off: "Los planes de pago abren pronto. Tu invitación está guardada.", have: "Tienes: {p}", plans: "Precios", paidT: "Pago recibido. ¡Gracias!", paidW: "Esperamos la confirmación del pago. Esta página revisa sola.", paidF: "El pago no se completó y no se activó nada. Puedes intentarlo otra vez.", bigger: "Obtener: {p}",
      isLive: "Tu invitación está abierta", shareT: "Envía este enlace. Se abre en el navegador, sin aplicación y sin cuenta.", shareMsg: "¡Tienes una invitación! {title}. Ábrela aquí:", newsMsg: "Novedades de {names}:", copyL: "Enlace privado para tus invitados", qr: "Código QR", qrSave: "Guardar el código QR", print: "Imprimir una tarjeta", pause: "Pausar el enlace", resume: "Abrir el enlace otra vez", renew: "Cambiar el enlace", renewSure: "El enlace y el QR anteriores dejarán de servir. Toca otra vez", unshare: "Volver a solo editar", notLive: "Primero termina el diseño y abre la invitación a tus invitados.", paused: "El enlace está en pausa. Los invitados no pueden abrirlo ahora.",
      news: "Novedades para tus invitados", newsT: "Aparece arriba en la invitación. Homfetti no envía mensajes por ti, así que compártela después de publicarla.", newsP: "La fiesta será adentro por la lluvia", post: "Publicar", own: "Tu enlace privado de organizador", ownT: "Guárdalo para abrir esta página en otro dispositivo. Quien lo tenga puede cambiar tu invitación.", copy: "Copiar", del: "Borrar esta invitación", delSure: "Se borrará todo, con las respuestas y las fotos. Toca otra vez", deleted: "Borrada.", until: "Se guarda hasta el {d} y luego se borra.",
      st: { yes: "Vienen", maybe: "Tal vez", no: "No pueden", heads: "Personas que vienen", kids: "Niños", opens: "Veces abierta" }, noReplies: "Todavía no hay respuestas.", csv: "Descargar la lista", addG: "Agregar a alguien que te avisó en persona", dropSure: "Toca otra vez para quitar", with: "Con", room: "Tu plan tiene lugar para {n} personas.",
      msgsT: "Lo que enviaron tus invitados", noMsgs: "Todavía nada. Los deseos, fotos y grabaciones esperan aquí tu permiso.", show: "Mostrar a los invitados", hide: "Ocultar", shown: "Los invitados lo ven", hidden: "Espera tu permiso", refresh: "Buscar nuevos", addOwn: "Agregar uno tú", keepNo: "Pidió no pasar a una colección familiar",
      AL: { birthday: "Álbum de recuerdos del cumpleaños", newborn: "Álbum de bienvenida", shower: "Deseos de la familia", wedding: "La historia de nuestra boda", anniversary: "Línea de recuerdos de la familia" }, afterT: "Convierte la invitación en una colección privada de recuerdos. El mismo enlace muestra todo lo que aprobaste, y los invitados pueden seguir agregando fotos, cartas, videos y voces.", thanks: "Tu mensaje de agradecimiento", thanksP: "Gracias por ser parte de este día...", albumOn: "Abrir la colección de recuerdos", albumOff: "Volver a la invitación", albumIs: "La colección de recuerdos está abierta", zip: "Descargar todo", zipping: "Preparando tus archivos...", lane: "Pasar a Memory Lane", laneT: "Copia lo que aprobaste a un espacio familiar privado. Solo se copia lo que cada persona permitió.", laneMe: "Tu nombre", laneDone: "Se agregaron {a}. No cupieron {b}.", laneNone: "Todavía no hay nada que pasar.",
      hi: "Tienes una invitación", newsHi: "Tenemos una noticia", from: "Con cariño, {h}", count: ["días", "horas", "minutos"], today: "¡Es hoy!", past: "Qué gran día fue", yourTime: "{t} en tu hora", cal: "Agregar al calendario", calA: "Apple u otro calendario", map: "Cómo llegar", join: "Conectarse", wear: "Cómo vestirse", gifts: "Regalos", know: "Bueno saberlo", ourStory: "Nuestra historia", photosH: "Fotos", play: "Escuchar la bienvenida", pauseV: "Pausa", aiSay: "Leído por una voz de computadora", latest: "Novedades", sound: "Encender música", soundOff: "Apagar música",
      rT: "¿Nos acompañas?", rBy: "Responde antes del {d}", yes: "Sí, ahí estaré", maybe: "Tal vez", no: "No puedo ir", yn: "Tu nombre", adults: "Adultos, contigo", children: "Niños", withW: "¿Quién viene contigo?", noteH: "Una nota para quien invita", send: "Enviar mi respuesta", rYes: "¡Nos vemos ahí, {n}!", rMaybe: "Gracias, {n}. Avísanos cuando sepas.", rNo: "Te vamos a extrañar, {n}.", edit: "Cambiar mi respuesta", undoR: "Retirar mi respuesta", going: "Ya vienen", closed: "Ya no se reciben respuestas.",
      wT: "Deja algo para {n}", gardenT: "Planta una flor para el bebé", wall: "De familia y amigos", garden: "Nuestro jardín de deseos", w: "Tus palabras", wP: "Un deseo, un recuerdo, un consejo...", ph: "Agregar una foto", phR: "Quitar la foto", vo: "Grabar un saludo", voR: "Quitar la grabación", fi: "Agregar un video corto", fiR: "Quitar el video", look: "Tu flor", agree: "Todas las personas que aparecen están de acuerdo. Si sale un niño, su mamá o papá dio permiso.", keepOk: "También se puede guardar en la colección privada de la familia.", put: "Enviar", putting: "Enviando...", got: "¡Gracias! Aparecerá aquí cuando quien invita lo apruebe.", gotOn: "Agregado.", more: "Enviar otro", takeBack: "Retirar lo que envié", took: "Se quitó.",
      gT: "A jugar juntos", gB: "Entrar a los juegos", privacy: "Enlace privado. Solo quien lo tiene puede ver esta página. Homfetti nunca vende tus datos.", made: "Haz tu propia invitación", noOpen: "Esta invitación no se puede abrir", see: "Ver los detalles", mic: "Este navegador no puede grabar. Abre el enlace en Safari o Chrome.", micNo: "Homfetti necesita tu permiso para usar el micrófono. Permítelo e inténtalo otra vez.", long: "El video puede durar hasta un minuto y pesar 38 MB.", offline: "Parece que no hay conexión. Revísala e inténtalo otra vez.", wrong: "Algo salió mal. Inténtalo otra vez.", drop: "Quitar", cancel: "Cancelar", scan: "Escanea para abrir tu invitación"
    }
  };
  // First words for each kind, so nobody starts from an empty page.
  var START = {
    en: { gift: ["For {n}", "Chosen especially for you, with all our love."], candles: ["Celebrating {n}", "Please join us for dinner, music and an evening with the people who matter most."], birthday: ["{n} is having a birthday!", "Come and celebrate with us. There will be cake, music and people who love you."], newborn: ["Welcome, {n}", "Our family has a new favourite person. We can't wait for you to meet."], shower: ["A baby shower for {n}", "A little one is on the way. Come share food, laughter and your best advice."], wedding: ["{n} are getting married", "We'd love to have you beside us on the day we say yes."], anniversary: ["Celebrating {n}", "So many years, so many stories. Come and make one more with us."] },
    es: { gift: ["Para {n}", "Elegido especialmente para ti, con todo nuestro cariño."], candles: ["Celebramos a {n}", "Te esperamos para una cena con música, junto a las personas más queridas."], birthday: ["¡{n} cumple años!", "Ven a celebrar con nosotros. Habrá pastel, música y mucho cariño."], newborn: ["Te damos la bienvenida, {n}", "Nuestra familia tiene una nueva persona favorita. Queremos que la conozcas pronto."], shower: ["Baby shower para {n}", "Viene un bebé en camino. Ven a compartir comida, risas y tus mejores consejos."], wedding: ["{n} se casan", "Queremos tenerte a nuestro lado el día en que digamos que sí."], anniversary: ["Celebramos a {n}", "Tantos años y tantas historias. Ven a crear una más con nosotros."] }
  };
  var FREE = ["adventure", "present"], RANK = ["free", "ipremium", "iparty", "ifull"], KINDS = ["birthday", "newborn", "shower", "wedding", "anniversary", "gift"], LOOKS = ["--hi", "--lo", "color-mix(in srgb,var(--hi) 55%,#fff)", "color-mix(in srgb,var(--lo) 60%,var(--hi))", "color-mix(in srgb,var(--a) 45%,#fff)", "color-mix(in srgb,var(--hi) 75%,var(--ink))"];

  // ---------- Small helpers ----------
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }
  function ui() { var u = store(UI); return u === "es" || u === "en" ? u : /^es/.test(navigator.language || "") ? "es" : "en"; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, q) { return o && o[q] !== undefined ? o[q] : ""; }); }
  // Gift cards use some words of their own. GIFT is on while a page is about one.
  var GIFT = false; function isGift(k) { return !!Z.designs[k] && Z.designs[k].kind === "gift"; }
  function t(k, o, lang, gift) { var L = T[lang || ui()], s = (gift === undefined ? GIFT : gift) && L.G[k] !== undefined ? L.G[k] : L[k]; return typeof s === "string" ? fill(s, o) : s; }
  function h() { return X.h.apply(null, arguments); }
  function btn(cls, text, fn, more) { return h("button", Object.assign({ type: "button", class: "btn " + cls, onclick: fn }, more), text); }
  function link(cls, text, href, more) { return h("a", Object.assign({ class: "btn " + cls, href: href }, more), text); }
  function answer(r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || t("wrong")); e.status = r.status; e.need = j.need; throw e; } return j; }); }
  function send(url, body) { return fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(answer, function () { throw new Error(t("offline")); }); }
  function api(body) { return send(API, Object.assign({ ui: ui() }, body)); }
  function piece(id, msg, part, key) { return fetch(API + "?ui=" + ui() + "&id=" + id + "&msg=" + msg + "&part=" + part, { headers: { "x-invite-key": key } }).then(function (r) { return r.ok ? r.blob() : answer(r); }); }
  function whole(id, msg, letter, m, key) { return Promise.all(Array.from({ length: m.parts }, function (_, i) { return piece(id, msg, letter + i, key); })).then(function (all) { return new Blob(all, { type: m.type }); }); }
  function put(id, msg, part, key, blob, tries) {
    return fetch(API + "?ui=" + ui() + "&id=" + id + "&msg=" + msg + "&part=" + part, { method: "PUT", headers: { "x-invite-key": key, "content-type": "application/octet-stream" }, body: blob }).then(answer, function () { throw new Error(t("offline")); })
      .catch(function (e) { if (tries === 0 || (e.status && e.status < 500)) throw e; return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return put(id, msg, part, key, blob, (tries || 3) - 1); }); });
  }
  function putAll(id, msg, letter, key, blob) { var n = Math.ceil(blob.size / PART), i = 0; return (function go() { if (i >= n) return Promise.resolve(n); return put(id, msg, letter + i, key, blob.slice(i * PART, ++i * PART)).then(go); })(); }
  function mineAll() { return store(STORE) || {}; }
  function keep(id, x) { var m = mineAll(); if (x) m[id] = x; else delete m[id]; store(STORE, m); }
  function money(n, cur) { try { return cur.toUpperCase() + " " + new Intl.NumberFormat("en", { style: "currency", currency: cur.toUpperCase(), currencyDisplay: "narrowSymbol", minimumFractionDigits: n % 100 ? 2 : 0 }).format(n / 100); } catch (e) { return cur.toUpperCase() + " " + (n / 100).toFixed(2); } }
  function dayOf(ms, lang) { return new Date(ms).toLocaleDateString(lang || ui(), { year: "numeric", month: "long", day: "numeric" }); }
  function sure(b, ask, fn) { b.addEventListener("click", function () { if (b.dataset.sure) return fn(b); var was = b.textContent; b.dataset.sure = "1"; b.textContent = ask; setTimeout(function () { delete b.dataset.sure; if (b.isConnected && !b.disabled) b.textContent = was; }, 5000); }); return b; }
  function save(name, blob) { var a = h("a", { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); }
  function still() { return window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches; }
  function qrSvg(url) { var q = qrcode(0, "M"); q.addData(url); q.make(); return q; }
  // Wall-clock time in a time zone, as the moment it happens.
  function local(ms, zone) { var p = {}; new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms).forEach(function (x) { p[x.type] = x.value; }); return [p.year + "-" + p.month + "-" + p.day, p.hour + ":" + p.minute]; }
  function epoch(day, time, zone) { var want = Date.parse(day + "T" + (time || "00:00") + ":00Z"), at = want; for (var i = 0; i < 3; i++) { var l = local(at, zone); at += want - Date.parse(l[0] + "T" + l[1] + ":00Z"); } return at; }
  function fmt(day, o, lang) { return new Intl.DateTimeFormat(lang, Object.assign({ timeZone: "UTC" }, o)).format(Date.parse(day + "T12:00:00Z")); }
  function clock(ms, zone, lang, name) { return new Intl.DateTimeFormat(lang, Object.assign({ hour: "numeric", minute: "2-digit", timeZone: zone }, name ? { timeZoneName: "short" } : {})).format(ms); }
  function lines(v, lang) {
    var f = v.facts || {}, on = v.gather && v.date, long = { weekday: "long", month: "long", day: "numeric", year: "numeric" };
    return { what: v.names, day: on ? fmt(v.date, { month: "long", day: "numeric", year: "numeric" }, lang) : f.born ? fmt(f.born, { month: "long", day: "numeric", year: "numeric" }, lang) : "", when: on ? fmt(v.date, long, lang) + (v.time ? ", " + clock(epoch(v.date, v.time, v.zone), v.zone, lang) : "") : "", where: v.gather ? v.venue || v.address || (v.online ? t("join", null, lang) : "") : "", born: f.born ? fmt(f.born, { month: "long", day: "numeric", year: "numeric" }, lang) : "", hour: f.hour ? clock(Date.parse("2020-01-01T" + f.hour + ":00Z"), "UTC", lang) : "" };
  }

  // ---------- Sound: nothing plays until someone asks for it ----------
  var ac = null, voice = null;
  function tune(name) { if (!name) { if (window.HomfettiCards) window.HomfettiCards.music(ac, ""); return; } try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); window.HomfettiLetters.session("playback"); window.HomfettiCards.music(ac, name, .3); } catch (e) {} }
  function hush() { tune(""); if (voice) { voice.pause(); voice = null; } }
  function sound(blob, end) { if (voice) { voice.pause(); voice = null; } var a = new Audio(URL.createObjectURL(blob)); voice = a; window.HomfettiLetters.session("playback"); a.onended = function () { if (voice === a) voice = null; if (end) end(); }; a.play().catch(function () { if (end) end(); }); return a; }
  // Records from the microphone. done(null) when it can't.
  function recorder(max, out, err) {
    var live = null, got = null, box = h("div", { class: "stack" });
    function draw(label, again) {
      var time = h("span", { class: "small muted", role: "status" }), b;
      box.replaceChildren(got ? h("audio", { controls: true, src: got.url }) : "", h("div", { class: "row" }, b = btn("sm ghost", label, function () {
        err(""); if (live) return live.stop();
        if (!navigator.mediaDevices || !window.MediaRecorder) return err(t("mic"));
        hush(); b.disabled = true; window.HomfettiLetters.session("play-and-record");
        navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (s) {
          b.disabled = false; var type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].filter(function (z) { return MediaRecorder.isTypeSupported(z); })[0], bits = [], t0 = Date.now(), r = new MediaRecorder(s, Object.assign({ audioBitsPerSecond: 64000 }, type ? { mimeType: type } : {}));
          var tick = setInterval(function () { var n = Math.floor((Date.now() - t0) / 1000); time.textContent = Math.floor(n / 60) + ":" + ("0" + n % 60).slice(-2) + " / " + Math.floor(max / 60) + ":" + ("0" + max % 60).slice(-2); if ((n >= max || !box.isConnected) && r.state !== "inactive") r.stop(); }, 300);
          r.ondataavailable = function (e) { if (e.data.size) bits.push(e.data); };
          r.onstop = function () { clearInterval(tick); live = null; s.getTracks().forEach(function (z) { z.stop(); }); window.HomfettiLetters.session("playback"); var ty = /webm/.test(r.mimeType || type) ? "audio/webm" : "audio/mp4", z = new Blob(bits, { type: ty }); if (z.size && box.isConnected) { got = { blob: z, type: ty, secs: Math.min(max, Math.ceil((Date.now() - t0) / 1000)), url: URL.createObjectURL(z) }; out(got); } draw(label, again); };
          live = r; r.start(1000); b.textContent = t("stop"); b.classList.add("live");
        }, function () { b.disabled = false; err(t("micNo")); });
      }), got && again ? btn("xs ghost", again, function () { got = null; out(null); draw(label, again); }) : null, time));
    }
    return { box: box, draw: draw };
  }

  // ---------- The invitation itself: what a guest sees. Also used for examples and the live preview. ----------
  var SAMPLE = {
    adventure: ["Sofia", ["party", "park"], "2027-06-12", "15:00"], candles: ["Isabel", ["roses.jpg"], "2027-09-18", "19:30"], mobile: ["Mateo", ["baby"], "", ""], star: ["Lucía", ["baby"], "", ""], bear: ["Emma", ["park"], "2027-05-08", "14:00"], bloom: ["Olivia", ["backyard"], "2027-04-24", "13:00"], romance: ["Ana & Leo", ["garden.jpg"], "2027-08-21", "16:00"], modern: ["Maya & Tom", ["river.jpg", "house.jpg", "wave.jpg"], "2027-10-02", "17:00"], years: ["Carmen & Luis", ["ship.jpg", "bloom.jpg", "oak.jpg", "dusk.jpg"], "2027-07-17", "18:00"], golden: ["Rosa & Pedro", ["pair.jpg", "family.jpg"], "2027-11-06", "13:00"], present: ["Isabel", ["roses.jpg"], "", ""]
  };
  function sample(k, lang) {
    var s = SAMPLE[k], d = Z.designs[k], es = lang === "es", st = START[lang][k] || START[lang][d.kind], news = d.kind === "newborn" || d.kind === "gift", words = {}, modern = k === "modern",
      M = modern ? (es ? [["2019", "Nos conocimos", "En una fila larguísima para comprar café."], ["2022", "Nuestra casa", "Dos plantas, un sofá prestado y mucha risa."], ["2026", "La pregunta", "Junto al mar, con mucho viento."]] : [["2019", "We met", "In a very long line for coffee."], ["2022", "Our first home", "Two plants, a borrowed sofa and a lot of laughter."], ["2026", "The question", "By the sea, in a strong wind."]])
        : es ? [["1977", "Nos conocimos", "En el último barco a casa."], ["1981", "Nuestro primer jardín", "Todavía florece cada verano."], ["1996", "Una familia grande", "La mesa nunca volvió a estar vacía."], ["Hoy", "Seguimos aquí", "Y falta lo mejor."]] : [["1977", "We met", "On the last ferry home."], ["1981", "Our first garden", "It still blooms every summer."], ["1996", "A bigger family", "The table was never empty again."], ["Today", "Still here", "And the best is still to come."]],
      place = { candles: ["The Rose Room", "El Salón de las Rosas"], romance: ["The Old Orangery", "El Invernadero"], modern: ["Harbour Hall", "Casa del Puerto"], years: ["The Garden Terrace", "La Terraza"] }[k] || ["Grandma's garden", "El jardín de la abuela"];
    words[lang] = { title: k === "candles" ? es ? "Los 80 años de Isabel" : "Isabel\u2019s 80th birthday" : fill(st[0], { n: s[0] }), message: st[1], dress: "", gift: "", note: "", thanks: "" };
    var adds = k === "golden" ? [{ id: "a", by: es ? "Tía Elena" : "Aunt Elena", text: es ? "Bailaban en la cocina todos los domingos." : "They danced in the kitchen every Sunday.", look: 1 }, { id: "b", by: "Nico", text: es ? "Mi abuelo me enseñó a silbar." : "Grandpa taught me how to whistle.", look: 2 }] : k === "bloom" ? [0, 1, 2, 3, 4].map(function (i) { return { id: "w" + i, by: ["Marta", "Joel", "Inés", "Sam", "Abuela"][i], look: i, text: (es ? ["Que nunca te falte un abrazo.", "Bienvenida al equipo.", "Que rías mucho.", "Te enseñaré a nadar.", "Ya te quiero."] : ["May you always have a hug nearby.", "Welcome to the team.", "May you laugh a lot.", "I'll teach you to swim.", "I love you already."])[i] }; }) : [];
    return { id: "sample", sample: true, design: k, kind: d.kind, kids: d.kind === "newborn", present: k === "present" ? { what: es ? "Cena para dos en El Salón de las Rosas" : "Dinner for two at The Rose Room", code: "ROSE-2027-0918", pin: "", link: "", until: "2027-12-31", note: es ? "Llama para reservar. Pide la mesa junto a la ventana." : "Call to book. Ask for the table by the window." } : {}, lang: lang, langs: [lang], words: words, names: s[0], host: k === "present" ? es ? "Nico y Ana" : "Nico and Ana" : es ? "La familia" : "The family", pal: 0, accent: "", font: "", tune: d.tune, gather: !news, date: s[2], time: s[3], end: "", zone: "America/Toronto", venue: news ? "" : place[es ? 1 : 0], address: "", online: "", facts: d.kind === "newborn" ? { born: "2027-03-14", hour: "06:42", weight: "3.4 kg", length: "51 cm" } : {}, rsvp: { on: !news, by: "", plus: 2, kids: true, who: false }, questions: [], moments: k === "years" ? M.map(function (m, i) { return { when: m[0], title: m[1], text: m[2], photo: i }; }) : k === "modern" ? M.slice(0, 3).map(function (m, i) { return { when: m[0], title: m[1], text: m[2], photo: i }; }) : [], photos: s[1].map(function (p, i) { return { n: i, alt: "", spot: p }; }), narr: null, extras: k === "golden" || k === "bloom" ? ["wishes"] : [], adds: adds, news: [], album: false, group: "" };
  }
  var BABY = '<rect width="200" height="200" fill="#f7e3d3"/><circle cx="100" cy="96" r="52" fill="#f2c7a5"/><circle cx="49" cy="100" r="10" fill="#f2c7a5"/><circle cx="151" cy="100" r="10" fill="#f2c7a5"/><path d="M92 45q10-16 20-2t-8 8" fill="none" stroke="#7a4a2c" stroke-width="5" stroke-linecap="round"/><path d="M70 98q9 8 18 0M112 98q9 8 18 0" fill="none" stroke="#5b3a2a" stroke-width="4" stroke-linecap="round"/><path d="M90 122q10 9 20 0" fill="none" stroke="#b5654d" stroke-width="4" stroke-linecap="round"/><circle cx="68" cy="114" r="9" fill="#ea9f88" opacity=".6"/><circle cx="132" cy="114" r="9" fill="#ea9f88" opacity=".6"/><path d="M20 200q10-52 80-52t80 52z" fill="#8fbcd0"/><path d="M44 160q56 26 112 0" fill="none" stroke="#fff" stroke-width="6"/>';

  function paint(root, v) {
    var d = Z.designs[v.design], p = Object.assign({}, d.pals[v.pal || 0]); if (v.accent) p.hi = v.accent;
    root.setAttribute("style", Object.keys(p).map(function (k) { return "--" + k + ":" + p[k]; }).join(";") + ";--on:" + on(p.a) + ";--onhi:" + on(p.hi) + ";--link:" + (dark(p.hi, p.paper) ? p.hi : p.ink)); root.className = "iv " + (d.grown ? "grown " : "") + "d-" + v.design + " f-" + (v.font || d.font);
  }
  function lum(c) { var n = [1, 3, 5].map(function (i) { var x = parseInt(c.substr(i, 2), 16) / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * n[0] + .7152 * n[1] + .0722 * n[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function on(c) { return ratio(c, "#ffffff") >= ratio(c, "#1f1720") ? "#ffffff" : "#1f1720"; }
  function dark(c, paper) { return ratio(c, paper) >= 4.5; }

  // o: { key, lang, sample, preview, cover, start: "open" | "card" }
  function invitation(v, o) {
    var root = h("article"), lang = o.lang || v.lang, seen = {}, musicOn = false, alive = 0, first = v.photos[0];
    if (v.langs.indexOf(lang) < 0) lang = v.lang;
    paint(root, v); root.lang = lang; fonts();
    function w(k) { return (v.words[lang] || {})[k] || (v.words[v.lang] || {})[k] || ""; }
    function T1(k, d) { return t(k, d, lang, v.kind === "gift"); }
    function photo(n, cls) {
      var p = v.photos.filter(function (x) { return x.n === n; })[0], el;
      if (p && p.spot && /jpg$/.test(p.spot)) return h("img", { class: cls || null, alt: p.alt, src: "img/invites/" + p.spot, decoding: "async" });
      if (p && p.spot) { el = h("span", { class: (cls || "") + " iv-spot", role: "img", "aria-label": p.alt || null }); if (p.spot === "baby") el.innerHTML = Z.svg(BABY, "0 0 200 200"); else { el.append(window.HomfettiCards.place(p.spot)); [].forEach.call(el.querySelectorAll("svg"), function (s) { s.setAttribute("preserveAspectRatio", "xMidYMid slice"); }); } return el; }
      el = h("img", { class: cls || null, alt: p ? p.alt : "" }); if (p) load(el, "host", "p" + n); return el;
    }
    function load(el, msg, part) { var k = msg + part; (seen[k] = seen[k] || piece(v.id, msg, part, o.key).then(function (b) { return URL.createObjectURL(new Blob([b], { type: "image/jpeg" })); })).then(function (u) { el.src = u; }, function () { delete seen[k]; el.classList.add("lost"); }); }
    function addPhoto(m, cls) { var el = h("img", { class: cls || null, alt: m.text ? "" : m.by }); load(el, m.id, "p0"); return el; }
    function playAdd(m, end) { if (o.sample) return end && end(); whole(v.id, m.id, "v", m.voice, o.key).then(function (b) { sound(b, end); }, function (e) { X.toast(e.message); if (end) end(); }); }
    function cta(cls, text, fn, more) { return h("button", Object.assign({ type: "button", class: "iv-btn " + cls, onclick: fn }, more), text); }

    function bar(opening) {
      if (o.cover) return null;
      return h("div", { class: "iv-top" }, v.tune ? cta("quiet", musicOn ? T1("soundOff") : T1("sound"), function (e) { musicOn = !musicOn; tune(musicOn ? v.tune : ""); e.currentTarget.textContent = musicOn ? T1("soundOff") : T1("sound"); e.currentTarget.setAttribute("aria-pressed", String(musicOn)); }, { "aria-pressed": String(musicOn) }) : null,
        v.langs.length > 1 ? cta("quiet", lang === "es" ? "English" : "Español", function () { lang = lang === "es" ? "en" : "es"; root.lang = lang; if (o.onlang) o.onlang(lang); (opening ? open : card)(); }, { lang: lang === "es" ? "en" : "es" }) : null);
    }
    function open() {
      alive++; var words = Z.words[lang], stage = h("section", { class: "iv-stage", "aria-label": w("title") || v.names });
      var c = { v: v, h: X.h, w: function (k, d) { return fill(words[k], d); }, words: function (k) { var s = w(k); return k === "title" && s.indexOf(v.names) >= 0 ? T1(v.gather ? "hi" : "newsHi") : s; }, title: w("title") === v.names ? "" : w("title"), photo: photo, addPhoto: addPhoto, lines: lines(v, lang), still: still(), cover: !!o.cover, play: playAdd, done: function () { if (!o.cover) { card(); root.scrollIntoView({ block: "start" }); var q = root.querySelector("h1,.iv-names"); if (q) q.focus({ preventScroll: true }); if (o.onopen) o.onopen(); } } };
      stage.append(Z.scene(v.design, c));
      root.replaceChildren(h("div", { class: "iv-open" + (o.cover ? " cover" : "") }, bar(true), stage, o.cover ? null : h("div", { class: "iv-skip" }, cta("quiet", v.kind === "gift" ? words.presentSkip : words.skip, c.done))));
      if (o.cover) { stage.inert = true; }
    }

    // ---- The details ----
    function sect(title, kids, cls) { return h("section", { class: "iv-sec " + (cls || "") }, title ? h("h2", { text: title }) : null, kids); }
    function card() {
      alive++; var me = alive, L = lines(v, lang), kids = [];
      var hero = h("header", { class: "iv-hero" }, h("div", { class: "iv-orn", "aria-hidden": "true" }), first ? h("div", { class: "iv-main" }, photo(first.n, "iv-face")) : v.kind === "gift" ? null : h("div", { class: "iv-main mono", "aria-hidden": "true" }, h("span", { class: "iv-mono", text: Z.initials(v) })),
        h("p", { class: "iv-kick", text: v.album ? t("AL", null, lang)[v.kind] : T1(v.gather ? "hi" : "newsHi") }), h("h1", { class: "iv-names", tabindex: "-1", text: w("title") || v.names }), h("p", { class: "iv-msg", text: v.album ? w("thanks") || w("message") : w("message") }), h("p", { class: "iv-from", text: T1("from", { h: v.host }) }));
      hero.querySelector(".iv-orn").innerHTML = ornament(v.design);
      if (v.narr && !v.album) kids.push(welcome());
      if (v.kind === "gift") kids.push(gift());
      if (v.news.length) kids.push(sect(T1("latest"), h("ul", { class: "iv-news" }, v.news.slice().reverse().map(function (n) { return h("li", null, h("p", { text: n.text }), h("small", { text: dayOf(n.at, lang) })); }))));
      var f = v.facts || {}, born = [["born", L.born], ["hour", L.hour], ["weight", f.weight], ["length", f.length]].filter(function (x) { return x[1] && v.kind === "newborn"; });
      if (born.length) kids.push(h("dl", { class: "iv-facts" }, born.map(function (x) { return h("div", null, h("dt", { text: T1(x[0]) }), h("dd", { text: x[1] })); })));
      if (v.gather && !v.album) kids.push(whenWhere(L, me));
      if (v.album) kids.push(wall(true), addForm(true));
      if (v.moments.length) kids.push(sect(T1("ourStory"), h("ol", { class: "iv-line" }, v.moments.map(function (m) { return h("li", null, m.photo === null ? null : photo(m.photo), h("div", null, m.when ? h("small", { text: m.when }) : null, m.title ? h("b", { text: m.title }) : null, m.text ? h("p", { text: m.text }) : null)); }))));
      var used = v.moments.map(function (m) { return m.photo; }), rest = v.photos.slice(1).filter(function (p) { return used.indexOf(p.n) < 0; });
      if (rest.length) kids.push(sect(T1("photosH"), h("div", { class: "iv-photos n" + Math.min(rest.length, 4) }, rest.map(function (p) { return photo(p.n); }))));
      if (!v.album) {
        var info = [["wear", w("dress")], ["gifts", w("gift")], ["know", w("note")]].filter(function (x) { return x[1]; });
        if (info.length) kids.push(h("dl", { class: "iv-info" }, info.map(function (x) { return h("div", null, h("dt", { text: T1(x[0]) }), h("dd", { text: x[1] })); })));
        if (v.rsvp.on) kids.push(replyBox());
        if (v.extras.length) { kids.push(wall(false)); kids.push(addForm(false)); }
      }
      if (v.group) kids.push(sect(T1("gT"), h("a", { class: "iv-btn", href: "#/g/" + v.group + "/games", onclick: function (e) { if (o.sample || o.preview) e.preventDefault(); } }, T1("gB")), "iv-games"));
      root.replaceChildren(h("div", { class: "iv-page" }, bar(false), h("div", { class: "iv-paper" }, hero, kids), h("footer", { class: "iv-end" }, v.album ? null : cta("quiet", T1("again"), open), h("p", { text: T1("privacy") }), o.sample || o.preview ? null : h("a", { href: "#/invites", text: T1("made") }))));
    }
    function gift() { // what's inside: bought somewhere else, only presented here
      var g = v.present || {}, b, code = g.code ? h("div", { class: "iv-code" }, h("span", { text: T1("gCodeL") }), h("b", { text: g.code }), g.pin ? h("span", { text: "PIN: " + g.pin }) : null) : null;
      return h("section", { class: "iv-gift" }, h("h2", { text: T1("gYour") }), h("p", { class: "what", text: g.what || "" }), code, code || g.link ? h("div", { class: "iv-acts" },
        code ? b = cta("", T1("gCopy"), function () { X.copy(g.code, T1("gCopied")); }) : null, /^https:\/\//.test(g.link || "") ? h("a", { class: "iv-btn quiet", target: "_blank", rel: "noopener noreferrer", href: g.link }, T1("gUse")) : null) : null,
        g.note ? h("p", { class: "iv-msg", text: g.note }) : null, g.until ? h("p", { class: "iv-soft", text: T1("gBy", { d: fmt(g.until, { month: "long", day: "numeric", year: "numeric" }, lang) }) }) : null);
    }
    function welcome() {
      var b, el = null, box = h("div", { class: "iv-voice" }, b = cta("", T1("play"), function () {
        if (el && voice === el) { if (el.paused) { el.play(); b.textContent = T1("pauseV"); } else { el.pause(); b.textContent = T1("play"); } return; }
        b.disabled = true; whole(v.id, "host", "v", v.narr, o.key).then(function (z) { b.disabled = false; b.textContent = T1("pauseV"); el = sound(z, function () { el = null; b.textContent = T1("play"); }); }, function (e) { b.disabled = false; X.toast(e.message); });
      }), v.narr.ai ? h("small", { text: T1("aiSay") }) : null); return box;
    }
    function whenWhere(L, me) {
      var start = v.date ? epoch(v.date, v.time, v.zone) : 0, mineZ = "", ends = v.time && v.end ? epoch(v.date, v.end, v.zone) : 0, out = [];
      if (ends && ends <= start) ends += 864e5; try { mineZ = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
      if (v.date) {
        var other = v.time && mineZ && clock(start, mineZ, lang) !== clock(start, v.zone, lang), cd = h("div", { class: "iv-count", role: "timer" });
        (function tick() { if (alive !== me) return; var ms = start - Date.now(), nums = [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60], sameDay = local(Date.now(), v.zone)[0] === v.date;
          if (ms <= 0 || (sameDay && !v.time)) cd.replaceChildren(h("b", { class: "say", text: T1(sameDay ? "today" : "past") })); else { cd.replaceChildren.apply(cd, nums.map(function (n, i) { return h("span", null, h("b", { text: String(n) }), h("small", { text: T1("count")[i] })); })); }
          if (ms > -864e5) setTimeout(tick, 20000); })();
        var cal = h("details", { class: "iv-cal" }, h("summary", { text: T1("cal") }), h("div", null, h("a", { target: "_blank", rel: "noopener", href: google(start, ends) }, "Google"), h("a", { target: "_blank", rel: "noopener", href: outlook(start, ends) }, "Outlook"), h("button", { type: "button", onclick: function () { save("homfetti.ics", new Blob([ics(start, ends)], { type: "text/calendar" })); } }, T1("calA"))));
        out.push(h("div", { class: "iv-when" }, h("p", { class: "iv-big", text: fmt(v.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" }, lang) }), v.time ? h("p", null, clock(start, v.zone, lang, !ends) + (ends ? " – " + clock(ends, v.zone, lang, true) : "")) : null, other ? h("p", { class: "iv-soft", text: T1("yourTime", { t: clock(start, mineZ, lang) }) }) : null, cd, cal));
      }
      var spot = [v.venue, v.address].filter(Boolean).join(", ");
      if (spot || v.online) out.push(h("div", { class: "iv-where" }, v.venue ? h("p", { class: "iv-big", text: v.venue }) : null, v.address ? h("p", { text: v.address }) : null, h("div", { class: "iv-acts" }, v.address ? h("a", { class: "iv-btn quiet", target: "_blank", rel: "noopener", href: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(spot) }, T1("map") + " (Google)") : null, v.address ? h("a", { class: "iv-btn quiet", target: "_blank", rel: "noopener", href: "https://maps.apple.com/?q=" + encodeURIComponent(spot) }, T1("map") + " (Apple)") : null, v.online ? h("a", { class: "iv-btn quiet", target: "_blank", rel: "noopener noreferrer", href: v.online }, T1("join")) : null)));
      return h("section", { class: "iv-ww" }, out);
    }
    function stamp(ms) { return new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ""); }
    function span(start, ends) { if (v.time) return [stamp(start), stamp(ends || start + 3 * 36e5)]; var d = v.date.replace(/-/g, ""); return [d, new Date(Date.parse(v.date + "T00:00:00Z") + 864e5).toISOString().slice(0, 10).replace(/-/g, "")]; }
    function here() { return o.sample || o.preview ? "" : location.href; }
    function google(a, b) { return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(w("title") || v.names) + "&dates=" + span(a, b).join("/") + "&location=" + encodeURIComponent([v.venue, v.address].filter(Boolean).join(", ") || v.online) + "&details=" + encodeURIComponent(here()); }
    function outlook(a, b) { return "https://outlook.live.com/calendar/0/deeplink/compose?rru=addevent&subject=" + encodeURIComponent(w("title") || v.names) + (v.time ? "&startdt=" + new Date(a).toISOString() + "&enddt=" + new Date(b || a + 3 * 36e5).toISOString() : "&allday=true&startdt=" + v.date) + "&location=" + encodeURIComponent([v.venue, v.address].filter(Boolean).join(", ") || v.online) + "&body=" + encodeURIComponent(here()); }
    function ics(a, b) {
      function e(s) { return String(s).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1"); } var s = span(a, b), D = v.time ? "" : ";VALUE=DATE";
      return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hommely//Homfetti//EN", "BEGIN:VEVENT", "UID:" + v.id + "@hommely.co", "DTSTAMP:" + stamp(Date.now()), "DTSTART" + D + ":" + s[0], "DTEND" + D + ":" + s[1], "SUMMARY:" + e(w("title") || v.names), "LOCATION:" + e([v.venue, v.address].filter(Boolean).join(", ") || v.online), "DESCRIPTION:" + e(here()), "END:VEVENT", "END:VCALENDAR"].map(function (l) { return l.replace(/(.{60})(?=.)/g, "$1\r\n "); }).join("\r\n") + "\r\n";
    }

    function replyBox() {
      var box = h("div", { class: "iv-reply" }), old = (store(MINE) || {})[v.id];
      function done(r) {
        box.replaceChildren(h("h2", { tabindex: "-1", text: T1(r.answer === "yes" ? "rYes" : r.answer === "maybe" ? "rMaybe" : "rNo", { n: r.name.split(" ")[0] }) }), r.answer !== "no" ? h("p", { text: T1("adults") + ": " + r.adults + (r.kids ? " · " + T1("children") + ": " + r.kids : "") }) : "",
          h("div", { class: "iv-acts" }, cta("quiet", T1("edit"), function () { form(r); }), sure(cta("quiet", T1("undoR")), T1("dropSure"), function () { api({ op: "unreply", id: v.id, reply: old.reply, secret: old.secret }).then(function () { var m = store(MINE) || {}; delete m[v.id]; store(MINE, m); old = null; v.reply = null; form({}); X.toast(T1("took")); }, function (e) { X.toast(e.message); }); })));
      }
      function form(r) {
        var d = Object.assign({ answer: "", name: "", adults: 1, kids: 0, with: "", said: {}, note: "" }, r), more = h("div", { class: "stack" }), err = h("p", { class: "iv-err", role: "alert" }), go;
        function num(key, label, lo, hi) { var s = h("select", { onchange: function (e) { d[key] = +e.target.value; } }, Array.from({ length: hi - lo + 1 }, function (_, i) { return h("option", { value: lo + i, selected: d[key] === lo + i || null }, String(lo + i)); })); return h("label", null, label, s); }
        function show() {
          var yes = d.answer !== "no"; more.hidden = !d.answer;
          more.replaceChildren.apply(more, [inp(d, "name", T1("yn"), { maxlength: 60, required: true, autocomplete: "name" })].concat(yes && (v.rsvp.plus || v.rsvp.kids) ? [h("div", { class: "iv-two" }, v.rsvp.plus ? num("adults", T1("adults"), 1, 1 + v.rsvp.plus) : null, v.rsvp.kids ? num("kids", T1("children"), 0, 10) : null), inp(d, "with", T1("withW"), { maxlength: 160 })] : [])
            .concat(yes ? v.questions.map(function (q) { if (!q.opts.length) return inp(d.said, q.id, q.q, { maxlength: 240 }); return h("label", null, q.q, h("select", { onchange: function (e) { d.said[q.id] = e.target.value; } }, [h("option", { value: "" }, "")].concat(q.opts.map(function (x) { return h("option", { value: x, selected: d.said[q.id] === x || null }, x); })))); }) : [])
            .concat([inp(d, "note", T1("noteH"), { maxlength: 300, rows: 2 }, "textarea"), err, go = h("button", { type: "submit", class: "iv-btn" }, T1("send"))]));
        }
        var pick = h("div", { class: "iv-pick", role: "group", "aria-label": T1("rT") }, ["yes", "maybe", "no"].map(function (k) { return h("button", { type: "button", "aria-pressed": String(d.answer === k), onclick: function (e) { d.answer = k; [].forEach.call(pick.children, function (b) { b.setAttribute("aria-pressed", String(b === e.currentTarget)); }); show(); } }, T1(k)); }));
        var fm = h("form", { class: "stack", onsubmit: function (e) {
          e.preventDefault(); err.textContent = ""; if (o.sample || o.preview) { v.reply = d; return done(d); }
          go.disabled = true; api(Object.assign({ op: "reply", id: v.id, key: o.key }, d, old ? { reply: old.reply, secret: old.secret } : { reply: "", secret: "" })).then(function (x) { if (x.secret) { old = { reply: x.reply, secret: x.secret }; var m = store(MINE) || {}; m[v.id] = old; store(MINE, m); } v.reply = d; done(d); var q = box.querySelector("h2"); q.focus({ preventScroll: true }); box.scrollIntoView({ block: "center" }); }).catch(function (x) { go.disabled = false; err.textContent = x.message; });
        } }, h("h2", { text: T1("rT") }), v.rsvp.by ? h("p", { text: T1("rBy", { d: fmt(v.rsvp.by, { month: "long", day: "numeric" }, lang) }) }) : null, pick, more);
        if (!old && v.reply == null && v.rsvp.by && new Date().toISOString().slice(0, 10) > v.rsvp.by && Date.now() > Date.parse(v.rsvp.by + "T00:00:00Z") + 2 * 864e5 && !o.sample) fm = h("p", { text: T1("closed") });
        box.replaceChildren(fm); show();
      }
      if (v.reply) done(v.reply); else { old = null; form({}); }
      return h("section", { class: "iv-sec" }, box, v.going && v.going.length ? h("p", { class: "iv-soft" }, h("b", { text: T1("going") + ": " }), v.going.join(", ")) : null);
    }
    function inp(d, key, label, attrs, tag) { var i = h(tag || "input", Object.assign({ oninput: function (e) { d[key] = e.target.value; } }, attrs)); i.value = d[key] || ""; return h("label", null, label, i); }

    // ---- What guests leave behind. In "A Baby Is Blooming" every wish is a flower in the garden. ----
    function look(m) { return LOOKS[(m.look || 0) % 6]; }
    function bloomOf(m) { var c = look(m), s = h("span", { class: "iv-flower", "aria-hidden": "true" }); s.innerHTML = Z.svg('<path d="M50 48V118" stroke="var(--a)" stroke-width="5" stroke-linecap="round"/><path d="M50 92q22-2 26-20-24-2-26 20" fill="var(--a)"/><g transform="translate(50 42)">' + Z.flower(m.look || 0, c.charAt(0) === "-" ? "var(" + c + ")" : c, "#f2d38b") + "</g>", "0 0 100 120"); return s; }
    function wall(all) {
      if (!v.adds.length) return all ? null : h("div", { hidden: true });
      var gard = v.design === "bloom", list = v.adds.slice().sort(function (a, b) { return (a.when || "9").localeCompare(b.when || "9") || a.at - b.at; });
      return sect(T1(gard ? "garden" : "wall"), h("ul", { class: "iv-wall" + (gard ? " garden" : "") }, list.map(function (m) {
        var pl = null; if (m.voice) pl = cta("quiet", "▶ " + T1("listen"), function () { pl.disabled = true; playAdd(m, function () { pl.disabled = false; }); });
        var film = null; if (m.film) film = h("div", null, cta("quiet", "▶ Video", function (e) { var b = e.currentTarget; b.disabled = true; whole(v.id, m.id, "f", m.film, o.key).then(function (z) { hush(); film.replaceChildren(h("video", { controls: true, playsinline: true, src: URL.createObjectURL(z) })); film.firstChild.play().catch(function () {}); }, function (x) { b.disabled = false; X.toast(x.message); }); }));
        return h("li", null, gard ? bloomOf(m) : null, m.photo ? addPhoto(m) : null, h("div", null, m.when ? h("small", { text: m.when }) : null, m.text ? h("p", { text: m.text }) : null, pl, film, h("b", { text: m.by })));
      })), "iv-from-all");
    }
    function addForm(all) {
      var can = all ? ["wishes", "photos", "voices", "films"] : v.extras, box = h("div");
      function mineOf() { return (store(SENT) || []).filter(function (x) { return x.id === v.id; }); }
      function backs() { var l = mineOf(); return l.length && !o.preview ? h("div", { class: "iv-acts" }, l.map(function (x, i) { return sure(cta("quiet", T1("takeBack") + (l.length > 1 ? " (" + (i + 1) + ")" : "")), T1("dropSure"), function () { api({ op: "undo", id: v.id, add: x.add, secret: x.secret }).catch(function (e) { if (e.status !== 404) throw e; }).then(function () { store(SENT, (store(SENT) || []).filter(function (q) { return q.add !== x.add; })); v.adds = v.adds.filter(function (q) { return q.id !== x.add; }); X.toast(T1("took")); card(); }, function (e) { X.toast(e.message); }); }); })) : null; }
      function form() { box.replaceChildren(wishForm({ v: v, lang: lang, can: can, demo: o.sample || o.preview, who: { id: v.id, key: o.key }, secret: o.key, done: function (r) { box.replaceChildren(h("div", { class: "stack", role: "status" }, h("h2", { tabindex: "-1", text: T1(r.on ? "gotOn" : "got") }), h("div", { class: "iv-acts" }, cta("quiet", T1("more"), form)), backs() || "")); box.querySelector("h2").focus({ preventScroll: true }); } }), backs() || ""); }
      form(); return h("section", { class: "iv-sec iv-add" }, box);
    }
    if (o.start === "card" || (v.album && !o.cover && o.start !== "open")) card(); else open();
    return root;
  }
  // One wish, photo, greeting or video. Used by guests and by the organizer.
  function wishForm(q) {
    var v = q.v, L = q.lang, d = { by: store("homfetti:myname") || "", text: "", look: Math.floor(Math.random() * 6), when: "" }, pic = null, voc = null, film = null, ok = false, keepIt = true, err = h("p", { class: "iv-err", role: "alert" }), go, gard = v.design === "bloom";
    function T1(k, o) { return t(k, o, L); } function can(k) { return q.can.indexOf(k) >= 0; } function bad(s) { err.textContent = s; }
    function inp(key, label, attrs, tag) { var i = h(tag || "input", Object.assign({ oninput: function (e) { d[key] = e.target.value; } }, attrs)); i.value = d[key] || ""; return h("label", null, label, i); }
    function file(label, accept, take, off, get) {
      var box = h("div"); (function draw(busy) {
        var x = get(); box.replaceChildren(x ? h("div", { class: "stack" }, x.type && /^video/.test(x.type) ? h("video", { controls: true, playsinline: true, src: x.url }) : h("img", { class: "iv-thumb", alt: "", src: x.url }), h("div", null, h("button", { type: "button", class: "iv-btn quiet", onclick: function () { take(null).then(function () { draw(); }); } }, off))) : h("label", { class: "iv-btn quiet iv-file" }, busy ? T1("busy") : label, h("input", { type: "file", accept: accept, onchange: function (e) { var f = e.target.files[0]; if (!f) return; bad(""); draw(true); take(f).then(function () { draw(); }, function (x) { bad(x.message); draw(); }); } })));
      })(); return box;
    }
    function takePic(f) { if (!f) { pic = null; return Promise.resolve(); } return window.HomfettiLetters.shrink(f).then(function (b) { pic = { blob: b, url: URL.createObjectURL(b) }; }); }
    function takeFilm(f) {
      if (!f) { film = null; return Promise.resolve(); }
      return new Promise(function (yes, no) { var u = URL.createObjectURL(f), el = document.createElement("video"), ty = /webm/.test(f.type) ? "video/webm" : /quicktime|mov/.test(f.type) ? "video/quicktime" : "video/mp4", clock = setTimeout(function () { no(new Error(T1("wrong"))); }, 12000); el.preload = "metadata"; el.onloadedmetadata = function () { clearTimeout(clock); if (!(el.duration <= 61) || f.size > 16 * PART) return no(new Error(T1("long"))); film = { blob: f, url: u, type: ty, secs: Math.ceil(el.duration) }; yes(); }; el.onerror = function () { clearTimeout(clock); no(new Error(T1("wrong"))); }; el.src = u; });
    }
    var rec = recorder(120, function (x) { voc = x; }, bad); if (can("voices")) rec.draw(T1("vo"), T1("voR"));
    var looks = h("div", { class: "iv-looks", role: "group", "aria-label": T1("look") });
    if (gard) for (var i = 0; i < 6; i++) (function (i) { var c = LOOKS[i], b = h("button", { type: "button", "aria-label": T1("look") + " " + (i + 1), "aria-pressed": String(d.look === i), onclick: function () { d.look = i; [].forEach.call(looks.children, function (x, k) { x.setAttribute("aria-pressed", String(k === i)); }); } }); b.innerHTML = Z.svg('<g transform="translate(50 50)">' + Z.flower(i, c.charAt(0) === "-" ? "var(" + c + ")" : c, "#f2d38b") + "</g>", "0 0 100 100"); looks.append(b); })(i);
    var f = h("form", { class: "stack", onsubmit: function (e) {
      e.preventDefault(); bad(""); if (q.demo) return q.done({ on: false });
      go.disabled = true; go.textContent = T1("putting"); hush(); var got;
      api(Object.assign({ op: "add", agreed: ok, keep: keepIt, by: d.by, text: d.text, look: d.look, when: d.when, photo: !!pic, voice: voc ? { type: voc.type, secs: voc.secs, parts: Math.ceil(voc.blob.size / PART) } : null, film: film ? { type: film.type, secs: film.secs, parts: Math.ceil(film.blob.size / PART) } : null }, q.who)).then(function (r) { got = r; return pic && put(v.id, r.add, "p0", r.secret, pic.blob); })
        .then(function () { return voc && putAll(v.id, got.add, "v", got.secret, voc.blob); }).then(function () { return film && putAll(v.id, got.add, "f", got.secret, film.blob); }).then(function () { return api({ op: "done", id: v.id, add: got.add, secret: got.secret }); })
        .then(function (r) { store("homfetti:myname", d.by); if (!q.who.owner) { var all = store(SENT) || []; all.unshift({ id: v.id, add: got.add, secret: got.secret }); store(SENT, all.slice(0, 80)); } q.done(r); }).catch(function (x) { bad(x.message); go.disabled = false; go.textContent = T1("put"); });
    } }, h("h2", { text: gard ? T1("gardenT") : T1("wT", { n: v.names }) }), gard ? looks : null, inp("by", T1("yn"), { maxlength: 40, required: true, autocomplete: "name" }), inp("text", T1("w"), { maxlength: 600, rows: 3, placeholder: T1("wP") }, "textarea"), q.when ? inp("when", T1("mWhen"), { maxlength: 30, placeholder: T1("mWhenP") }) : null,
      h("div", { class: "iv-acts" }, can("photos") ? file(T1("ph"), "image/*", takePic, T1("phR"), function () { return pic; }) : null, can("films") ? file(T1("fi"), "video/*", takeFilm, T1("fiR"), function () { return film; }) : null), can("voices") ? rec.box : null,
      h("label", { class: "iv-check" }, h("input", { type: "checkbox", required: true, onchange: function (e) { ok = e.target.checked; } }), h("span", { text: T1("agree") })), h("label", { class: "iv-check" }, h("input", { type: "checkbox", checked: true, onchange: function (e) { keepIt = e.target.checked; } }), h("span", { text: T1("keepOk") })), err, h("div", null, go = h("button", { type: "submit", class: "iv-btn" }, T1("put"))));
    return f;
  }
  function ornament(k) {
    var line = 'fill="none" stroke="var(--hi)" stroke-width="2.4" stroke-linecap="round"', O = {
      adventure: '<g>' + [40, 92, 150, 208, 260].map(function (x, i) { return '<path d="M' + x + " " + (44 - Math.abs(2 - i) * 6) + 'q-6 14 2 26" stroke="var(--ink)" opacity=".4" fill="none"/><ellipse cx="' + x + '" cy="' + (24 + Math.abs(2 - i) * 5) + '" rx="15" ry="18" fill="var(' + (i % 2 ? "--lo" : "--hi") + ')"/>'; }).join("") + "</g>",
candles: '<path d="M70 44H138M162 44H230" stroke="var(--lo)" stroke-width="1.2" fill="none"/><path d="M150 22c7 11 6 25 0 25s-7-14 0-25z" fill="var(--lo)"/>',
      mobile: '<path d="M30 30Q150-6 270 30M70 20v22M150 10v26M230 20v22" ' + line + '/><polygon points="' + Z.star(150, 50, 16) + '" fill="var(--hi)"/><circle cx="70" cy="54" r="11" fill="var(--lo)"/><circle cx="230" cy="54" r="11" fill="var(--lo)"/>',
      star: '<path d="M40 50Q150 6 260 50" ' + line + ' stroke-dasharray="1 9"/><polygon points="' + Z.star(150, 30, 20) + '" fill="var(--lo)" stroke="var(--ink)" stroke-width="1.4"/><polygon points="' + Z.star(70, 42, 9) + '" fill="var(--hi)"/><polygon points="' + Z.star(230, 42, 9) + '" fill="var(--hi)"/>',
      bear: '<g transform="translate(150 40)" fill="var(--hi)"><ellipse cy="10" rx="17" ry="14"/><circle cx="-20" cy="-8" r="7"/><circle cx="-7" cy="-17" r="7"/><circle cx="7" cy="-17" r="7"/><circle cx="20" cy="-8" r="7"/></g><path d="M20 50q25-16 50 0t40 0M190 50q25-16 50 0t40 0" ' + line + "/>",
      bloom: '<path d="M20 52Q80 20 124 40M280 52Q220 20 176 40" ' + line + '/><g transform="translate(150 38) scale(.95)">' + Z.flower(3, "var(--hi)", "#f2d38b") + '</g><path d="M62 36q6-16 22-14-4 16-22 14M238 36q-6-16-22-14 4 16 22 14" fill="var(--a)"/>',
      present: '<path d="M70 40H128M172 40H230M150 40c-8-12-24-14-22-4 2 8 14 7 22 4 8-12 24-14 22-4-2 8-14 7-22 4zM150 40l-8 16M150 40l8 16" stroke="var(--lo)" stroke-width="1.2" fill="none"/>',
      romance: '<path d="M70 40H140M160 40H230" stroke="var(--lo)" stroke-width="1.2" fill="none"/><path d="M150 33l7 7-7 7-7-7z" fill="none" stroke="var(--lo)" stroke-width="1.2"/>',
      modern: '<path d="M150 14V62" stroke="var(--ink)" stroke-width="1.2"/>',
      years: '<path d="M70 40H120M180 40H230" stroke="var(--lo)" stroke-width="1.2" fill="none"/><circle cx="143" cy="40" r="12" stroke="var(--lo)" stroke-width="1.2" fill="none"/><circle cx="157" cy="40" r="12" stroke="var(--lo)" stroke-width="1.2" fill="none"/>',
      golden: '<path d="M70 40H132M168 40H230" stroke="var(--lo)" stroke-width="1.2" fill="none"/><rect x="139" y="27" width="22" height="26" stroke="var(--lo)" stroke-width="1.2" fill="none"/><rect x="143" y="31" width="14" height="18" stroke="var(--lo)" stroke-width="1.2" fill="none"/>'
    }; return Z.svg(O[k], "0 0 300 76");
  }
  function fonts() { if (document.getElementById("iv-fonts")) return; document.head.append(X.h("link", { id: "iv-fonts", rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,500&family=Pinyon+Script&family=Jost:wght@300;400;500;600&family=Playfair+Display:wght@500;700&display=swap" })); }

  // ---------- Pages ----------
  var again = function () {}, turn = 0;
  function page(name, draw) { again = draw; X.title(name); draw(); }
  function langBtn(fn) { return h("div", { class: "row end" }, btn("xs ghost", t("other"), function () { store(UI, ui() === "es" ? "en" : "es"); (fn || again)(); }, { lang: ui() === "es" ? "en" : "es" })); }
  function wrap(kids, cls) { return h("div", { class: "wrap pad stack ivp " + (cls || "") }, langBtn(), kids); }
  function wait() { X.render(h("div", { class: "spin" }, X.img("flit"), h("p", { role: "status", text: t("busy") }))); }
  function oops(e, head) { X.render(wrap([h("h1", { text: head || t("name") }), X.say("flit", e.message), h("div", { class: "row" }, link("spark", t("name"), "#/invites"))], "narrow")); }
  function door(x) { X = x; return h("a", { class: "ivp-door", href: "#/invites" }, h("span", { class: "ivp-fan", "aria-hidden": "true" }, h("i"), h("i"), h("i", null, X.img("flit"))), h("span", null, h("b", { text: t("name") }), h("span", { text: t("door") }))); }
  function cover(k) { return h("div", { class: "ivp-cover", "aria-hidden": "true" }, invitation(sample(k, ui()), { cover: true, sample: true })); }

  function gallery() {
    var m = mineAll(), ids = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; }), list = h("div", { class: "stack" });
    page(t("name"), function () {
      X.render(wrap([h("h1", { text: t("name") }), h("p", { class: "lead", text: t("tag") }), list,
        h("section", { class: "stack" }, h("h2", { text: t("mk") }), h("div", { class: "own-ways" }, h("a", { href: "#/new/own" }, h("b", { text: t("mkB") }), h("span", { text: t("mkBt") })), h("a", { href: "#/new/own/upload" }, h("b", { text: t("mkU") }), h("span", { text: t("mkUt") })))), KINDS.map(function (kind) {
        return h("section", { class: "stack" }, h("h2", { text: t("K")[kind] }), h("div", { class: "ivp-grid" }, Z.order.filter(function (k) { return Z.designs[k].kind === kind; }).map(function (k) {
          return h("div", { class: "ivp-card" }, cover(k), h("div", { class: "stack" }, h("h3", null, t("N")[k], FREE.indexOf(k) >= 0 ? h("span", { class: "tag", text: t("freeTag") }) : null), h("p", { text: t("B")[k] }), h("div", { class: "row" }, link("sm spark", t("use"), "#/design/" + k + "/start", { "aria-label": t("use") + ": " + t("N")[k] }), link("sm ghost", t("tryIt"), "#/design/" + k, { "aria-label": t("tryIt") + ": " + t("N")[k] }))));
        })));
      }), prices()]));
      rows();
    });
    function rows(st) {
      if (!ids.length) return;
      list.replaceChildren(h("h2", { text: t("mine") }), h("ul", { class: "people" }, ids.map(function (id) {
        var q = st && st[id], s = !st ? t("busy") : !q || q.gone ? t("gone") : [t(q.album ? "inAlbum" : q.live ? "live" : "draft"), q.heads ? t("coming", { n: q.heads }) : "", q.wait ? t("waiting", { n: q.wait }) : ""].filter(Boolean).join(" · ");
        return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: q && q.names || m[id].names }), h("div", { class: "small muted", text: s })), q && q.gone ? btn("sm ghost", t("remove"), function () { keep(id); gallery(); }) : link("sm", t("open"), "#/invite/" + id));
      })));
    }
    if (ids.length) api({ op: "mine", invites: ids.slice(0, 40).map(function (id) { return { id: id, owner: m[id].owner }; }) }).then(function (r) { rows(r.invites); }, function () {});
  }
  function prices() {
    var box = h("section", { class: "stack" }, h("h2", { text: t("plans") }), h("div", { class: "ivp-plans" }));
    api({ op: "plans" }).then(function (c) { FREE = c.free; box.lastChild.replaceChildren.apply(box.lastChild, RANK.map(function (k) { return h("div", { class: "ivp-plan" }, h("b", { text: t("P")[k] }), h("strong", { text: k === "free" ? t("freeTag") : money(c.prices[c.currency][k], c.currency) }), h("p", { text: t("PF")[k] })); })); if (c.mode === "off") box.append(h("p", { class: "muted", text: t("off") })); }, function () { box.hidden = true; });
    return box;
  }
  function tryOut(k) {
    GIFT = isGift(k);
    page(t("N")[k], function () {
      X.render(h("div", { class: "ivp-try" }, h("div", { class: "ivp-note" }, link("xs ghost", t("back"), "#/invites"), h("p", { text: t("sample") }), h("div", { class: "row" }, btn("xs ghost", t("other"), function () { store(UI, ui() === "es" ? "en" : "es"); again(); }, { lang: ui() === "es" ? "en" : "es" }), link("sm spark", t("use"), "#/design/" + k + "/start"))), invitation(sample(k, ui()), { sample: true })));
    });
  }
  function begin(k) {
    GIFT = isGift(k);
    var d = { names: "", host: store("homfetti:myname") || "", lang: ui() };
    page(t("N")[k], function () {
      var err = h("p", { class: "err", role: "alert" }), b;
      X.render(wrap([h("h1", { text: t("startT") }), h("p", { class: "muted", text: t("N")[k] + ". " + t("B")[k] }), h("form", { class: "card stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = ""; b.disabled = true; b.textContent = t("busy"); var st = START[d.lang][k] || START[d.lang][Z.designs[k].kind], words = {}, z = "UTC"; words[d.lang] = { title: fill(st[0], { n: d.names.trim() }), message: st[1] }; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (x) {}
        api({ op: "create", design: k, names: d.names, host: d.host, lang: d.lang, langs: [d.lang], words: words, zone: z, extras: [] }).then(function (r) { keep(r.id, { owner: r.owner, names: d.names, at: Date.now() }); X.go("#/invite/" + r.id); }).catch(function (x) { err.textContent = x.message; b.disabled = false; b.textContent = t("create"); });
      } }, field(d, "names", t("names"), { id: "iv-names", maxlength: 80, required: true, placeholder: t("namesP"), autocomplete: "off" }), field(d, "host", t("host"), { id: "iv-host", maxlength: 80, required: true, placeholder: t("hostP") }), chips(t("langMain"), { en: "English", es: "Español" }, function () { return d.lang; }, function (x) { d.lang = x; }), err, h("div", { class: "row" }, b = h("button", { type: "submit", class: "btn spark" }, t("create"))))], "narrow"));
    });
  }
  function field(d, key, label, attrs, tag, after) { var i = h(tag || "input", Object.assign({}, attrs, { oninput: function (e) { d[key] = e.target.value; if (after) after(); } })); i.value = d[key] === undefined || d[key] === null ? "" : d[key]; return h("label", null, label, i); }
  function check(label, get, set, sub) { return h("label", { class: "check" }, h("input", { type: "checkbox", checked: get() || null, onchange: function (e) { set(e.target.checked); } }), h("span", null, label, sub ? h("small", { text: " " + sub }) : null)); }
  function chips(label, opts, get, set, style) {
    var box = h("div", { class: "typepick", role: "group", "aria-label": label });
    (function draw() { box.replaceChildren.apply(box, Object.keys(opts).map(function (k) { return h("button", { type: "button", class: "chip" + (style ? " " + style(k) : ""), "aria-pressed": String(get() === k), onclick: function () { set(k); draw(); } }, opts[k]); })); })();
    return h("div", { class: "stack", style: "gap:8px" }, h("b", { text: label }), box);
  }

  // ---------- The organizer's pages ----------
  function organizer(code, tab, extra) {
    var id = code.split(".")[0], given = code.split(".")[1], m = mineAll(), me = ++turn;
    if (given) { keep(id, { owner: given, names: m[id] && m[id].names || "", at: Date.now() }); history.replaceState(null, "", "#/invite/" + id); m = mineAll(); }
    if (!m[id]) return page(t("name"), function () { oops(new Error(t("gone"))); });
    var owner = m[id].owner, v = null, orders = [], mode = "", paid = "", tries = 0; tab = T.en.tabs[tab] ? tab : "edit"; wait();
    function got(r) { v = r.invite; if (me === turn) GIFT = v.kind === "gift"; if (!t("tabs")[tab]) tab = "edit"; if (r.orders) orders = r.orders; if (r.mode) mode = r.mode; if (m[id].names !== v.names) keep(id, Object.assign(m[id], { names: v.names })); return r; }
    function call(q) { return api(Object.assign({ id: id, owner: owner }, q)).then(got); }
    function here() { return me === turn; }
    var order = extra && extra[0] === "paid" && extra[1];
    (order ? (function poll() { return call({ op: "confirm", order: order }).then(function (r) { paid = r.order.status; if (paid === "pending" && tries++ < 20) setTimeout(function () { if (here()) poll().then(function () { if (here()) again(); }, function () {}); }, 3000); else if (paid === "paid") history.replaceState(null, "", "#/invite/" + id); }); })() : call({ op: "manage" })).then(function () { if (here()) page(v.names, draw); }, function (e) { if (here()) { again = function () { oops(e); }; again(); } });

    function act(q, after) { return call(q).then(function () { if (after) after(); else draw(); }, function (e) { X.toast(e.message); throw Object.assign(e, { handled: true }); }); }
    function draw() {
      var body = h("div", { class: "stack", role: "tabpanel", "aria-label": t("tabs")[tab] }), wait1 = v.adds.filter(function (x) { return !x.on; }).length;
      var bar = h("div", { class: "tabs", role: "tablist" }, Object.keys(t("tabs")).map(function (k) { return h("button", { type: "button", role: "tab", class: "tab", "aria-selected": String(k === tab), onclick: function () { flush().then(function () { tab = k; hush(); draw(); }); } }, t("tabs")[k], k === "messages" && wait1 ? h("span", { class: "dot", text: String(wait1) }) : k === "guests" && v.heads ? h("span", { class: "dot", text: String(v.heads) }) : null); }));
      var on; X.render(wrap([h("h1", { text: v.names }), paid ? h("div", { class: "card", role: "status" }, X.say(paid === "paid" ? "spark" : "pip", t(paid === "paid" ? "paidT" : paid === "pending" ? "paidW" : "paidF"))) : null, bar, body]));
      on = bar.querySelector("[aria-selected=true]"); bar.scrollLeft = Math.max(0, on.offsetLeft - bar.offsetLeft - 60);
      ({ edit: editor, share: shareTab, guests: guestsTab, messages: messagesTab, after: afterTab })[tab](body);
    }

    // ---- Design: every change is saved by itself and shows in the preview ----
    var d = null, clockS = 0, line = Promise.resolve(), dirty = false, status = null, failed = "", need = null, DRAFT = "homfetti:invite-draft:" + id;
    function body() { return { op: "edit", design: d.design, names: d.names, host: d.host, lang: d.lang, langs: d.langs, words: d.words, pal: d.pal, accent: d.accent, font: d.font, tune: d.tune, gather: d.gather, date: d.date, time: d.time, end: d.end, zone: d.zone, venue: d.venue, address: d.address, online: d.online, facts: d.facts, rsvp: d.rsvp, questions: d.questions, moments: d.moments, photos: d.photos, narr: d.narr, extras: d.extras, parent: d.parent, present: d.present }; }
    function queue(fn) { line = line.then(fn, fn); return line; }
    function saveNow() { clearTimeout(clockS); if (!dirty) return line; dirty = false; if (status) status.textContent = t("saving"); return queue(function () { return call(body()).then(function () { failed = ""; need = null; try { localStorage.removeItem(DRAFT); } catch (e) {} if (!dirty && status) status.textContent = t("saved"); if (refresh) refresh(); }, function (e) { failed = e.message; need = e.need || null; dirty = true; store(DRAFT, body()); if (need && refresh) refresh(); /* what isn't saved waits in this browser, also while they pay */ if (status) status.textContent = t("notSaved") + e.message; }); }); }
    function flush() { return d && dirty ? saveNow() : line; }
    var refresh = null, peek = null;
    function touch(now) { dirty = true; clearTimeout(clockS); clockS = setTimeout(saveNow, now ? 60 : 900); if (peek) peek(); }

    function editor(root) {
      d = Object.assign(JSON.parse(JSON.stringify(v)), store(DRAFT) || {}); if (store(DRAFT)) touch(); else d.lang = v.langs[0];
      status = h("p", { class: "small muted ivp-status", role: "status", text: failed ? t("notSaved") + failed : t("saved") });
      var which = "open", pane = h("div", { class: "ivp-frame" }), slow = 0, pv = h("aside", { class: "ivp-preview", "aria-label": t("preview") });
      function look() { hush(); pane.replaceChildren(invitation(Object.assign({}, d, { kind: Z.designs[d.design].kind, reply: null, adds: v.adds.filter(function (x) { return x.on; }) }), { key: owner, preview: true, start: which === "open" ? "open" : "card", lang: d.lang })); }
      peek = function () { clearTimeout(slow); slow = setTimeout(function () { if (pane.isConnected) { var y = pane.scrollTop; look(); pane.scrollTop = y; } }, 500); };
      function flip() { return h("div", { class: "row ivp-flip" }, [["open", "pOpen"], ["card", "pCard"]].map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String(which === k[0]), onclick: function () { which = k[0]; head.replaceChildren(flip()); look(); } }, t(k[1])); }), btn("xs ghost ivp-close", t("closeP"), function () { pv.classList.remove("full"); document.body.classList.remove("iv-lock"); })); }
      var head = h("div", null, flip()); pv.append(head, pane);
      var pub = h("div"); refresh = function () { if (pub.isConnected) publish(pub); };
      var form = h("div", { class: "stack ivp-form" }); root.append(h("div", { class: "ivp-edit" }, h("div", { class: "stack" }, h("div", { class: "row ivp-savebar" }, status, btn("sm ghost ivp-peek", t("preview"), function () { pv.classList.add("full"); document.body.classList.add("iv-lock"); look(); })), form, pub), pv));
      var opened = {};
      function sec(key, make) { var inner = h("div", { class: "stack" }), x = h("details", { class: "ivp-sec", open: opened[key] || null, ontoggle: function () { opened[key] = x.open; } }, h("summary", { text: t(key) }), inner); function redraw() { inner.replaceChildren(); [].concat(make(redraw)).forEach(function (k) { if (k) inner.append(k); }); } redraw(); return x; }
      opened.s1 = opened.s2 = true;
      function all() { if (GIFT) { opened.s9 = opened.s9 === undefined ? true : opened.s9; return form.replaceChildren(sec("s9", theGift), sec("s2", words), sec("s1", design), sec("s3", photos), sec("s6", voices)); } form.replaceChildren(sec("s1", design), sec("s2", words), sec("s3", photos), sec("s4", moments), sec("s5", when), sec("s6", voices), sec("s7", replies), sec("s8", activities)); }
      function theGift() {
        var g = d.present = d.present || {};
        return [h("p", { class: "small muted", text: t("gAbout") }), field(g, "what", t("gWhat"), { maxlength: 120, required: true, placeholder: t("gWhatP") }, "input", touch), h("div", { class: "grid2" }, field(g, "code", t("gCode"), { maxlength: 80, autocomplete: "off", spellcheck: "false" }, "input", touch), field(g, "pin", t("gPin"), { maxlength: 40, autocomplete: "off" }, "input", touch)),
          field(g, "link", t("gLink"), { type: "url", inputmode: "url", maxlength: 500, placeholder: "https://" }, "input", touch), field(g, "note", t("gNote"), { maxlength: 240, rows: 2, placeholder: t("gNoteP") }, "textarea", touch), field(g, "until", t("gUntil"), { type: "date" }, "input", touch), h("p", { class: "small muted", text: t("gSee") })];
      }
      function design(re) {
        var ds = Z.designs[d.design], cur = Object.assign({}, ds.pals[d.pal || 0]);
        return [GIFT ? null : h("details", { class: "ivp-more" }, h("summary", { text: t("N")[d.design] + " · " + t("change") }), h("div", { class: "ivp-mini" }, Z.order.filter(function (k) { return !isGift(k); }).map(function (k) { return h("button", { type: "button", "aria-pressed": String(k === d.design), onclick: function () { d.design = k; d.kids = Z.designs[k].kind === "newborn"; d.pal = 0; d.accent = ""; d.font = ""; if (Z.designs[k].kind !== "newborn") d.gather = true; touch(true); all(); look(); } }, h("i", { style: "background:linear-gradient(135deg," + Z.designs[k].pals[0].a + " 50%," + Z.designs[k].pals[0].hi + " 50%)" }), h("span", { text: t("N")[k] })); }))),
          h("div", { class: "stack", style: "gap:8px" }, h("b", { text: t("colours") }), h("div", { class: "ivp-pals", role: "group", "aria-label": t("colours") }, ds.pals.map(function (p, i) { return h("button", { type: "button", "aria-label": t("colours") + " " + (i + 1), "aria-pressed": String(d.pal === i && !d.accent), style: "background:linear-gradient(120deg," + p.a + " 0 40%," + p.b + " 40% 60%," + p.hi + " 60% 82%," + p.lo + " 82%)", onclick: function () { d.pal = i; d.accent = ""; touch(); re(); } }); }))),
          h("div", { class: "row" }, h("label", { class: "ivp-colour" }, t("accent"), h("input", { type: "color", value: d.accent || cur.hi, onchange: function (e) { d.accent = e.target.value; touch(); re(); } })), d.accent ? btn("xs ghost", t("accentR"), function () { d.accent = ""; touch(); re(); }) : null),
          chips(t("font"), t("F"), function () { return d.font || ds.font; }, function (k) { d.font = k; touch(); }, function (k) { return "ff-" + k; })];
      }
      function words(re) {
        var other = d.lang === "es" ? "en" : "es", two = d.langs.length > 1;
        function set(l) {
          var x = d.words[l] = d.words[l] || { title: "", message: "", dress: "", gift: "", note: "", thanks: "" }, msg = field(x, "message", t("message"), { maxlength: 900, rows: 4, lang: l }, "textarea", touch), kind = Z.designs[d.design].kind;
          return h("div", { class: "stack ivp-lang" }, two ? h("h3", { text: t("inL", { l: t("L")[l] }) }) : null, field(x, "title", t("title"), { maxlength: 90, lang: l }, "input", touch), msg,
            h("div", { class: "row" }, btn("sm ghost", t("help"), function () {
              var L = lines(d, l), say = [x.title, t("from", { h: d.host }, l), L.when, L.where, x.message ? "" : ""].filter(Boolean).join(". ");
              window.HomfettiSay.open(X, GIFT ? { lang: l, to: d.names, keep: { to: d.names, say: [t("gHelp", null, l), d.present.what, t("from", { h: d.host }, l)].filter(Boolean).join(". "), lang: l }, done: function (s) { x.message = s.slice(0, 900); msg.querySelector("textarea").value = x.message; touch(); } } : { lang: l, keep: { moment: { birthday: "birthday", newborn: "baby", shower: "baby", wedding: "wedding", anniversary: "anniversary" }[kind], to: l === "es" ? "Nuestros invitados" : "Our guests", relation: l === "es" ? "familia y amigos, todos a la vez. Es el texto de una invitación" : "family and friends, all at once. This is the text of an invitation", say: say, lang: l }, done: function (s) { x.message = s.slice(0, 900); msg.querySelector("textarea").value = x.message; touch(); } });
            }), h("small", { class: "muted", text: t("helpNote") })),
            GIFT ? null : [field(x, "dress", t("dress"), { maxlength: 160, lang: l }, "input", touch), field(x, "gift", t("gift"), { maxlength: 200, lang: l }, "input", touch), field(x, "note", t("note"), { maxlength: 300, lang: l, placeholder: t("noteP") }, "input", touch)]);
        }
        return [field(d, "names", t("names"), { maxlength: 80, required: true }, "input", touch), field(d, "host", t("host"), { maxlength: 80, required: true }, "input", touch), set(d.lang), check(t("also", { l: t("L")[other] }), function () { return two; }, function (on) { d.langs = on ? [d.lang, other] : [d.lang]; if (on && !d.words[other]) { var st = START[other][d.design] || START[other][Z.designs[d.design].kind]; d.words[other] = { title: fill(st[0], { n: d.names }), message: st[1], dress: "", gift: "", note: "", thanks: "" }; } touch(); re(); }), two ? set(other) : null];
      }
      function thumb(n) { var i = h("img", { alt: "", class: "iv-thumb" }); piece(id, "host", "p" + n, owner).then(function (b) { i.src = URL.createObjectURL(new Blob([b], { type: "image/jpeg" })); }, function () {}); return i; }
      function photos(re) {
        var err = h("p", { class: "err", role: "alert" }), lab;
        return [h("p", { class: "small muted", text: t("photosT") }), h("ul", { class: "ivp-photos" }, d.photos.map(function (p, i) {
          return h("li", null, thumb(p.n), h("div", { class: "stack" }, field(p, "alt", t("alt"), { maxlength: 120 }, "input", touch), h("div", { class: "row" }, i ? btn("xs ghost", t("first"), function () { d.photos.splice(i, 1); d.photos.unshift(p); touch(true); re(); }) : null, btn("xs danger", t("drop"), function () { d.photos.splice(i, 1); d.moments.forEach(function (q) { if (q.photo === p.n) q.photo = null; }); touch(true); all(); }))));
        })), d.photos.length < 8 ? h("div", null, lab = h("label", { class: "btn sm ghost lt-file" }, t("addPhoto"), h("input", { type: "file", accept: "image/*", multiple: true, onchange: function (e) {
          var files = [].slice.call(e.target.files, 0, 8 - d.photos.length); if (!files.length) return; err.textContent = ""; lab.firstChild.textContent = t("up");
          queue(function () { return files.reduce(function (pr, f) { return pr.then(function () { return window.HomfettiLetters.shrink(f); }).then(function (b) { var used = d.photos.map(function (p) { return p.n; }), n = 0; while (used.indexOf(n) >= 0) n++; return put(id, "host", "p" + n, owner, b).then(function () { d.photos.push({ n: n, alt: "" }); }); }); }, Promise.resolve()).catch(function (x) { err.textContent = x.message; }); }).then(function () { touch(true); var m1 = err.textContent; all(); if (m1) X.toast(m1); });
        } }))) : null, err];
      }
      function moments(re) {
        return [h("p", { class: "small muted", text: d.design === "modern" || d.design === "years" ? t("momentsT", { n: t("N")[d.design] }) : t("momentsAll") }), d.moments.map(function (q, i) {
          return h("div", { class: "ivp-item" }, h("div", { class: "grid2" }, field(q, "when", t("mWhen"), { maxlength: 30, placeholder: t("mWhenP") }, "input", touch), field(q, "title", t("mTitle"), { maxlength: 60 }, "input", touch)), field(q, "text", t("mText"), { maxlength: 240, rows: 2 }, "textarea", touch),
            h("div", { class: "row" }, h("label", null, t("mPhoto"), h("select", { onchange: function (e) { q.photo = e.target.value === "" ? null : +e.target.value; touch(); } }, [h("option", { value: "" }, t("none"))].concat(d.photos.map(function (p, k) { return h("option", { value: p.n, selected: q.photo === p.n || null }, p.alt || t("photoN", { n: k + 1 })); })))), btn("xs danger", t("drop"), function () { d.moments.splice(i, 1); touch(); re(); })));
        }), d.moments.length < 8 ? h("div", null, btn("sm ghost", t("addMoment"), function () { d.moments.push({ when: "", title: "", text: "", photo: null }); re(); })) : null].reduce(function (a, b) { return a.concat(b); }, []);
      }
      function when(re) {
        var news = Z.designs[d.design].kind === "newborn", f = d.facts, zones = []; try { zones = Intl.supportedValuesOf("timeZone"); } catch (e) {} if (zones.indexOf(d.zone) < 0) zones.unshift(d.zone);
        var z = h("select", { onchange: function (e) { d.zone = e.target.value; touch(); } }, zones.map(function (q) { return h("option", { value: q }, q.replace(/_/g, " ")); })); z.value = d.zone;
        return [news ? h("div", { class: "grid2" }, field(f, "born", t("born"), { type: "date" }, "input", touch), field(f, "hour", t("hour"), { type: "time" }, "input", touch), field(f, "weight", t("weight"), { maxlength: 30, placeholder: "3.4 kg" }, "input", touch), field(f, "length", t("length"), { maxlength: 30, placeholder: "51 cm" }, "input", touch)) : null,
          news ? check(t("gather"), function () { return d.gather; }, function (x) { d.gather = x; d.rsvp.on = x; touch(); all(); }, t("gatherT")) : null,
          d.gather ? h("div", { class: "stack" }, h("div", { class: "grid2" }, field(d, "date", t("date"), { type: "date" }, "input", touch), field(d, "time", t("time"), { type: "time" }, "input", touch), field(d, "end", t("end"), { type: "time" }, "input", touch), h("label", null, t("zone"), z)), field(d, "venue", t("venue"), { maxlength: 120, placeholder: t("venueP") }, "input", touch), field(d, "address", t("address"), { maxlength: 240, autocomplete: "street-address" }, "input", touch), field(d, "online", t("online"), { type: "url", inputmode: "url", maxlength: 500, placeholder: "https://" }, "input", touch)) : null];
      }
      function voices(re) {
        var err = h("p", { class: "err", role: "alert" }), rb, rec = recorder(180, function (x) { if (x) keepVoice(x.blob, x.type, x.secs, false); }, function (s) { err.textContent = s; });
        function keepVoice(blob, type, secs, ai) { return queue(function () { return putAll(id, "host", "v", owner, blob).then(function (n) { d.narr = { parts: n, type: type, secs: secs, ai: ai, lang: d.lang }; touch(true); re(); }).catch(function (e) { err.textContent = e.message; }); }); }
        rec.draw(t("rec"));
        return [h("p", { class: "small muted", text: t("voiceT") }), d.narr ? h("div", { class: "row ivp-item" }, h("b", { text: t(d.narr.ai ? "aiVoice" : "ownVoice") }), btn("xs ghost", t("listen"), function () { whole(id, "host", "v", d.narr, owner).then(function (b) { sound(b); }, function (e) { err.textContent = e.message; }); }), btn("xs danger", t("drop"), function () { hush(); d.narr = null; touch(true); re(); })) : null, rec.box,
          h("div", { class: "row" }, rb = btn("sm ghost", t("reader"), function () { err.textContent = ""; rb.disabled = true; rb.textContent = t("busy"); var L = lines(d, d.lang), x = d.words[d.lang]; teller([x.title, x.message, L.when, L.where, t("from", { h: d.host }, d.lang)].filter(Boolean).join(". ").replace(/([.!?])\.\s/g, "$1 "), d.lang).then(function (r) { return keepVoice(r.blob, "audio/mpeg", r.secs, true); }).catch(function (e) { err.textContent = e.message; rb.disabled = false; rb.textContent = t("reader"); }); }), h("small", { class: "muted", text: t("readerT") })), err,
          chips(t("tune"), t("M"), function () { return d.tune; }, function (k) { d.tune = k; touch(); tune(k); }), h("div", { class: "row" }, btn("xs ghost", t("stop"), hush), h("small", { class: "muted", text: t("tuneT") }))];
      }
      function replies(re) {
        if (!d.gather) return [h("p", { class: "muted", text: t("gatherT") })]; var r = d.rsvp;
        return [check(t("rsvpOn"), function () { return r.on; }, function (x) { r.on = x; touch(); re(); }), r.on ? h("div", { class: "stack" }, h("div", { class: "grid2" }, field(r, "by", t("by"), { type: "date" }, "input", touch), h("label", null, t("plus"), h("select", { onchange: function (e) { r.plus = +e.target.value; touch(); } }, [0, 1, 2, 3, 4, 5, 6].map(function (n) { return h("option", { value: n, selected: r.plus === n || null }, String(n)); })))), check(t("kids"), function () { return r.kids; }, function (x) { r.kids = x; touch(); }), check(t("who"), function () { return r.who; }, function (x) { r.who = x; touch(); }),
          h("h3", { text: t("qs") }), d.questions.map(function (q, i) { q.line = q.line === undefined ? q.opts.join(", ") : q.line; return h("div", { class: "ivp-item" }, field(q, "q", t("q"), { maxlength: 140, placeholder: t("qP") }, "input", touch), field(q, "line", t("opts"), { maxlength: 500 }, "input", function () { q.opts = q.line.split(",").map(function (s) { return s.trim(); }).filter(Boolean); touch(); }), h("div", null, btn("xs danger", t("drop"), function () { d.questions.splice(i, 1); touch(); re(); }))); }), d.questions.length < 6 ? h("div", null, btn("sm ghost", t("addQ"), function () { d.questions.push({ id: Math.random().toString(36).slice(2, 8).padEnd(6, "0"), q: "", opts: [] }); re(); })) : null) : null];
      }
      function activities(re) {
        var gb;
        return [h("p", { class: "small muted", text: t("extrasT") }), Object.keys(t("E")).map(function (k) { return check(t("E")[k], function () { return d.extras.indexOf(k) >= 0; }, function (x) { d.extras = d.extras.filter(function (q) { return q !== k; }); if (x) d.extras.push(k); touch(); }); }), h("div", { class: "ivp-item" }, h("h3", { text: t("games") }), h("p", { class: "small muted", text: t("gamesT") }),
          d.group ? h("div", { class: "row" }, link("sm ghost", t("gamesOpen"), "#/g/" + d.group + "/games"), btn("sm ghost", t("gamesOff"), function () { queue(function () { return call({ op: "group", group: "" }).then(function () { d.group = ""; re(); peek(); refresh(); }, function (e) { X.toast(e.message); }); }); })) : h("div", null, gb = btn("sm ghost", t("gamesAdd"), function () {
            if (v.live && v.plan !== "ifull") { need = { needs: "ifull", why: ["games"] }; refresh(); pub.scrollIntoView({ block: "center" }); return; } gb.disabled = true; var name = (d.words[d.lang].title || d.names).slice(0, 70), g; // an ordinary Homfetti game night, linked to this invitation
            queue(function () { return send(GAMES, { op: "create", type: "game-night", name: name, organizer: d.host.slice(0, 40), date: "", budget: "", place: "", note: "", honoree: "", gifts: false }).then(function (r) { g = r; X.saveGroup(r.groupId, { memberId: r.memberId, key: r.key, name: name, type: "game-night", date: "", me: d.host.slice(0, 40), admin: true }); return call({ op: "group", group: r.groupId }); }).then(function () { d.group = g.groupId; re(); peek(); refresh(); }, function (e) { gb.disabled = false; X.toast(e.message); }); });
          })))].reduce(function (a, b) { return a.concat(b); }, []);
      }
      all(); publish(pub); look();
    }
    function teller(text, lang) { // the storyteller reads in pieces of up to 700 letters
      var bits = text.match(/[^.!?]+[.!?]*\s*/g) || [text], parts = [""], out = []; bits.forEach(function (b) { b = b.slice(0, 700); if ((parts[parts.length - 1] + b).length > 700) parts.push(""); parts[parts.length - 1] += b; });
      return parts.reduce(function (pr, p) { return pr.then(function () { var left = 20; return (function ask() { return fetch(STORY, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "speak", lang: lang, text: p }) }).then(function (r) { if (r.status === 202 && left-- > 0) return ask(); if (!r.ok || r.status === 202) return answer(r).then(function () { throw new Error(t("wrong")); }); return r.blob(); }); })().then(function (b) { out.push(b); }); }); }, Promise.resolve())
        .then(function () { var blob = new Blob(out, { type: "audio/mpeg" }); return new Promise(function (ok) { var a = new Audio(), guess = Math.ceil(text.length / 13), fin = function () { ok({ blob: blob, secs: Math.min(180, isFinite(a.duration) && a.duration ? Math.ceil(a.duration) : guess) }); }; a.onloadedmetadata = a.onerror = fin; setTimeout(fin, 4000); a.src = URL.createObjectURL(blob); }); });
    }
    function list(a) { a = a.slice(); var l = a.pop(); return a.length ? a.join(", ") + t("and") + l : l || ""; }
    // Choosing a plan. min: the smallest one that helps.
    function buy(min, err) {
      var slot = h("div", { class: "stack" }), pick = min;
      api({ op: "plans" }).then(function (c) {
        var good = orders.filter(function (o) { return o.status === "paid"; }), cur = good.length ? good[0].currency : c.currency, had = good.reduce(function (s, o) { return s + o.amount; }, 0);
        (function show() {
          var go; slot.replaceChildren(h("div", { class: "bk-pick", role: "group", "aria-label": t("plans") }, RANK.slice(RANK.indexOf(min)).map(function (k) { return h("button", { type: "button", "aria-pressed": String(pick === k), onclick: function () { pick = k; show(); } }, h("b", { text: t("P")[k] }), h("span", { text: t("PF")[k] }), h("strong", { text: money(c.prices[cur][k] - had, cur) })); })),
            c.mode === "off" ? h("p", { class: "bk-soon", text: t("off") }) : h("div", { class: "row" }, go = btn("spark", t("pay") + " · " + money(c.prices[cur][pick] - had, cur), function () { err.textContent = ""; go.disabled = true; flush().then(function () { return api({ op: "checkout", id: id, owner: owner, plan: pick, currency: cur }); }).then(function (r) { location.href = r.url; if (r.url.indexOf("#/pay/") > 0) go.disabled = false; }).catch(function (e) { go.disabled = false; err.textContent = e.message; }); })), h("p", { class: "small muted", text: t("payNote") }));
        })();
      }, function (e) { err.textContent = e.message; }); return slot;
    }
    function publish(box) {
      var err = h("p", { class: "err", role: "alert" }), b, kids = [h("h2", { text: v.live ? t("isLive") : t("pub") })];
      if (v.plan !== "free") kids.push(h("p", null, h("b", { text: t("have", { p: t("P")[v.plan] }) })));
      if (Z.designs[d.design].kind === "newborn") kids.push(check(t("parent"), function () { return d.parent; }, function (x) { d.parent = x; touch(true); }));
      if (!v.fits || need) kids.push(h("p", { text: t("needP", { why: list((need || v).why.map(function (k) { return t("WHY")[k] })) }) }), buy((need || v).needs, err));
      else if (v.live) kids.push(h("div", { class: "row" }, btn("spark", t("tabs").share, function () { flush().then(function () { tab = "share"; draw(); window.scrollTo(0, 0); }); })));
      else kids.push(h("p", { text: t("pubReady") }), h("div", { class: "row" }, b = btn("spark", t("pubB"), function () { err.textContent = ""; b.disabled = true; flush().then(function () { if (failed) throw new Error(failed); return call({ op: "live", on: true }); }).then(function () { paid = ""; tab = "share"; draw(); window.scrollTo(0, 0); }).catch(function (e) { b.disabled = false; err.textContent = e.message; }); })));
      kids.push(err); box.replaceChildren(h("section", { class: "card stack ivp-pub" }, kids));
    }

    function url() { return X.base() + "#/i/" + id + "." + v.key; }
    function say(k, o) { return t(k, Object.assign({ title: v.words[v.lang].title, names: v.names }, o), v.lang); }
    function priv() {
      return h("section", { class: "card stack" }, h("h3", { text: t("own") }), h("p", { class: "small muted", text: t("ownT") }), h("p", { class: "small muted", text: t("until", { d: dayOf(v.exp) }) }), h("div", { class: "row" }, btn("sm ghost", t("copy"), function () { X.copy(X.base() + "#/invite/" + id + "." + owner, "OK!"); }), sure(btn("sm danger", t("del")), t("delSure"), function () { api({ op: "delete", id: id, owner: owner }).then(function () { keep(id); X.toast(t("deleted")); X.go("#/invites"); }, function (e) { X.toast(e.message); }); })));
    }
    function shareTab(root) {
      if (!v.live) { root.append(X.say("flit", t("notLive")), priv()); return; }
      var box = h("div", { class: "ivp-qr" }), q = qrSvg(url()), n = { text: "" }, last = v.news[v.news.length - 1]; box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      root.append(h("section", { class: "card stack" }, h("h2", { text: t("isLive") }), v.open ? h("p", { text: t("shareT") }) : h("p", { class: "err", text: t("paused") }), X.sendButtons(v.words[v.lang].title, say("shareMsg") + " " + url()), h("label", null, t("copyL"), h("input", { id: "iv-link", readonly: true, value: url(), onclick: function (e) { e.target.select(); } })),
        h("div", { class: "ivp-share" }, h("figure", null, box, h("figcaption", { class: "small muted", text: t("qr") })), h("div", { class: "row" }, btn("sm ghost", t("qrSave"), function () { var c = document.createElement("canvas"), N = q.getModuleCount(), s = Math.ceil(1000 / (N + 8)), x; c.width = c.height = s * (N + 8); x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#000"; for (var a = 0; a < N; a++) for (var b = 0; b < N; b++) if (q.isDark(a, b)) x.fillRect((b + 4) * s, (a + 4) * s, s, s); c.toBlob(function (z) { save("homfetti-qr.png", z); }); }), link("sm ghost", t("print"), "#/invite/" + id + "/print"))),
        h("div", { class: "row" }, v.open ? btn("xs ghost", t("pause"), function () { act({ op: "link", on: false }); }) : btn("sm ghost", t("resume"), function () { act({ op: "link", on: true }); }), sure(btn("xs ghost", t("renew")), t("renewSure"), function () { act({ op: "link", renew: true }); }), btn("xs ghost", t("unshare"), function () { act({ op: "live", on: false }); }))),
        GIFT ? h("p", { role: "status", text: v.opens ? t("gOpened", { n: v.opens }) : t("gNot") }) : h("section", { class: "card stack" }, h("h2", { text: t("news") }), h("p", { class: "small muted", text: t("newsT") }), h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); act({ op: "news", text: n.text }); } }, field(n, "text", t("news"), { maxlength: 500, rows: 2, required: true, placeholder: t("newsP") }, "textarea"), h("div", null, h("button", { type: "submit", class: "btn sm ghost" }, t("post")))),
          last ? h("div", { class: "stack" }, X.sendButtons(v.names, say("newsMsg") + " " + last.text + " " + url())) : null, h("ul", { class: "people" }, v.news.slice().reverse().map(function (x) { return h("li", { class: "person" }, h("div", null, h("span", { text: x.text }), h("div", { class: "small muted", text: dayOf(x.at) })), sure(btn("xs danger", t("drop")), t("dropSure"), function () { act({ op: "dropNews", news: x.id }); })); }))), priv());
    }
    function guestsTab(root) {
      var by = { yes: 0, maybe: 0, no: 0 }, kids = 0, g = { name: "", answer: "yes", adults: 1, kids: 0 }; v.replies.forEach(function (r) { by[r.answer]++; if (r.answer === "yes") kids += r.kids; });
      function stat(k, n) { return h("div", { class: "bk-stat" }, h("b", { text: String(n) }), h("span", { text: t("st")[k] })); }
      function num(key, label, lo) { return h("label", null, label, h("input", { type: "number", min: lo, max: 20, value: g[key], onchange: function (e) { g[key] = +e.target.value; } })); }
      root.append(h("div", { class: "bk-stats" }, stat("heads", v.heads), stat("kids", kids), stat("yes", by.yes), stat("maybe", by.maybe), stat("no", by.no), stat("opens", v.opens)), h("p", { class: "small muted", text: t("room", { n: v.room }) }), h("div", { class: "row" }, btn("sm ghost", t("refresh"), function () { act({ op: "manage" }); }), v.replies.length ? btn("sm ghost", t("csv"), csv) : null),
        v.replies.length ? h("ul", { class: "people" }, v.replies.slice().sort(function (a, b) { return b.upd - a.upd; }).map(function (r) {
          return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: r.name }), h("span", { class: "tag " + (r.answer === "yes" ? "kid" : r.answer === "no" ? "hon" : ""), text: t("st")[r.answer] }), h("div", { class: "small muted", text: [r.answer !== "no" ? t("adults") + ": " + r.adults + (r.kids ? ", " + t("children") + ": " + r.kids : "") : "", r.with ? t("with") + " " + r.with : ""].filter(Boolean).join(" · ") }), v.questions.map(function (q) { return r.said[q.id] ? h("div", { class: "small" }, h("b", { text: q.q + " " }), r.said[q.id]) : null; }), r.note ? h("p", { class: "small", text: "“" + r.note + "”" }) : null), sure(btn("xs danger", t("drop")), t("dropSure"), function () { act({ op: "dropReply", reply: r.id }); }));
        })) : h("p", { class: "empty", text: t("noReplies") }),
        v.rsvp.on ? h("details", { class: "ivp-sec" }, h("summary", { text: t("addG") }), h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); act(Object.assign({ op: "hostReply" }, g)); } }, field(g, "name", t("yn"), { maxlength: 60, required: true }), h("div", { class: "grid2" }, num("adults", t("adults").split(",")[0], 1), num("kids", t("children"), 0)), chips(t("rT"), { yes: t("st").yes, maybe: t("st").maybe, no: t("st").no }, function () { return g.answer; }, function (k) { g.answer = k; }), h("div", null, h("button", { type: "submit", class: "btn sm ghost" }, t("addG"))))) : null);
    }
    function csv() {
      // A cell that starts like a formula gets a quote mark, so a spreadsheet never runs what a guest typed.
      function c(x) { x = String(x === undefined ? "" : x); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; }
      var rows = [[t("yn"), t("rT"), t("adults"), t("children"), t("withW")].concat(v.questions.map(function (q) { return q.q; }), [t("noteH")])].concat(v.replies.map(function (r) { return [r.name, t("st")[r.answer], r.adults, r.kids, r.with].concat(v.questions.map(function (q) { return r.said[q.id]; }), [r.note]); }));
      save("homfetti-guests.csv", new Blob(["\ufeff" + rows.map(function (r) { return r.map(c).join(","); }).join("\r\n")], { type: "text/csv" }));
    }
    function messagesTab(root) {
      var form = h("div");
      root.append(h("h2", { text: t("msgsT") }), h("p", { class: "small muted", text: t("extrasT") }), h("div", { class: "row" }, btn("sm ghost", t("refresh"), function () { act({ op: "manage" }); }), btn("sm ghost", t("addOwn"), function () { var box = h("div", { class: "card ivp-wish" }); paint(box, v); box.className = "card ivp-wish iv-forms"; box.append(wishForm({ v: v, lang: ui(), can: ["wishes", "photos", "voices", "films"], when: true, who: { id: id, owner: owner }, done: function () { act({ op: "manage" }); } })); form.replaceChildren(box); })), form,
        v.adds.length ? h("ul", { class: "ivp-adds" }, v.adds.slice().reverse().map(function (x) {
          var pic = null, vo = null, fi = null; if (x.photo) { pic = h("img", { alt: "", class: "iv-thumb" }); piece(id, x.id, "p0", owner).then(function (b) { pic.src = URL.createObjectURL(new Blob([b], { type: "image/jpeg" })); }, function () {}); }
          if (x.voice) vo = btn("xs ghost", "▶ " + t("listen"), function () { whole(id, x.id, "v", x.voice, owner).then(function (b) { sound(b); }, function (e) { X.toast(e.message); }); });
          if (x.film) fi = h("div", null, btn("xs ghost", "▶ Video", function () { whole(id, x.id, "f", x.film, owner).then(function (b) { fi.replaceChildren(h("video", { controls: true, playsinline: true, src: URL.createObjectURL(b) })); }, function (e) { X.toast(e.message); }); }));
          return h("li", { class: x.on ? "on" : null }, pic, h("div", { class: "stack" }, h("b", { text: x.by }), x.text ? h("p", { text: x.text }) : null, vo, fi, h("small", { class: "muted", text: t(x.on ? "shown" : "hidden") + " · " + dayOf(x.at) + (x.keep ? "" : " · " + t("keepNo")) }), h("div", { class: "row" }, btn("xs " + (x.on ? "ghost" : "spark"), t(x.on ? "hide" : "show"), function () { act({ op: "allow", add: x.id, on: !x.on }); }), sure(btn("xs danger", t("drop")), t("dropSure"), function () { act({ op: "drop", add: x.id }); }))));
        })) : h("p", { class: "empty", text: t("noMsgs") }));
    }
    function files() { return v.adds.filter(function (x) { return x.on; }); }
    function afterTab(root) {
      var err = h("p", { class: "err", role: "alert" }), b, name = t("AL")[v.kind]; d = JSON.parse(JSON.stringify(v)); d.lang = v.langs[0]; peek = refresh = null; status = h("small", { class: "muted", role: "status" });
      root.append(h("section", { class: "card stack" }, h("h2", { text: name }), h("p", { text: t("afterT") }), v.langs.map(function (l) { return field(d.words[l], "thanks", t("thanks") + (v.langs.length > 1 ? " (" + t("L")[l] + ")" : ""), { maxlength: 600, rows: 3, lang: l, placeholder: t("thanksP") }, "textarea", touch); }), status,
        v.album ? h("div", { class: "stack" }, h("p", null, h("b", { text: t("albumIs") })), h("div", { class: "row" }, link("spark", t("open"), "#/i/" + id + "." + v.key), btn("ghost", t("albumOff"), function () { flush().then(function () { act({ op: "album", on: false }); }); })))
          : !v.live ? h("p", { class: "muted", text: t("notLive") }) : v.plan !== "ifull" ? h("div", { class: "stack" }, h("p", { text: t("needP", { why: t("WHY").album }) }), buy("ifull", err)) : h("div", null, b = btn("spark", t("albumOn"), function () { b.disabled = true; flush().then(function () { return act({ op: "album", on: true }); }).catch(function () { b.disabled = false; }); })), err),
        h("section", { class: "card stack" }, h("h3", { text: t("zip") }), files().length ? h("div", null, zipBtn()) : h("p", { class: "muted", text: t("laneNone") })), lane());
    }
    function gather(x) { // the files of one message, ready to save or move
      var out = []; function add(kind, ext, blob, secs) { out.push({ kind: kind, ext: ext, blob: blob, secs: secs }); }
      return (x.photo ? piece(id, x.id, "p0", owner).then(function (z) { add("photo", "jpg", new Blob([z], { type: "image/jpeg" })); }) : Promise.resolve()).then(function () { return x.voice && whole(id, x.id, "v", x.voice, owner).then(function (z) { add("voice", /webm/.test(x.voice.type) ? "webm" : /mpeg/.test(x.voice.type) ? "mp3" : "m4a", z, x.voice.secs); }); }).then(function () { return x.film && whole(id, x.id, "f", x.film, owner).then(function (z) { add("video", /webm/.test(x.film.type) ? "webm" : /quick/.test(x.film.type) ? "mov" : "mp4", z, x.film.secs); }); }).then(function () { return out; });
    }
    function zipBtn() {
      var b = btn("sm ghost", t("zip"), function () {
        b.disabled = true; b.textContent = t("zipping"); var all = [], text = v.words[v.lang].title + "\r\n\r\n";
        files().reduce(function (pr, x, i) { return pr.then(function () { return gather(x); }).then(function (fs) { var n = ("00" + (i + 1)).slice(-3) + "-" + x.by.replace(/[^\w\u00c0-\u024f -]/g, "").trim().slice(0, 30); text += (i + 1) + ". " + x.by + (x.when ? " (" + x.when + ")" : "") + "\r\n" + x.text + "\r\n\r\n"; fs.forEach(function (f) { all.push([n + "." + f.ext, f.blob]); }); }); }, Promise.resolve())
          .then(function () { all.unshift(["homfetti.txt", new Blob(["\ufeff" + text])]); return zip(all); }).then(function (z) { save("homfetti-memories.zip", z); b.disabled = false; b.textContent = t("zip"); }, function (e) { X.toast(e.message); b.disabled = false; b.textContent = t("zip"); });
      }); return b;
    }
    // Memory Lane is another part of Homfetti. This appears once it's there.
    function lane() {
      if (!window.HomfettiMemory || !window.HomfettiMemory.importEvent) return "";
      var q = { me: store("homfetti:myname") || "" }, out = h("p", { role: "status" }), b;
      return h("form", { class: "card stack", onsubmit: function (e) {
        e.preventDefault(); b.disabled = true; out.textContent = t("busy"); var items = [], ok = files().filter(function (x) { return x.keep; });
        if (!ok.length) { b.disabled = false; out.textContent = t("laneNone"); return; }
        ok.reduce(function (pr, x) { return pr.then(function () { return gather(x); }).then(function (fs) { var base = { by: x.by, text: x.text, caption: "", consent: { adultOk: true } }; if (v.date) base.date = v.date; if (!fs.length) items.push(Object.assign({ kind: "note" }, base)); fs.forEach(function (f, i) { items.push(Object.assign({}, base, { kind: f.kind, blob: f.blob, secs: f.secs }, i ? { text: "" } : {})); }); }); }, Promise.resolve())
          .then(function () { return window.HomfettiMemory.importEvent({ name: v.names, me: q.me, title: v.words[v.lang].title, occasion: { birthday: "birthday", newborn: "baby", shower: "baby", wedding: "wedding" }[v.kind] || "other", date: v.date || undefined, lang: v.lang, items: items }, X); })
          .then(function (r) { out.replaceChildren(t("laneDone", { a: r.added, b: r.skipped }) + " " + (r.why || "") + " ", h("a", { href: r.address, text: t("open") })); }, function (x) { b.disabled = false; out.textContent = x.message; });
      } }, h("h3", { text: t("lane") }), h("p", { class: "small muted", text: t("laneT") }), field(q, "me", t("laneMe"), { maxlength: 40, required: true }), out, h("div", null, b = h("button", { type: "submit", class: "btn sm ghost" }, t("lane"))));
    }
    window.addEventListener("pagehide", flush); window.addEventListener("hashchange", function off() { flush(); peek = refresh = null; document.body.classList.remove("iv-lock"); window.removeEventListener("hashchange", off); window.removeEventListener("pagehide", flush); });
  }
  // A plain zip file, without squeezing (photos and recordings are already small).
  function zip(list) {
    var tab = zip.t = zip.t || Array.from({ length: 256 }, function (_, n) { for (var k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
    function crc(b) { var c = ~0; for (var i = 0; i < b.length; i++) c = tab[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; }
    function le(a) { var o = []; a.forEach(function (x) { for (var i = 0; i < x[1]; i++) o.push(Math.floor(x[0] / Math.pow(256, i)) & 255); }); return new Uint8Array(o); }
    return Promise.all(list.map(function (f) { return f[1].arrayBuffer().then(function (b) { return [new TextEncoder().encode(f[0]), new Uint8Array(b)]; }); })).then(function (fs) {
      var out = [], dir = [], at = 0, size = 0; fs.forEach(function (f) { var c = crc(f[1]), mid = [[20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [c, 4], [f[1].length, 4], [f[1].length, 4], [f[0].length, 2], [0, 2]], a = le([[0x04034b50, 4]].concat(mid)), b = le([[0x02014b50, 4], [20, 2]].concat(mid, [[0, 2], [0, 2], [0, 2], [0, 4], [at, 4]])); out.push(a, f[0], f[1]); dir.push(b, f[0]); at += a.length + f[0].length + f[1].length; size += b.length + f[0].length; });
      return new Blob(out.concat(dir, [le([[0x06054b50, 4], [0, 2], [0, 2], [fs.length, 2], [fs.length, 2], [size, 4], [at, 4], [0, 2]])]), { type: "application/zip" });
    });
  }

  // ---------- A paper card with the QR code ----------
  function paper(id) {
    var m = mineAll()[id], me = ++turn; if (!m) return oops(new Error(t("gone"))); wait();
    api({ op: "manage", id: id, owner: m.owner }).then(function (r) {
      if (me !== turn) return; GIFT = r.invite.kind === "gift"; var v = r.invite, L = lines(v, v.lang), url = X.base() + "#/i/" + id + "." + v.key, n = 1;
      page(v.names, function () {
        function one() { var c = h("div", { class: "ivp-paper" }), q = h("div", { class: "qr" }), o = h("div", { class: "iv-orn" }); paint(c, v); c.className += " ivp-paper"; q.innerHTML = qrSvg(url).createSvgTag({ cellSize: 4, margin: 2, scalable: true }); o.innerHTML = ornament(v.design); c.append(o, h("p", { class: "iv-kick", text: t(v.gather ? "hi" : "newsHi", null, v.lang) }), h("h2", { class: "iv-names", text: v.words[v.lang].title }), h("p", { class: "iv-msg", text: v.words[v.lang].message }), h("p", null, h("b", { text: L.when || L.born })), h("p", { text: [v.venue, v.address].filter(Boolean).join(", ") }), q, h("p", { class: "small", text: t("scan", null, v.lang) }), h("p", { class: "iv-from", text: t("from", { h: v.host }, v.lang) })); return c; }
        X.render(wrap([h("div", { class: "row noprint" }, link("sm ghost", t("tabs").share, "#/invite/" + id + "/share"), btn("sm spark", t("print"), function () { window.print(); }), btn("sm ghost", n === 1 ? "4 / A4" : "1 / A4", function () { n = n === 1 ? 4 : 1; again(); })), v.live ? null : X.say("flit", t("notLive")), h("div", { class: "ivp-sheet n" + n }, Array.from({ length: n }, one))])); fonts();
      });
    }).catch(function (e) { page(t("name"), function () { oops(e); }); });
  }

  // ---------- A guest opens the link ----------
  function guest(code) {
    var id = code.split(".")[0], key = code.split(".")[1], me = ++turn, old = (store(MINE) || {})[id] || {}, own = !!mineAll()[id]; wait();
    api({ op: "open", id: id, key: key, reply: old.reply, secret: old.secret }).then(function (r) {
      if (me !== turn) return; GIFT = r.invite.kind === "gift"; var v = r.invite, been = false; if (!store(UI) || v.langs.indexOf(ui()) < 0) store(UI, v.lang);
      try { been = !!sessionStorage.getItem("iv:" + id); } catch (e) {}
      X.title(v.words[v.lang].title);
      X.render(invitation(v, { key: key, lang: ui(), start: been ? "card" : "open", onlang: function (l) { store(UI, l); }, onopen: function () { try { sessionStorage.setItem("iv:" + id, "1"); } catch (e) {} } }));
      if (!own) api({ op: "opened", id: id, key: key }).catch(function () {});
    }).catch(function (e) { if (me === turn) page(t("noOpen"), function () { oops(e, t("noOpen")); }); });
  }

  window.HomfettiInvites = {
    door: door,
    close: function () { if (X) hush(); turn++; document.body.classList.remove("iv-guest", "iv-full", "iv-lock"); }, // on leaving any page
    route: function (p, x) {
      X = x; GIFT = false; hush(); turn++; var full = p[0] === "i" || (p[0] === "design" && p[2] !== "start"); document.body.classList.toggle("iv-guest", p[0] === "i"); document.body.classList.toggle("iv-full", full);
      if (p[0] === "i" && p[1]) return guest(p[1]);
      if (p[0] === "design" && Z.designs[p[1]]) return p[2] === "start" ? begin(p[1]) : tryOut(p[1]);
      if (p[0] === "invite" && p[1]) return p[2] === "print" ? paper(p[1].split(".")[0]) : organizer(p[1], p[2], p.slice(2));
      gallery();
    }
  };
})();
