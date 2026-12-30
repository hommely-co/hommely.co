/* Together, Anywhere: relatives in different places make one thing together. A film, a family timeline, a child's chronicle or a
   capsule for a future day. Uses the helpers of app.js, the letter screen of letters.js and the pictures of together-art.js. */
(function () {
  "use strict";
  var API = "/api/homfetti-together", WORK = "/api/homfetti-together-work", STORE = "homfetti:together", SENT = "homfetti:tgpieces", UI = "homfetti:ui", X = null, timer = null, turn = 0;
  var COLOR = { confetti: "sunny", post: "rose", stars: "night", story: "lilac" }, KINDS = ["film", "memories", "chronicle", "capsule"], RANK = ["voices", "capsule", "film", "chronicle"];
  var T = {
    en: {
      name: "Together, Anywhere", other: "Español", busy: "One moment...", lead: "One family, many places, one beautiful memory. Everyone records from their own phone and Homfetti puts it together.",
      door: "Everyone sends a video, their voice or a photo from wherever they are. Homfetti makes one film.", start: "Start one", what: "What would you like to make?",
      K: { film: "Group video", memories: "Family memories", chronicle: "Child's chronicle", capsule: "Memory capsule" },
      KT: { film: "Everyone records a message. It becomes one film, with an opening, music and all their names.", memories: "A private family timeline that keeps growing: photos, voices and stories, year by year.", chronicle: "A storybook of a child's life, told by the people who love them.", capsule: "Messages that stay closed until a birthday, a graduation or any day you choose." },
      how1: "You start it", how1t: "Say who it's for and pick a look.", how2: "Everyone adds a piece", how2t: "They open your link and record on their phone. No app, no account.", how3: "One shared moment", how3t: "You approve each message, and send one private link.",
      flit: "Grandma is far away? Give me the link. I fly to every phone.", mine: "What you're making", none: "", open: "Open", gone: "No longer available", drop: "Remove", n1: "1 message", nN: "{n} messages", waitN: "{n} to approve", draft: "Collecting", sent: "Sent, not opened yet", opened: "Opened", opensOn: "Opens {d}",
      plans: "Prices", plansT: "Start free. Pay once, only if what you make needs more. No subscription.", free: "Free", P: { free: "Free memory", voices: "Voice collection", capsule: "Future memory capsule", film: "Group celebration video", chronicle: "Family chronicle" }, PF: "Up to {n} messages, {v} with video. Film up to {m} minutes. Kept for {d}.", v1: "1", y1: "1 year", y2: "2 years", d90: "90 days", trial: "Prices are being tested.", off: "Paid plans open soon. Everything you've collected is saved.",
      to: "Who is it for?", toP: "Their name", toC: "The child's first name", from: "Who is it from?", fromP: "For example: the whole family", occ: "What is it for?", lang: "Language of the gift", look: "Choose the look", create: "Create it",
      O: { birthday: "Birthday", anniversary: "Anniversary", wedding: "Wedding", baby: "New baby", graduation: "Graduation", farewell: "Farewell", retirement: "Retirement", getwell: "Get well", thanks: "Thank you", love: "I love you", holiday: "Holidays", bedtime: "Bedtime story", other: "Just because" },
      BIG: { birthday: "Happy birthday, {to}!", anniversary: "Happy anniversary, {to}!", wedding: "To your new life, {to}!", baby: "Welcome, {to}!", graduation: "You did it, {to}!", farewell: "We'll miss you, {to}!", retirement: "Your time now, {to}!", getwell: "Get well soon, {to}!", thanks: "Thank you, {to}!", love: "We love you, {to}!", holiday: "Happy holidays, {to}!", bedtime: "Good night, {to}", other: "This is for you, {to}" },
      H: { confetti: "Confetti", post: "Airmail", stars: "Starry night", story: "Storybook" },
      guard: "I'm this child's parent or guardian, or I have their permission to make this.", guardT: "Use a first name only. There is no public page: only people with your private link can open it.",
      forX: "For {to}", s1: "Invite everyone", s1t: "Send this link to family and friends. Not to {to}!", s1m: "Send this link to anyone in the family who has a memory to add.", inviteMsg: "It's a surprise for {to}! {From} is making something together, wherever we are. Add your video, your voice or a photo here. It takes two minutes and you don't need an account:", inviteMsgM: "{From} is keeping our family's memories together. Add yours here, with a video, your voice or a photo. You don't need an account:", dueMsg: "Please send it before {d}.",
      copyL: "Or copy the link", qr: "Show QR code", noq: "Hide QR code", ask: "What should they say? (optional)", askP: "Tell the story of the day you met Rosa", due: "Last day to add messages (optional)", dueT: "Everyone sees this in their own time zone.", save: "Save", saved: "Saved", clear: "Remove date", day: "Day", time: "Time", zone: "Time zone",
      s2: "The messages", empty: "Nothing here yet. Add yours first, so everyone sees how it's done.", addMine: "Add my message", refresh: "Check for new messages", isNew: "New", yes: "In", no: "Left out", approve: "Use it", leave: "Leave out", up: "Move up", down: "Move down", more: "Trim and details", less: "Close", prep: "Getting it ready...", badF: "This recording couldn't be used. Ask {by} to send it again.", sure: "Remove for good?", trim: "Trim", trimT: "Keep from {a} to {b}", sFrom: "Start", sTo: "End", title: "Title", when: "When was it?", whenP: "1987 or 1987-06", spot: "Picture of the place", approveT: "Nothing is shared until you approve it.", tr: "Translate the messages", trT: "Into English and Spanish, only for people who said yes. The original always stays.", trDone: "Translated.",
      SP: { "": "None", house: "A house", apartment: "Apartments", town: "A town", backyard: "A backyard", farm: "A farm", sea: "By the sea", kitchen: "A kitchen", park: "A park", night: "A starry night", snow: "Snow", party: "A party" },
      s3: "The look and the music", bigT: "Title (optional)", last: "The last words", lastP: "We're far away, and right beside you.", music: "Music", M: { "": "No music", party: "Party", road: "Road trip", lull: "Lullaby", own: "My own song" }, listen: "Listen", stop: "Stop", song: "Choose a song from this device", songT: "MP3 or M4A, up to 12 MB. Songs you hear on the radio or on streaming usually can't be used.", rights: "I made this song, or I have permission to use it here.", ours: "These three tunes are Homfetti's own, so you can use them.", when2: "The day it opens", whenT: "Until then they only see a countdown. You can change things until that moment.", whenD: "Nobody can open it before this moment. Homfetti doesn't send it by itself: send the link now, or add a reminder to your calendar.", keepT: "After it opens, it's kept for the time in your plan, not for ever. Download a copy to keep.", ics: "Add to my calendar", now: "Open right away",
      s4: "The film", s4t: "Homfetti joins every approved message into one film with an opening, names, places and music.", s4o: "Optional: also make one film with every approved message.", mk: "Make the film", mkA: "Make it again", drawing: "Drawing the pictures {a} of {b}", sending: "Sending the pictures", making: "Making the film: part {a} of {b}", making0: "The film is about to start", leaveOk: "You can close this page. It keeps going.", stale: "You changed something. Make the film again to include it.", failF: "The film couldn't be finished. Please try again.", dl: "Download the film", needOk: "Approve at least one message first.", needP: "This needs a plan first. See below.",
      sP: "Choose a plan", need: "You have {n} approved messages, {v} with video. This is what fits:", none2: "This is more than the biggest plan holds. Leave out some messages.", freeN: "To send it free: up to 3 messages, 1 with video.", pay: "Continue to payment", payN: "One payment, no subscription. You pay on Stripe's secure page.", have: "Your plan: {p}", upg: "You only pay the difference.", paid: "Payment received. Thank you!", paidW: "Waiting for the payment to be confirmed. This page checks by itself.", paidF: "The payment didn't go through. Nothing was unlocked, and you can try again.", test: "Practice mode: no card and no money.",
      s5: "Send it", as: "See it as {to}", noFilm: "The film isn't made yet. Without it, {to} sees the messages one after another.", sendB: "Finish and get the link", sendQ: "After this, nobody can add or change messages. Ready?", sendQ2: "You can still change it until the day it opens. Ready?", sendQ3: "You'll get the private link for the family. You can keep adding memories.", ok: "Yes, finish", not: "Not yet",
      doneT: "It's ready for {to}!", doneM: "Your family timeline is ready to share", linkT: "Send this private link to {to}.", linkM: "Share this private link with your family. Anyone who has it can see it.", linkC: "You can send it now. It opens by itself on {d}.", shareMsg: "{to}, {from} made something for you, from everywhere we are. Tap to open it, with sound:", shareM: "Our family's memories, all together. Tap to open them, with sound:", notOpen: "Not opened yet", openedOn: "Opened on {d}", R: { love: "{to} loved it", laugh: "{to} laughed a lot", tears: "{to} cried happy tears", hug: "{to} sent a big hug" }, until: "Kept until {d}. Download it to keep it for longer.", reopen: "Make changes before it opens",
      all: "Download everything", allT: "The film, every message, and the words, in one zip file.", packing: "Packing {a} of {b}...", priv: "Private links and deleting", priv1: "Copy my organizer link", priv1t: "It opens this page on another phone. Don't share it: whoever has it can change everything.", newI: "Change the invitation link", newK: "Change the private link", newT: "The old link stops working right away.", newQ: "Stop the old link?", newOk: "New link ready.", del: "Delete everything", delQ: "Delete it for everyone?", deleted: "Everything was deleted.",
      addT: "A surprise for {to}", addM: "Add a memory for {to}", addBy: "{From} invited you. Record it here, on this phone.", dueG: "Please send it before {d} (your time).", soFar: "{n} people have added theirs.", closed: "This isn't taking new messages any more.", yn: "Your name", place: "Where are you? (optional)", placeP: "Your city", q1: "How do you want to say it?", V: { video: "Video", voice: "Voice", photo: "Photo", words: "Words" },
      recV: "Turn on the camera", recA: "Record my voice", go: "Start recording", halt: "Stop recording", again: "Record again", flip: "Turn the camera around", pickV: "Choose a video", pickP: "Choose a photo", chP: "Change the photo", rec: "Recording {a} of {b}", maxV: "Up to 2 minutes. Say {to}'s name at the start!", maxA: "Up to 90 seconds.", in3: "Starting in {n}", look1: "Watch it before you send it.", words: "Your words", wordsO: "A few words (optional)", wordsP: "A memory, a joke, a wish...", sub: "Subtitles (optional)", subT: "Write what you say, for anyone who can't hear it or doesn't speak your language.", tongue: "Language of your message", askQ: "A question for them (optional)", askQP: "What was your favorite toy?",
      agree: "{From} can keep this and share it privately with {to}. If a child appears or speaks, I'm their parent or guardian, or I have permission.", ai: "Optional: my written words can be translated and read aloud by AI.", aiT: "My face and my voice are never copied, changed or used to train AI.", put: "Send my message", retry: "Try again from where it stopped", upN: "Sending... {p}%", keepOpen: "Keep this page open until it finishes.",
      ty: "Your message is on its way!", tyT: "Shhh, {to} doesn't know yet.", tyM: "It's with the family's memories now.", prepG: "We're getting your recording ready. You can close this page.", okG: "Your recording is ready.", badG: "Your recording couldn't be used. Please record it again.", another: "Add another one", back: "Take my message back", backQ: "Delete it for good?", backOk: "Your message was deleted.", youS: "What you sent",
      mail: "Something from everywhere, for you!", hi: "Hello, {to}. I flew a long way with this.", fr: "It's from {from}.", feel: "How did it make you feel? Tap a picture.", makeOne: "Make one for someone I love", play: "Play", again2: "Open it again", watch: "The film", each: "Every message", line: "Year by year", some: "More memories", transOn: "Show translations", transOff: "Hide translations", waitT: "Something is waiting for you, {to}", waitB: "It's from {from}. It opens on {d}.", late: "It's almost ready. {From} is finishing the last details.", D: ["days", "hours", "minutes", "seconds"], cant: "This can't be opened", tapS: "Tap a friend and tell them your answer!",
      noCam: "Homfetti needs your permission to use the camera and microphone. Allow it and try again, or choose a video.", noRec: "This browser can't record here. Choose a video instead, or open the link in Safari or Chrome.", noMic: "Homfetti needs your permission to use the microphone. Allow it and try again.", bigV: "That video is over 160 MB. Choose a shorter one, or record it here.", offline: "You seem to be offline. Check your connection and try again.", wrong: "Something went wrong. Please try again.", need1: "Record something, add a photo or write a few words.", needA: "Tick the first box so we can keep and share your message.", stopF: "Stop the recording first."
    },
    es: {
      name: "Juntos, donde sea", other: "English", busy: "Un momento...", lead: "Una familia, muchos lugares, un solo recuerdo. Cada quien graba desde su teléfono y Homfetti lo une todo.",
      door: "Todos mandan un video, su voz o una foto desde donde estén. Homfetti hace una sola película.", start: "Empezar", what: "¿Qué quieres hacer?",
      K: { film: "Video en grupo", memories: "Recuerdos de familia", chronicle: "Crónica infantil", capsule: "Cápsula de recuerdos" },
      KT: { film: "Todos graban un mensaje. Se convierte en una película con apertura, música y los nombres de todos.", memories: "Una línea de tiempo privada que sigue creciendo: fotos, voces e historias, año por año.", chronicle: "Un libro con la vida de un niño o una niña, contado por quienes más le quieren.", capsule: "Mensajes que se quedan cerrados hasta un cumpleaños, un grado o el día que elijas." },
      how1: "Tú empiezas", how1t: "Di para quién es y elige el estilo.", how2: "Todos agregan algo", how2t: "Abren tu enlace y graban en su teléfono. Sin app y sin cuenta.", how3: "Un momento compartido", how3t: "Apruebas cada mensaje y mandas un solo enlace privado.",
      flit: "¿La abuela está lejos? Dame el enlace. Yo vuelo a todos los teléfonos.", mine: "Lo que estás haciendo", none: "", open: "Abrir", gone: "Ya no está disponible", drop: "Quitar", n1: "1 mensaje", nN: "{n} mensajes", waitN: "{n} por aprobar", draft: "Reuniendo mensajes", sent: "Enviado, sin abrir", opened: "Abierto", opensOn: "Se abre el {d}",
      plans: "Precios", plansT: "Empieza gratis. Paga una sola vez, solo si necesitas más. Sin suscripción.", free: "Gratis", P: { free: "Recuerdo gratis", voices: "Colección de voces", capsule: "Cápsula de recuerdos", film: "Video de celebración en grupo", chronicle: "Crónica familiar" }, PF: "Hasta {n} mensajes, {v} con video. Película de hasta {m} minutos. Se guarda {d}.", v1: "1", y1: "1 año", y2: "2 años", d90: "90 días", trial: "Estamos probando los precios.", off: "Los planes de pago abren pronto. Todo lo que reuniste está guardado.",
      to: "¿Para quién es?", toP: "Su nombre", toC: "Su primer nombre", from: "¿De parte de quién?", fromP: "Por ejemplo: toda la familia", occ: "¿Cuál es la ocasión?", lang: "Idioma del regalo", look: "Elige el estilo", create: "Crear",
      O: { birthday: "Cumpleaños", anniversary: "Aniversario", wedding: "Boda", baby: "Bebé", graduation: "Graduación", farewell: "Despedida", retirement: "Jubilación", getwell: "Que te mejores", thanks: "Gracias", love: "Te quiero", holiday: "Fiestas", bedtime: "Cuento para dormir", other: "Porque sí" },
      BIG: { birthday: "¡Feliz cumpleaños, {to}!", anniversary: "¡Feliz aniversario, {to}!", wedding: "¡Por su nueva vida, {to}!", baby: "¡Te damos la bienvenida, {to}!", graduation: "¡Lo lograste, {to}!", farewell: "¡Te vamos a extrañar, {to}!", retirement: "¡Ahora te toca a ti, {to}!", getwell: "¡Que te mejores pronto, {to}!", thanks: "¡Gracias, {to}!", love: "¡Te queremos, {to}!", holiday: "¡Felices fiestas, {to}!", bedtime: "Buenas noches, {to}", other: "Esto es para ti, {to}" },
      H: { confetti: "Confeti", post: "Correo aéreo", stars: "Noche estrellada", story: "Cuento" },
      guard: "Soy su mamá, su papá o su tutor legal, o tengo su permiso para hacer esto.", guardT: "Usa solo el primer nombre. No hay ninguna página pública: solo lo abre quien tenga tu enlace privado.",
      forX: "Para {to}", s1: "Invita a todos", s1t: "Manda este enlace a la familia y a los amigos. ¡A {to} no!", s1m: "Manda este enlace a quien tenga un recuerdo de la familia.", inviteMsg: "¡Es una sorpresa para {to}! {From} prepara algo entre todos, estemos donde estemos. Agrega aquí tu video, tu voz o una foto. Toma dos minutos y no necesitas cuenta:", inviteMsgM: "{From} está reuniendo los recuerdos de la familia. Agrega los tuyos aquí, con un video, tu voz o una foto. No necesitas cuenta:", dueMsg: "Mándalo antes del {d}.",
      copyL: "O copia el enlace", qr: "Mostrar código QR", noq: "Ocultar código QR", ask: "¿Qué quieres que cuenten? (opcional)", askP: "Cuenta cómo conociste a Rosa", due: "Último día para agregar mensajes (opcional)", dueT: "Cada quien lo ve en su propia hora.", save: "Guardar", saved: "Guardado", clear: "Quitar la fecha", day: "Día", time: "Hora", zone: "Zona horaria",
      s2: "Los mensajes", empty: "Todavía no hay nada. Agrega el tuyo primero, para que todos vean cómo se hace.", addMine: "Agregar mi mensaje", refresh: "Ver si hay mensajes nuevos", isNew: "Nuevo", yes: "Incluido", no: "Fuera", approve: "Incluir", leave: "Dejar fuera", up: "Subir", down: "Bajar", more: "Recortar y detalles", less: "Cerrar", prep: "Lo estamos preparando...", badF: "Esta grabación no se pudo usar. Pídele a {by} que la mande otra vez.", sure: "¿Quitar para siempre?", trim: "Recortar", trimT: "Dejar de {a} a {b}", sFrom: "Inicio", sTo: "Final", title: "Título", when: "¿Cuándo fue?", whenP: "1987 o 1987-06", spot: "Dibujo del lugar", approveT: "Nada se comparte hasta que lo apruebes.", tr: "Traducir los mensajes", trT: "Al español y al inglés, solo de quienes dijeron que sí. El original siempre se queda.", trDone: "Traducido.",
      SP: { "": "Ninguno", house: "Una casa", apartment: "Edificios", town: "Un pueblo", backyard: "Un patio", farm: "Una finca", sea: "Junto al mar", kitchen: "Una cocina", park: "Un parque", night: "Noche estrellada", snow: "Nieve", party: "Una fiesta" },
      s3: "El estilo y la música", bigT: "Título (opcional)", last: "Las últimas palabras", lastP: "Estamos lejos, y a tu lado.", music: "Música", M: { "": "Sin música", party: "Fiesta", road: "De viaje", lull: "Canción de cuna", own: "Mi propia canción" }, listen: "Escuchar", stop: "Parar", song: "Elegir una canción de este dispositivo", songT: "MP3 o M4A, hasta 12 MB. Las canciones de la radio o de las aplicaciones de música casi nunca se pueden usar.", rights: "Yo hice esta canción, o tengo permiso para usarla aquí.", ours: "Estas tres melodías son de Homfetti, así que puedes usarlas.", when2: "El día en que se abre", whenT: "Hasta entonces solo se ve una cuenta regresiva. Puedes hacer cambios hasta ese momento.", whenD: "Nadie puede abrirlo antes. Homfetti no lo manda solo: envía el enlace desde ya, o pon un recordatorio en tu calendario.", keepT: "Después de abrirse, se guarda el tiempo de tu plan, no para siempre. Descarga una copia para conservarlo.", ics: "Agregar a mi calendario", now: "Que se abra de una vez",
      s4: "La película", s4t: "Homfetti une los mensajes aprobados en una película con apertura, nombres, lugares y música.", s4o: "Opcional: haz también una película con todos los mensajes aprobados.", mk: "Hacer la película", mkA: "Hacerla otra vez", drawing: "Dibujando las imágenes: {a} de {b}", sending: "Enviando las imágenes", making: "Haciendo la película: parte {a} de {b}", making0: "La película está por empezar", leaveOk: "Puedes cerrar esta página. Todo sigue.", stale: "Cambiaste algo. Haz la película otra vez para incluirlo.", failF: "La película no se pudo terminar. Inténtalo otra vez.", dl: "Descargar la película", needOk: "Aprueba al menos un mensaje primero.", needP: "Esto necesita un plan primero. Míralo abajo.",
      sP: "Elige un plan", need: "Tienes {n} mensajes aprobados, {v} con video. Esto es lo que te sirve:", none2: "Es más de lo que cabe en el plan más grande. Deja fuera algunos mensajes.", freeN: "Para enviarlo gratis: hasta 3 mensajes, 1 con video.", pay: "Continuar al pago", payN: "Un solo pago, sin suscripción. Pagas en la página segura de Stripe.", have: "Tu plan: {p}", upg: "Solo pagas la diferencia.", paid: "Pago recibido. ¡Gracias!", paidW: "Esperamos la confirmación del pago. Esta página revisa sola.", paidF: "El pago no se completó. No se activó nada y puedes intentarlo otra vez.", test: "Modo de práctica: sin tarjeta y sin dinero.",
      s5: "Envíalo", as: "Verlo como {to}", noFilm: "Todavía no has hecho la película. Sin ella, {to} ve los mensajes uno tras otro.", sendB: "Terminar y recibir el enlace", sendQ: "Después nadie podrá agregar ni cambiar mensajes. ¿Terminamos?", sendQ2: "Puedes cambiarlo hasta el día en que se abra. ¿Terminamos?", sendQ3: "Vas a recibir el enlace privado para la familia. Podrás seguir agregando recuerdos.", ok: "Sí, terminar", not: "Todavía no",
      doneT: "¡Ya está listo para {to}!", doneM: "La línea de tiempo de tu familia está lista", linkT: "Manda este enlace privado a {to}.", linkM: "Comparte este enlace privado con tu familia. Quien lo tenga puede verlo.", linkC: "Puedes mandarlo ya. Se abre solo el {d}.", shareMsg: "{to}, {from} hizo algo para ti, desde todos los lugares donde estamos. Toca para abrirlo, con sonido:", shareM: "Los recuerdos de la familia, todos juntos. Toca para abrirlos, con sonido:", notOpen: "Todavía no se ha abierto", openedOn: "Se abrió el {d}", R: { love: "A {to} le encantó", laugh: "{to} se rio mucho", tears: "{to} lloró de felicidad", hug: "{to} mandó un abrazo grande" }, until: "Se guarda hasta el {d}. Descárgalo para conservarlo más tiempo.", reopen: "Hacer cambios antes de que se abra",
      all: "Descargar todo", allT: "La película, cada mensaje y los textos, en un archivo zip.", packing: "Empacando {a} de {b}...", priv: "Enlaces privados y borrar", priv1: "Copiar mi enlace de organizador", priv1t: "Abre esta página en otro teléfono. No lo compartas: quien lo tenga puede cambiarlo todo.", newI: "Cambiar el enlace de invitación", newK: "Cambiar el enlace privado", newT: "El enlace anterior deja de funcionar de inmediato.", newQ: "¿Anular el enlace anterior?", newOk: "El enlace nuevo está listo.", del: "Borrar todo", delQ: "¿Borrarlo para todos?", deleted: "Se borró todo.",
      addT: "Una sorpresa para {to}", addM: "Agrega un recuerdo para {to}", addBy: "Te invita {from}. Grábalo aquí, en este teléfono.", dueG: "Mándalo antes del {d} (tu hora).", soFar: "Ya hay {n} mensajes.", closed: "Ya no se reciben más mensajes.", yn: "Tu nombre", place: "¿Dónde estás? (opcional)", placeP: "Tu ciudad", q1: "¿Cómo lo quieres decir?", V: { video: "Video", voice: "Voz", photo: "Foto", words: "Palabras" },
      recV: "Encender la cámara", recA: "Grabar mi voz", go: "Empezar a grabar", halt: "Parar la grabación", again: "Grabar otra vez", flip: "Voltear la cámara", pickV: "Elegir un video", pickP: "Elegir una foto", chP: "Cambiar la foto", rec: "Grabando {a} de {b}", maxV: "Hasta 2 minutos. ¡Empieza diciendo el nombre de {to}!", maxA: "Hasta 90 segundos.", in3: "Empieza en {n}", look1: "Míralo antes de enviarlo.", words: "Tus palabras", wordsO: "Unas palabras (opcional)", wordsP: "Un recuerdo, un chiste, un deseo...", sub: "Subtítulos (opcional)", subT: "Escribe lo que dices, para quien no pueda oírlo o no hable tu idioma.", tongue: "Idioma de tu mensaje", askQ: "Una pregunta (opcional)", askQP: "¿Cuál era tu juguete favorito?",
      agree: "{From} puede guardar esto y compartirlo en privado con {to}. Si aparece o habla un menor, soy su mamá, su papá o su tutor, o tengo permiso.", ai: "Opcional: una IA puede traducir y leer en voz alta mis palabras escritas.", aiT: "Mi cara y mi voz nunca se copian, se cambian ni se usan para entrenar una IA.", put: "Enviar mi mensaje", retry: "Seguir desde donde quedó", upN: "Enviando... {p}%", keepOpen: "Deja esta página abierta hasta que termine.",
      ty: "¡Tu mensaje va en camino!", tyT: "Shhh, {to} todavía no lo sabe.", tyM: "Ya está con los recuerdos de la familia.", prepG: "Estamos preparando tu grabación. Puedes cerrar esta página.", okG: "Tu grabación está lista.", badG: "Tu grabación no se pudo usar. Grábala otra vez.", another: "Agregar otro", back: "Retirar mi mensaje", backQ: "¿Borrarlo para siempre?", backOk: "Tu mensaje se borró.", youS: "Lo que enviaste",
      mail: "¡Algo para ti, desde todas partes!", hi: "Hola, {to}. Volé muy lejos con esto.", fr: "Es de {from}.", feel: "¿Cómo te hizo sentir? Toca un dibujo.", makeOne: "Hacer uno para alguien que quiero", play: "Reproducir", again2: "Abrirlo otra vez", watch: "La película", each: "Todos los mensajes", line: "Año por año", some: "Más recuerdos", transOn: "Ver traducciones", transOff: "Ocultar traducciones", waitT: "Algo te está esperando, {to}", waitB: "Es de {from}. Se abre el {d}.", late: "Ya casi está. {From} está terminando los últimos detalles.", D: ["días", "horas", "minutos", "segundos"], cant: "Esto no se puede abrir", tapS: "¡Toca a un amigo y cuéntale tu respuesta!",
      noCam: "Homfetti necesita tu permiso para usar la cámara y el micrófono. Permítelo e inténtalo otra vez, o elige un video.", noRec: "Este navegador no puede grabar aquí. Elige un video, o abre el enlace en Safari o Chrome.", noMic: "Homfetti necesita tu permiso para usar el micrófono. Permítelo e inténtalo otra vez.", bigV: "Ese video pesa más de 160 MB. Elige uno más corto o grábalo aquí.", offline: "Parece que no hay conexión. Revísala e inténtalo otra vez.", wrong: "Algo salió mal. Inténtalo otra vez.", need1: "Graba algo, agrega una foto o escribe unas palabras.", needA: "Marca la primera casilla para que podamos guardar y compartir tu mensaje.", stopF: "Primero para la grabación."
    }
  };
  var TONGUE = { en: "English", es: "Español", fr: "Français", pt: "Português", it: "Italiano", de: "Deutsch", nl: "Nederlands", pl: "Polski", uk: "Українська", ar: "العربية", hi: "हिन्दी", tl: "Tagalog", zh: "中文", ja: "日本語", ko: "한국어", other: "···" };

  // ---------- Small helpers ----------
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }
  function ui() { var u = store(UI); return u === "es" || u === "en" ? u : /^es/.test(navigator.language || "") ? "es" : "en"; }
  function t(k, o, lang) { var s = T[lang || ui()][k]; return typeof s === "string" ? fill(s, o) : s; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, q) { if (q === "From" && o && o.from) return o.from.charAt(0).toUpperCase() + o.from.slice(1); return o && o[q] !== undefined ? o[q] : ""; }); }
  function h() { return X.h.apply(null, arguments); }
  function btn(cls, text, fn, more) { return h("button", Object.assign({ type: "button", class: "btn " + cls, onclick: fn }, more), text); }
  function fillIn(el) { el.replaceChildren.apply(el, [].slice.call(arguments, 1).filter(Boolean)); }
  function link(cls, text, href) { return h("a", { class: "btn " + cls, href: href }, text); }
  function answer(r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || t("wrong")); e.status = r.status; throw e; } return j; }); }
  function off() { throw new Error(t("offline")); }
  function api(body) { return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ ui: ui() }, body)) }).then(answer, off); }
  function later(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function put(id, file, key, blob, tries) { // tries again by itself when the connection drops
    return fetch(API + "?ui=" + ui() + "&id=" + id + "&file=" + file, { method: "PUT", headers: { "x-tg-key": key, "content-type": "application/octet-stream" }, body: blob }).then(answer, off)
      .catch(function (e) { if (tries > 0 && !(e.status < 500)) return later((5 - tries) * 1300).then(function () { return put(id, file, key, blob, tries - 1); }); throw e; });
  }
  function each(list, many, fn) { var i = 0, fail = null; function one() { if (fail || i >= list.length) return Promise.resolve(); var n = i++; return fn(list[n], n).then(one, function (e) { fail = e; throw e; }); } return Promise.all(Array.from({ length: Math.min(many, list.length) }, one)); }
  var kicked = {};
  function kick(jobs) { (jobs || []).forEach(function (j) { var k = j.id + j.job; if (Date.now() - (kicked[k] || 0) < 20000) return; kicked[k] = Date.now(); fetch(WORK, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(j), keepalive: true }).catch(function () { kicked[k] = 0; }); }); }
  function src(id, file, tk) { return API + "?id=" + id + "&file=" + file + "&t=" + encodeURIComponent(tk); }
  function whole(u, size, type) { // a big file, piece by piece
    var n = Math.max(1, Math.ceil(size / 2.4e6)), out = []; return each(Array.from({ length: n }), 3, function (_, i) { return fetch(u + "&n=" + i).then(function (r) { return r.ok ? r.blob() : answer(r); }).then(function (b) { out[i] = b; }); }).then(function () { return new Blob(out, { type: type }); });
  }
  function get(u) { return fetch(u).then(function (r) { return r.ok ? r.blob() : answer(r); }); }
  function saveAs(blob, name) { var a = h("a", { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); }
  function mineAll() { return store(STORE) || {}; }
  function keep(id, x) { var m = mineAll(); if (x) m[id] = x; else delete m[id]; store(STORE, m); }
  function money(n, cur) { try { var w = n % 100 === 0 ? 0 : 2; return cur.toUpperCase() + " " + new Intl.NumberFormat("en", { style: "currency", currency: cur.toUpperCase(), currencyDisplay: "narrowSymbol", minimumFractionDigits: w, maximumFractionDigits: w }).format(n / 100); } catch (e) { return cur.toUpperCase() + " " + (n / 100).toFixed(2); } }
  function when(ms, zone, lang) { var o = { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }; if (new Date(ms).getFullYear() !== new Date().getFullYear()) o.year = "numeric"; try { return new Intl.DateTimeFormat(lang || ui(), Object.assign({ timeZone: zone || undefined }, o)).format(ms); } catch (e) { return new Date(ms).toLocaleString(); } }
  function dayOf(ms) { return new Date(ms).toLocaleDateString(ui(), { year: "numeric", month: "long", day: "numeric" }); }
  function myZone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; } }
  function local(ms, zone) { var p = {}; new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms).forEach(function (x) { p[x.type] = x.value; }); return [p.year + "-" + p.month + "-" + p.day, p.hour + ":" + p.minute]; }
  function epoch(day, time, zone) { var want = Date.parse(day + "T" + time + ":00Z"), at = want; for (var i = 0; i < 3; i++) { var l = local(at, zone); at += want - Date.parse(l[0] + "T" + l[1] + ":00Z"); } return at; }
  function clock(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function top(kids, wide) { return h("div", { class: "wrap pad stack bk tg" + (wide ? "" : " narrow") }, h("div", { class: "row end" }, btn("xs ghost", t("other"), function () { store(UI, ui() === "es" ? "en" : "es"); again(); }, { lang: ui() === "es" ? "en" : "es" })), kids); }
  var again = function () {};
  function page(name, draw) { again = draw; X.title(name); draw(); }
  function wait() { X.render(h("div", { class: "spin" }, X.img("flit"), h("p", { role: "status", text: t("busy") }))); }
  function oops(e, head) { page(t("name"), function () { X.render(top([h("h1", { text: head || t("name") }), X.say("flit", e.message), h("div", { class: "row" }, link("spark", t("start"), "#/together"))])); }); }
  function chips(label, opts, get1, set) { var box = h("div", { class: "typepick", role: "group", "aria-label": label }); (function draw() { box.replaceChildren.apply(box, Object.keys(opts).map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String(get1() === k), onclick: function () { set(k); draw(); } }, opts[k]); })); })(); return h("div", { class: "stack tg-tight" }, h("b", { text: label }), box); }
  function input(d, key, label, attrs, tag, note) { var i = h(tag || "input", Object.assign({ id: "tg-" + key, oninput: function (e) { d[key] = e.target.value; } }, attrs)); i.value = d[key] || ""; return h("label", null, label, note ? h("small", { text: note }) : null, i); }
  function select(d, key, label, opts, fn) { var s = h("select", { id: "tg-" + key, onchange: function (e) { d[key] = e.target.value; if (fn) fn(); } }, Object.keys(opts).map(function (k) { return h("option", { value: k }, opts[k]); })); s.value = d[key] || ""; return h("label", null, label, s); }
  function check(d, key, text, more, fn) { return h("label", { class: "check tg-check" }, h("input", { type: "checkbox", id: "tg-" + key, checked: d[key] || null, onchange: function (e) { d[key] = e.target.checked; if (fn) fn(); } }), h("span", null, text, more ? h("small", { text: " " + more }) : null)); }
  function sure(b, ask, fn) { b.addEventListener("click", function () { if (b.dataset.sure) return fn(b); var was = b.textContent; b.dataset.sure = "1"; b.textContent = ask; setTimeout(function () { delete b.dataset.sure; if (b.isConnected && !b.disabled) b.textContent = was; }, 5000); }); return b; }
  function share(text, url, id) {
    var box = h("div", { class: "bk-qr", hidden: true }), b;
    return h("div", { class: "stack" }, X.sendButtons(t("name"), text + " " + url), h("label", null, t("copyL"), h("input", { id: id, readonly: true, value: url, onclick: function (e) { e.target.select(); } })), h("div", { class: "row" }, b = btn("sm ghost", t("qr"), function () { if (!box.firstChild) { var q = qrcode(0, "M"); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } box.hidden = !box.hidden; b.textContent = t(box.hidden ? "qr" : "noq"); })), box);
  }
  function ics(b, url) { // a reminder in any calendar app
    function z(ms) { return new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ""); } function e(s) { return String(s).replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n"); }
    saveAs(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hommely//Homfetti//EN", "BEGIN:VEVENT", "UID:" + b.id + "@hommely.co", "DTSTAMP:" + z(Date.now()), "DTSTART:" + z(b.openAt), "DTEND:" + z(b.openAt + 18e5), "SUMMARY:" + e(t("forX", b, b.lang) + " · Homfetti"), "DESCRIPTION:" + e(url), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Homfetti", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n")], { type: "text/calendar" }), "homfetti.ics");
  }
  function big(b) { return b.title || fill(T[b.lang].BIG[b.occasion] || T[b.lang].BIG.other, b); }
  function ordered(list, kind) { return kind !== "memories" ? list : list.slice().sort(function (a, b) { return !a.when - !b.when || (a.when < b.when ? -1 : a.when > b.when ? 1 : 0); }); }
  function kinds(sel) { return h("div", { class: "tg-kinds" }, KINDS.map(function (k) { return h("a", { class: "tg-kind k-" + k, href: "#/together/new/" + k, "aria-current": sel === k ? "true" : null }, h("span", { class: "tg-pic", "aria-hidden": "true" }, h("i"), h("i"), h("i"), X.img({ film: "flit", memories: "pip", chronicle: "spark", capsule: "pip" }[k])), h("b", { text: t("K")[k] }), h("span", { text: t("KT")[k] })); })); }

  // ---------- The door, the first page, and starting one ----------
  function door(x) { X = x; return h("a", { class: "bk-door tg-door", href: "#/together" }, h("span", { class: "tg-fly", "aria-hidden": "true" }, h("i"), h("i"), h("i"), X.img("flit")), h("span", null, h("b", { text: t("name") }), h("span", { text: t("door") }))); }
  function home() {
    var m = mineAll(), ids = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; }), st = null, cost = null;
    page(t("name"), draw);
    if (ids.length) api({ op: "mine", list: ids.slice(0, 40).map(function (id) { return { id: id, owner: m[id].owner }; }) }).then(function (r) { st = r.list; if (here("#/together")) draw(); }, function () {});
    api({ op: "plans" }).then(function (r) { cost = r; if (here("#/together")) draw(); }, function () {});
    function draw() {
      X.render(top([
        h("section", { class: "tg-hero" }, h("div", { class: "stack" }, h("h1", { text: t("name") }), h("p", { class: "lead", text: t("lead") })), h("div", { class: "tg-map", "aria-hidden": "true" }, h("i"), h("i"), h("i"), h("i"), X.img("flit"), X.img("pip"), X.img("spark"))),
        ids.length ? h("section", { class: "stack" }, h("h2", { text: t("mine") }), h("ul", { class: "people" }, ids.map(function (id) {
          var q = st && st[id], s = !st ? t("busy") : !q || q.gone ? t("gone") : [t("K")[q.kind], q.pieces === 1 ? t("n1") : t("nN", { n: q.pieces }), q.wait ? t("waitN", { n: q.wait }) : "", q.opened ? t("opened") : q.state === "sent" ? (q.openAt > Date.now() ? t("opensOn", { d: when(q.openAt) }) : t("sent")) : t("draft")].filter(Boolean).join(" · ");
          return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: t("forX", { to: q && q.to || m[id].to }) }), h("div", { class: "small muted", text: s })), q && q.gone ? btn("sm ghost", t("drop"), function () { keep(id); home(); }) : link("sm", t("open"), "#/together/m/" + id));
        }))) : null,
        h("section", { class: "stack" }, h("h2", { text: t("what") }), kinds()),
        h("ol", { class: "bk-how" }, [1, 2, 3].map(function (n) { return h("li", null, h("b", { text: t("how" + n) }), h("span", { text: t("how" + n + "t") })); })), X.say("flit", t("flit")),
        cost ? h("section", { class: "stack" }, h("h2", { text: t("plans") }), h("p", { text: t("plansT") + " " + t("trial") }), cost.mode === "off" ? h("p", { class: "bk-soon", text: t("off") }) : null, h("ul", { class: "tg-price" }, ["free"].concat(RANK).map(function (k) { return h("li", null, h("b", { text: t("P")[k] }), h("strong", { text: k === "free" ? t("free") : money(cost.prices[cost.currency][k], cost.currency) }), h("span", { text: planText(cost.plans[k]) })); }))) : null], true));
    }
  }
  function planText(p) { return t("PF", { n: p.pieces, v: p.videos, m: p.minutes, d: p.days > 700 ? t("y2") : p.days > 300 ? t("y1") : t("d90") }); }
  function here(hash) { return location.hash === hash || location.hash.indexOf(hash + "/") === 0; }
  function looks(d, b, fn) { // the four openings, drawn the way the film will open
    var box = h("div", { class: "tg-looks", role: "group", "aria-label": t("look") });
    ["confetti", "post", "stars", "story"].forEach(function (k) { var c = h("canvas", { width: 320, height: 180, "aria-hidden": "true" }), q = h("button", { type: "button", "aria-pressed": String(d.theme === k), onclick: function () { d.theme = k; [].forEach.call(box.children, function (z) { z.setAttribute("aria-pressed", String(z === q)); }); if (fn) fn(); } }, c, h("span", { text: t("H")[k] })); box.append(q); q.look = function () { var v = Object.assign({}, b(), { theme: k }); window.HomfettiArt.peek(c, v, { top: v.from, title: big(v) }, []).catch(function () {}); }; q.look(); });
    box.again = function () { [].forEach.call(box.children, function (q) { q.look(); }); }; looks.box = box;
    return h("div", { class: "stack tg-tight" }, h("b", { text: t("look") }), box);
  }
  function create(kind) {
    if (KINDS.indexOf(kind) < 0) kind = "film";
    var d = { kind: kind, occasion: { film: "birthday", memories: "other", chronicle: "bedtime", capsule: "graduation" }[kind], to: "", from: "", lang: ui(), theme: { film: "confetti", memories: "post", chronicle: "story", capsule: "stars" }[kind], tune: { film: "party", memories: "road", chronicle: "lull", capsule: "road" }[kind], guardian: false };
    page(t("K")[kind], function () {
      var err = h("p", { class: "err", role: "alert" }), b, occ = Object.assign({}, t("O")); if (kind !== "chronicle") delete occ.bedtime;
      X.render(top([h("h1", { text: t("K")[kind] }), h("p", { class: "lead", text: t("KT")[kind] }), h("form", { class: "card stack", onsubmit: function (e) {
        e.preventDefault(); err.textContent = ""; b.disabled = true; b.textContent = t("busy");
        api(Object.assign({ op: "create", zone: myZone() }, d)).then(function (r) { keep(r.id, { owner: r.owner, to: d.to, kind: kind, at: Date.now() }); X.go("#/together/m/" + r.id); }).catch(function (x) { err.textContent = x.message; b.disabled = false; b.textContent = t("create"); });
      } }, input(d, "to", t("to"), { maxlength: 40, required: true, placeholder: t(kind === "chronicle" ? "toC" : "toP"), autocomplete: "off", onchange: function () { looks.box.again(); } }), input(d, "from", t("from"), { maxlength: 60, required: true, placeholder: t("fromP") }), kind === "memories" ? null : chips(t("occ"), occ, function () { return d.occasion; }, function (k) { d.occasion = k; if (looks.box) looks.box.again(); }), chips(t("lang"), { en: "English", es: "Español" }, function () { return d.lang; }, function (k) { d.lang = k; }),
        looks(d, function () { return { to: d.to || t("toP"), from: d.from || t("fromP").replace(/^.*: /, ""), lang: d.lang, occasion: d.occasion }; }), kind === "chronicle" ? h("div", { class: "stack" }, check(d, "guardian", t("guard")), h("p", { class: "small muted", text: t("guardT") })) : null, err, h("div", { class: "row" }, b = h("button", { class: "btn spark", type: "submit" }, t("create"))))]));
    });
  }
  window.HomfettiTogether = {
    door: door,
    route: function (p, x) {
      X = x; clearInterval(timer); timer = null; turn++; tidy();
      if (p[1] === "new") return create(p[2]);
      if (p[1] === "m" && p[2]) return manage(p[2], p.slice(3));
      if (p[1] === "add" && p[2]) return guest(p[2]);
      if (p[1] === "open" && p[2]) return reader(p[2]);
      home();
    }
  };

  // ---------- Recording: only one at a time, and everything is let go when the page changes ----------
  var live = null;
  function tidy() { if (live) { var l = live; live = null; clearInterval(l.tick); if (l.rec && l.rec.state !== "inactive") { l.rec.onstop = null; try { l.rec.stop(); } catch (e) {} } if (l.s) l.s.getTracks().forEach(function (z) { z.stop(); }); window.HomfettiLetters.session("playback"); } }
  function recorder(mode, d, name, changed) { // mode: "video" or "voice". What was recorded or chosen stays in d[mode].
    var box = h("div", { class: "tg-rec" }), max = mode === "video" ? 120 : 90, err = h("p", { class: "err", role: "alert" }), status = h("p", { class: "tg-clock", role: "status" }), side = "user", view = null;
    function fail(m) { tidy(); draw(); err.textContent = m; }
    function open1() {
      err.textContent = ""; tidy();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return fail(t("noRec"));
      window.HomfettiLetters.session("play-and-record"); status.textContent = t("busy");
      var my = turn; navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: mode === "video" ? { facingMode: side, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } } : false }).then(function (s) {
        if (my !== turn || !box.isConnected) return s.getTracks().forEach(function (z) { z.stop(); });
        live = { s: s }; if (mode === "voice") begin(); else ready1();
      }, function () { fail(t(mode === "video" ? "noCam" : "noMic")); });
    }
    function ready1() { // the camera is on: look at yourself first
      status.textContent = t("maxV", { to: name }); view = h("video", { class: "tg-view" + (side === "user" ? " mirror" : ""), playsinline: true, muted: true, autoplay: true }); view.muted = true; view.srcObject = live.s; var p = view.play(); if (p) p.catch(function () {});
      var go = btn("spark tg-big", t("go"), function () { var n = 3; go.disabled = true; flip.hidden = true; (function down() { if (!live) return; if (!n) return begin(); status.textContent = t("in3", { n: n-- }); live.tick = setTimeout(down, 800); })(); }), flip = btn("sm ghost", t("flip"), function () { side = side === "user" ? "environment" : "user"; open1(); });
      box.replaceChildren(view, status, h("div", { class: "row" }, go, flip), err); go.focus({ preventScroll: true });
    }
    function begin() {
      var types = mode === "video" ? ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"] : ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"], type = types.filter(function (z) { return MediaRecorder.isTypeSupported(z); })[0], bits = [], t0 = Date.now(), r;
      try { r = new MediaRecorder(live.s, Object.assign(mode === "video" ? { videoBitsPerSecond: 2600000, audioBitsPerSecond: 96000 } : { audioBitsPerSecond: 64000 }, type ? { mimeType: type } : {})); } catch (e) { return fail(t("noRec")); }
      var stop = btn("spark tg-big live", t("halt"), function () { if (r.state !== "inactive") r.stop(); });
      if (mode === "voice") box.replaceChildren(h("div", { class: "wave tg-wave", "aria-hidden": "true" }, [1, 2, 3, 4, 5, 6, 7].map(function () { return h("i"); })), status, h("div", { class: "row" }, stop), err); else { box.replaceChildren(view, status, h("div", { class: "row" }, stop), err); box.classList.add("on"); }
      r.ondataavailable = function (e) { if (e.data.size) bits.push(e.data); };
      r.onerror = function () { fail(t("wrong")); };
      r.onstop = function () { var b = new Blob(bits, { type: (r.mimeType || type || "").split(";")[0] || (mode === "video" ? "video/mp4" : "audio/mp4") }); live && (live.rec = null); tidy(); box.classList.remove("on"); if (b.size > 1000) take(b); draw(); };
      live.rec = r; r.start(1000); stop.focus({ preventScroll: true }); tell();
      live.tick = setInterval(tell, 500);
      function tell() { var n = (Date.now() - t0) / 1000; status.textContent = t("rec", { a: clock(n), b: clock(max) }); if ((n >= max || !box.isConnected) && r.state !== "inactive") r.stop(); }
    }
    function take(b) { if (d[mode] && d[mode].url) URL.revokeObjectURL(d[mode].url); d[mode] = b ? { blob: b, url: URL.createObjectURL(b) } : null; if (changed) changed(); }
    function draw() {
      var got = d[mode]; status.textContent = got ? t("look1") : t(mode === "video" ? "maxV" : "maxA", { to: name }); if (mode === "voice" && got) status.textContent = "";
      box.replaceChildren.apply(box, [got ? h(mode === "video" ? "video" : "audio", { src: got.url, controls: true, playsinline: true, class: mode === "video" ? "tg-view" : null }) : "", status, h("div", { class: "row" }, btn(got ? "ghost" : "spark tg-big", got ? t("again") : t(mode === "video" ? "recV" : "recA"), open1), mode === "video" ? h("label", { class: "btn ghost lt-file" }, t("pickV"), h("input", { type: "file", accept: "video/*", id: "tg-file-v", onchange: function (e) { var f = e.target.files[0]; if (!f) return; err.textContent = ""; if (f.size > 160e6) { err.textContent = t("bigV"); return; } tidy(); take(f); draw(); } })) : null), err]);
    }
    draw(); return box;
  }

  // ---------- Adding a message: relatives, and the organizer too ----------
  function pieceForm(who, b, done) {
    var d = store("homfetti:tgdraft-" + b.id) || {}, got = null, way = d.way || "video", err = h("p", { class: "err", role: "alert" }), bar = h("div", { class: "tg-bar", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": t("put"), hidden: true }, h("i")), note = h("p", { class: "small", role: "status" }), stage = h("div", { class: "stack" }), more = h("div", { class: "stack" }), go, story = b.kind === "memories" || b.kind === "chronicle";
    d = { by: d.by || store("homfetti:myname") || "", place: d.place || store("homfetti:myplace") || "", text: d.text || "", sub: d.sub || "", title: d.title || "", when: d.when || "", ask: d.ask || "", spot: d.spot || "", tongue: d.tongue || ui(), agree: false, ai: false, photo: null, video: null, voice: null };
    function save() { store("homfetti:tgdraft-" + b.id, { way: way, by: d.by, place: d.place, text: d.text, sub: d.sub, title: d.title, when: d.when, ask: d.ask, spot: d.spot, tongue: d.tongue }); } // the words survive a closed page
    function pic() {
      var box = h("div", { class: "stack" }); (function draw() { box.replaceChildren(d.photo ? h("img", { class: "lt-thumb", alt: "", src: URL.createObjectURL(d.photo) }) : "", h("div", { class: "row" }, h("label", { class: "btn lt-file " + (d.photo || way !== "photo" ? "ghost" : "spark tg-big") }, t(d.photo ? "chP" : "pickP"), h("input", { type: "file", accept: "image/*", id: "tg-file-p", onchange: function (e) { var f = e.target.files[0]; if (f) window.HomfettiLetters.shrink(f).then(function (z) { d.photo = z; got = null; draw(); }, function (x) { err.textContent = x.message; }); } })), d.photo ? btn("sm ghost", t("drop"), function () { d.photo = null; got = null; draw(); }) : null)); })(); return box;
    }
    var ways = h("div", { class: "tg-ways", role: "group", "aria-label": t("q1") }, ["video", "voice", "photo", "words"].map(function (k) { return h("button", { type: "button", "data-way": k, onclick: function () { tidy(); way = k; got = null; save(); draw(); } }, h("i", { "aria-hidden": "true", class: "w-" + k }), t("V")[k]); }));
    function draw() {
      [].forEach.call(ways.children, function (q) { q.setAttribute("aria-pressed", String(q.dataset.way === way)); });
      var words = input(d, "text", way === "words" ? t("words") : t("wordsO"), { maxlength: 700, rows: way === "words" ? 6 : 2, placeholder: t("wordsP") }, "textarea"), rec = way === "video" || way === "voice";
      stage.replaceChildren.apply(stage, (way === "video" ? [recorder("video", d, b.to, fresh)] : way === "voice" ? [recorder("voice", d, b.to, fresh), pic(), words] : way === "photo" ? [pic(), words] : [words]).concat(rec ? [h("details", { class: "bk-x" }, h("summary", null, h("b", { text: t("sub") })), h("div", { class: "stack" }, input(d, "sub", t("subT"), { maxlength: 700, rows: 3 }, "textarea")))] : []));
    }
    function fresh() { got = null; }
    function form1(e) {
      e.preventDefault(); err.textContent = ""; if (live) { err.textContent = t("stopF"); return; }
      var v = way === "video" ? d.video : null, a = way === "voice" ? d.voice : null, p = way === "voice" || way === "photo" ? d.photo : null, text = way === "video" ? "" : d.text.trim();
      if (!v && !a && !p && !text) { err.textContent = t("need1"); return; } if (!d.agree) { err.textContent = t("needA"); f.querySelector("#tg-agree").focus(); return; }
      go.disabled = true; bar.hidden = false; note.textContent = t("keepOpen"); show(1);
      var files = []; if (p) files.push(["photo", p]); if (a) files.push(["rawv", a.blob]); if (v) for (var i = 0; i * 2.4e6 < v.blob.size; i++) files.push(["u" + i, v.blob.slice(i * 2.4e6, (i + 1) * 2.4e6)]);
      var sum = files.reduce(function (n, x) { return n + x[1].size; }, 0) || 1, sent = 0, leave = function (z) { z.preventDefault(); z.returnValue = ""; }; window.addEventListener("beforeunload", leave);
      function show(n) { bar.setAttribute("aria-valuenow", n); bar.firstChild.style.width = n + "%"; go.textContent = t("upN", { p: n }); }
      (got ? api({ op: "have", id: b.id, piece: got.piece, secret: got.secret }) : api(Object.assign({ op: "add" }, who, { by: d.by, place: d.place, text: text, sub: v || a ? d.sub : "", title: d.title, when: d.when, ask: d.ask, spot: d.spot, tongue: d.tongue, agree: true, ai: d.ai, photo: !!p, voice: !!a, video: v ? { size: v.blob.size } : null })).then(function (r) { got = r; return { have: [] }; })).then(function (r) {
        return each(files.filter(function (x) { if (r.have.indexOf(x[0]) < 0) return true; sent += x[1].size; return false; }), 2, function (x) { return put(b.id, got.piece + "-" + x[0], got.secret, x[1], 4).then(function () { sent += x[1].size; show(Math.max(1, Math.round(sent / sum * 98))); }); });
      }).then(function () { return api({ op: "done", id: b.id, piece: got.piece, secret: got.secret }); }).then(function (r) {
        window.removeEventListener("beforeunload", leave); kick(r.work); store("homfetti:myname", d.by); store("homfetti:myplace", d.place); try { localStorage.removeItem("homfetti:tgdraft-" + b.id); } catch (x) {}
        if (!who.owner) { var all = store(SENT) || []; all.unshift({ id: b.id, piece: got.piece, secret: got.secret, by: d.by, to: b.to, way: way, at: Date.now() }); store(SENT, all.slice(0, 60)); }
        done(got, r.work.length > 0);
      }).catch(function (x) { window.removeEventListener("beforeunload", leave); if (x.status === 404) got = null; err.textContent = x.message; note.textContent = ""; go.disabled = false; go.textContent = t(got ? "retry" : "put"); });
    }
    var f = h("form", { class: "stack tg-form", onsubmit: form1, oninput: save },
      input(d, "by", t("yn"), { maxlength: 40, required: true, autocomplete: "name" }), input(d, "place", t("place"), { maxlength: 50, placeholder: t("placeP"), autocomplete: "address-level2" }),
      h("b", { text: t("q1") }), ways, stage, more, select(d, "tongue", t("tongue"), TONGUE, save),
      h("div", { class: "tg-ok stack" }, check(d, "agree", t("agree", b)), check(d, "ai", t("ai")), h("p", { class: "small muted", text: t("aiT") })), err, bar, note, h("div", { class: "row" }, go = h("button", { class: "btn spark tg-big", type: "submit" }, t("put"))));
    if (story) more.append(h("div", { class: "bk-two" }, input(d, "title", t("title"), { maxlength: 70 }), input(d, "when", t("when"), { maxlength: 7, placeholder: t("whenP"), inputmode: "numeric", pattern: "(1[89]|20)[0-9][0-9](-(0[1-9]|1[0-2]))?" })));
    if (b.kind === "chronicle") more.append(select(d, "spot", t("spot"), t("SP"), save), input(d, "ask", t("askQ"), { maxlength: 140, placeholder: t("askQP") }));
    draw(); return f;
  }
  function guest(code) {
    var id = code.split(".")[0], inv = code.split(".")[1], my = turn, b, last = null, prep = ""; wait();
    api({ op: "invited", id: id, invite: inv }).then(function (r) { if (my !== turn) return; b = r.it; if (!store(UI) && !/^(en|es)/.test(navigator.language || "")) store(UI, b.lang); page(t(b.kind === "memories" ? "addM" : "addT", b), draw); }, function (e) { if (my === turn) oops(e, t("cant")); });
    function draw() {
      tidy(); var sent = (store(SENT) || []).filter(function (q) { return q.id === id; });
      X.render(top([h("section", { class: "bk-guest lt-" + COLOR[b.theme] }, h("div", { class: "bk-crew", "aria-hidden": "true" }, X.img("flit"), X.img("pip"), X.img("spark")), h("h1", { text: t(b.kind === "memories" ? "addM" : "addT", b) }), h("p", { text: t("addBy", b) }), b.count > 1 ? h("p", { text: t("soFar", { n: b.count }) }) : null),
        last ? thanks() : b.closed ? X.say("flit", t("closed")) : [b.ask ? X.say("spark", b.ask) : null, b.due ? h("p", { class: "bk-soon", text: t("dueG", { d: when(b.due) }) }) : null, h("div", { class: "card" }, pieceForm({ id: id, invite: inv }, b, function (got, work) { last = got; prep = work ? "wait" : ""; b.count++; draw(); window.scrollTo(0, 0); if (work) watch(); }))],
        sent.length ? h("section", { class: "card stack" }, h("h2", { class: "tg-h3", text: t("youS") }), h("ul", { class: "people" }, sent.map(function (q) { return h("li", { class: "person" }, h("div", null, h("span", { class: "nm", text: q.by }), h("div", { class: "small muted", text: t("V")[q.way] + " · " + dayOf(q.at) })), sure(btn("sm danger", t("back")), t("backQ"), function (x) { x.disabled = true; api({ op: "undo", id: id, piece: q.piece, secret: q.secret }).catch(function (e) { if (e.status !== 404) throw e; }).then(function () { store(SENT, (store(SENT) || []).filter(function (z) { return z.piece !== q.piece; })); if (last && last.piece === q.piece) last = null; b.count = Math.max(0, b.count - 1); X.toast(t("backOk")); draw(); }, function (e) { x.disabled = false; X.toast(e.message); }); })); }))) : null]));
    }
    function thanks() { return h("section", { class: "card stack", role: "status" }, X.say(prep === "bad" ? "pip" : "flit", prep === "bad" ? t("badG") : t("ty") + " " + t(b.kind === "memories" ? "tyM" : "tyT", b)), prep === "wait" ? h("p", { text: t("prepG") }) : prep === "done" ? h("p", { text: t("okG") }) : null, h("div", { class: "row" }, btn(prep === "bad" ? "spark" : "ghost", t("another"), function () { last = null; draw(); }), link("ghost", t("makeOne"), "#/together"))); }
    function watch() { clearInterval(timer); var n = 0; timer = setInterval(function () { if (my !== turn || !last || n++ > 60) return clearInterval(timer); api({ op: "piece", id: id, piece: last.piece, secret: last.secret }).then(function (r) { kick(r.work); if (r.prep !== "wait") { clearInterval(timer); prep = r.prep; if (my === turn && last) draw(); } }, function () {}); }, 5000); }
  }

  // ---------- The envelope and what's inside ----------
  function said(p, lang, on) { return on && p.tr && p.tr[lang] && p.tongue !== lang ? p.tr[lang] : null; }
  function info(p) { return [p.place, p.when].filter(Boolean).join(" · "); }
  function play(b, tk, more) {
    var L = b.lang, x = function (k, o) { return t(k, o, L); }, list = ordered(b.pieces.filter(function (p) { return p.prep !== "bad" && p.prep !== "wait"; }), b.kind), clips = {}, n = 0, cur = null, held = false, vid = h("video", { playsinline: true, preload: "auto", controls: true }), useFilm = b.film && b.film.state === "done" && (b.kind === "film" || b.kind === "capsule");
    function finish() { var c = cur; if (!c) return; cur = null; vid.pause(); c.next(); }
    vid.addEventListener("ended", finish);
    vid.addEventListener("timeupdate", function () { if (cur && cur.cut && vid.currentTime >= cur.cut[1] - .04 && !vid.paused) finish(); });
    vid.addEventListener("play", function () { if (cur) { cur.btn.hidden = true; cur.box.classList.add("playing"); } });
    vid.addEventListener("pause", function () { if (cur) { cur.box.classList.remove("playing"); if (!vid.ended) cur.btn.hidden = false; } });
    vid.addEventListener("error", function () { var c = cur; if (!c || !vid.getAttribute("src") || c.tried) return; c.tried = true; whole(c.url, c.size, c.type).then(function (z) { c.url = URL.createObjectURL(z); if (cur === c) start(c, true); }, function (e) { c.btn.textContent = e.message; c.btn.disabled = true; }); }); // some networks don't pass a video on bit by bit: get it whole
    function start(c, fresh) {
      if (cur !== c || fresh) { cur = c; held = false; vid.className = c.sound ? "tg-ear" : ""; vid.controls = !c.sound; vid.src = c.url; vid.load(); if (c.cut && c.cut[0]) vid.addEventListener("loadedmetadata", function () { try { vid.currentTime = c.cut[0]; } catch (e) {} }, { once: true }); }
      else if (!held) try { vid.currentTime = c.cut ? c.cut[0] : 0; } catch (e) {}
      held = false; if (vid.parentNode !== c.slot) c.slot.append(vid); var p = vid.play(); if (p) p.catch(function () { c.btn.hidden = false; });
    }
    function clip(z, o) { // a scene that plays something. The screen asks for "v<n>" when the scene comes up: that's when it starts.
      var id = n++, c = clips[id] = Object.assign({ next: z.next }, o); c.slot = h("div", { class: "tg-slot" }); c.btn = h("button", { type: "button", class: "lt-play", onclick: function () { start(c); } }, x("play")); c.box = h("div", { class: "tg-play" + (o.sound ? " s" : "") }, o.sound ? h("div", { class: "wave", "aria-hidden": "true" }, [1, 2, 3, 4, 5, 6, 7].map(function () { return h("i"); })) : null, c.slot, c.btn); return { line: ["", "", "v" + id], box: c.box };
    }
    var lead = big(b), people = b.pieces.map(function (p) { return p.by; }).filter(function (q, i, a) { return a.indexOf(q) === i; });
    window.HomfettiLetters.play({ to: b.to, from: b.from, lang: L, color: COLOR[b.theme], template: "album", reader: "tg", message: "", rec: {}, said: [], pages: list.map(function (p) { return { say: p.voice || p.video ? 0 : null }; }) }, function (name) {
      if (name[0] === "v") { start(clips[name.slice(1)]); return new Promise(function () {}); }
      if (name[0] === "p") return Promise.resolve(src(b.id, list[Number(name.slice(1))].id + "-photo", tk));
      return Promise.reject(new Error("quiet"));
    }, Object.assign({
      after: "#/together", words: { mail: x("mail"), hi: x("hi"), from: x("fr"), album: lead, feel: x("feel"), reply: x("makeOne") },
      onopen: function () {
        var c = clips[Object.keys(clips)[0]], root = document.querySelector(".lt"), first = useFilm ? src(b.id, "film", tk) : (list.filter(function (p) { return p.video || p.voice; }).map(function (p) { return src(b.id, p.id + (p.video ? "-clip" : "-voice"), tk); })[0]);
        if (first) { vid.src = first; var p = vid.play(); if (p) p.then(function () { if (!cur) vid.pause(); }, function () {}); } // inside the tap, so the phone lets it play later
        if (root && window.MutationObserver) new MutationObserver(function () { if (root.classList.contains("paused") && cur) { held = true; vid.pause(); } }).observe(root, { attributes: true, attributeFilter: ["class"] });
        if (more && more.opened) more.opened();
      },
      onclose: function () { cur = null; vid.pause(); vid.removeAttribute("src"); },
      pages: function (z) {
        if (useFilm) { var f = clip(z, { url: src(b.id, "film", tk), size: b.film.size, type: "video/mp4" }); z.add("s-tgfilm", [f.line], [f.box], { stay: true }); return; }
        list.forEach(function (p, i) {
          var tr = said(p, L, true), own = p.tongue === L, text = p.text, cap = p.sub, kids = [], c = null, head1 = [p.when, p.title].filter(Boolean).join(" · ");
          if (p.video || p.voice) c = clip(z, { url: src(b.id, p.id + (p.video ? "-clip" : "-voice"), tk), size: p.size, type: p.video ? "video/mp4" : "audio/mp4", cut: p.cut, sound: !p.video });
          if (b.kind === "chronicle" && p.spot && !p.photo && !p.video) { var pl = window.HomfettiCards.place(p.spot); if (pl) kids.push(h("button", { type: "button", class: "tg-place", "aria-label": x("SP")[p.spot], onclick: function () { z.chime([784, 988, 1319, 1568]); z.pop(); } }, pl)); }
          if (p.photo) kids.push(h("figure", null, z.photo(i, p.title || p.text || p.by)));
          if (c) kids.push(c.box);
          kids.push(h("div", { class: "bk-words" }, head1 ? h("small", { text: head1 }) : null, text ? h("p", { lang: p.tongue === "other" ? null : p.tongue, text: text }) : null, tr && tr.text ? h("p", { class: "tg-tr", lang: L, text: tr.text }) : null, cap ? h("p", { class: "tg-cap", lang: p.tongue === "other" ? null : p.tongue, text: cap }) : null, tr && tr.sub ? h("p", { class: "tg-cap tg-tr", lang: L, text: tr.sub }) : null, h("b", { text: p.by }), p.place ? h("span", { class: "tg-pin", text: p.place }) : null));
          var read = (tr && tr.text) || text, lines = c ? [c.line] : [["pip", p.by + (p.place ? ", " + p.place : "") + (head1 ? ". " + head1 : "") + "."], ["pip", read || "", p.quiet || (!own && !(tr && tr.text)) ? "q" : undefined]].filter(function (q) { return q[1]; });
          z.add("s-book s-tg" + (p.photo ? " has" : "") + (p.video ? " vid" : ""), lines, kids, c ? { stay: true } : { gap: 2600 });
          if (p.ask) { var ask = (tr && tr.ask) || p.ask, told = h("p", { class: "bk-tell", role: "status" }); z.add("s-game", [["spark", ask, p.quiet ? "q" : undefined]], [h("div", { class: "bk-game" }, h("h2", { text: ask }), h("p", { text: x("tapS") }), h("div", { class: "tg-pals" }, ["flit", "pip", "spark"].map(function (w) { return h("button", { type: "button", "aria-label": w[0].toUpperCase() + w.slice(1), onclick: function () { z.chime([523, 659, 784, 1047]); z.pop(); told.textContent = "♥"; setTimeout(z.next, 1800); } }, X.img(w)); })), told)], { stay: true }); }
        });
        if (b.last) z.add("s-paper", [["pip", b.last]], h("p", { text: b.last }), { gap: 2600 });
      }
    }, more), X);
    void people;
  }

  // ---------- For the person who receives it ----------
  function gallery(b, tk, pre) { // everything on one page, to come back to
    var list = ordered(b.pieces, b.kind), tr = false, box = h("div", { class: b.kind === "memories" ? "tg-line" : "tg-wall" }), any = list.some(function (p) { return said(p, ui(), true); });
    function draw() {
      var year = null; box.replaceChildren.apply(box, list.reduce(function (out, p) {
        var y = p.when ? p.when.slice(0, 4) : t("some"), s = said(p, ui(), tr), who = h("div", { class: "tg-who" }, h("b", { text: p.by }), info(p) ? h("span", { class: "small", text: info(p) }) : null);
        if (b.kind === "memories" && y !== year) { year = y; out.push(h("h3", { class: "tg-year", text: y })); }
        out.push(h("article", { class: "tg-item" }, p.title ? h("h4", { text: (s && s.title) || p.title }) : null, p.photo ? h("img", { loading: "lazy", alt: p.title || p.by, src: src(b.id, p.id + "-photo", tk) }) : null, p.video && p.prep !== "wait" ? h("video", { controls: true, playsinline: true, preload: "none", poster: src(b.id, p.id + "-thumb", tk), src: src(b.id, p.id + "-clip", tk) + (p.cut ? "#t=" + p.cut.join(",") : "") }) : null, p.voice && p.prep !== "wait" ? h("audio", { controls: true, preload: "none", src: src(b.id, p.id + "-voice", tk) + (p.cut ? "#t=" + p.cut.join(",") : "") }) : null,
          p.text ? h("p", { text: (s && s.text) || p.text }) : null, p.sub ? h("p", { class: "tg-cap", text: (s && s.sub) || p.sub }) : null, who)); return out;
      }, []));
    }
    draw(); void pre;
    return h("section", { class: "stack" }, h("div", { class: "row tg-between" }, h("h2", { text: t(b.kind === "memories" ? "line" : "each") }), any ? btn("sm ghost", t("transOn"), function (e) { tr = !tr; e.currentTarget.textContent = t(tr ? "transOff" : "transOn"); draw(); }) : null), box);
  }
  function filmBox(b, tk) { return h("div", { class: "stack" }, h("video", { class: "tg-film", controls: true, playsinline: true, preload: "metadata", src: src(b.id, "film", tk) }), h("div", { class: "row" }, btn("sm", t("dl"), function (e) { var z = e.currentTarget, was = z.textContent; z.disabled = true; z.textContent = t("busy"); whole(src(b.id, "film", tk), b.film.size, "video/mp4").then(function (f) { saveAs(f, "homfetti-" + plain(b.to) + ".mp4"); }, function (x) { X.toast(x.message); }).then(function () { z.disabled = false; z.textContent = was; }); }))); }
  function plain(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "family"; }
  function pack(b, tk) { // a copy to keep, without needing Homfetti ever again
    var b1 = btn("ghost", t("all"), function () {
      var list = ordered(b.pieces.filter(function (p) { return p.see !== "no"; }), b.kind), files = [], words = [big(b), b.from, ""];
      if (b.film && b.film.state === "done") files.push(["film.mp4", function () { return whole(src(b.id, "film", tk), b.film.size, "video/mp4"); }]);
      list.forEach(function (p, i) { var n = ("0" + (i + 1)).slice(-2) + "-" + plain(p.by); if (p.photo) files.push([n + ".jpg", function () { return get(src(b.id, p.id + "-photo", tk)); }]); if ((p.video || p.voice) && p.size) files.push([n + (p.video ? ".mp4" : ".m4a"), function () { return whole(src(b.id, p.id + (p.video ? "-clip" : "-voice"), tk), p.size, ""); }]); words.push("## " + (i + 1) + ". " + p.by + (info(p) ? " (" + info(p) + ")" : ""), p.title, p.text, p.sub); ["en", "es"].forEach(function (k) { var s = said(p, k, true); if (s) words.push("[" + k + "] " + [s.title, s.text, s.sub].filter(Boolean).join("\n")); }); words.push(""); });
      if (b.last) words.push(b.last); files.push(["words.txt", function () { return Promise.resolve(new Blob(["\ufeff" + words.filter(function (w) { return w !== undefined; }).join("\n")], { type: "text/plain" })); }]);
      b1.disabled = true; b1.textContent = t("packing", { a: 1, b: files.length });
      window.HomfettiArt.zip(files, function (n) { b1.textContent = t("packing", { a: Math.min(files.length, n + 1), b: files.length }); }).then(function (z) { saveAs(z, "homfetti-" + plain(b.to) + ".zip"); }, function (e) { X.toast(e.message); }).then(function () { b1.disabled = false; b1.textContent = t("all"); });
    }); return h("div", { class: "stack tg-tight" }, h("div", { class: "row" }, b1), h("p", { class: "small muted", text: t("allT") }));
  }
  function reader(code) {
    var id = code.split(".")[0], key = code.split(".")[1], own = !!mineAll()[id], my = turn; wait();
    api({ op: "open", id: id, key: key, mine: own }).then(function (r) {
      if (my !== turn) return; var b = r.it, tk = r.t; if (!store(UI)) store(UI, b.lang); if (b.locked) return soon(b, code);
      function run() { play(b, tk, { opened: function () { if (!own) api({ op: "opened", id: id, key: key }).catch(function () {}); }, onreact: function (k) { if (!own) api({ op: "react", id: id, key: key, kind: k }).catch(function () {}); } }); }
      page(t("forX", b), function () { X.render(top([h("h1", { text: big(b) }), h("p", { class: "lead", text: t("fr", b) }), h("div", { class: "row" }, btn("spark", t("again2"), run)), b.film ? h("section", { class: "stack" }, h("h2", { text: t("watch") }), filmBox(b, tk)) : null, gallery(b, tk), b.last ? h("p", { class: "tg-last", text: b.last }) : null, h("section", { class: "card stack" }, pack(b, tk), h("p", { class: "small muted", text: t("until", { d: dayOf(b.exp) }) })), h("div", { class: "row" }, link("ghost", t("makeOne"), "#/together"))], true)); });
      run();
    }).catch(function (e) { if (my === turn) oops(e, t("cant")); });
  }
  function soon(b, code) {
    var offBy = b.now - Date.now(), my = turn, nums = [0, 1, 2, 3].map(function () { return h("b", { text: "0" }); });
    page(t("name"), function () {
      X.render(h("div", { class: "bk-soonpage lt-" + COLOR[b.theme] }, h("div", { class: "bk-crew", "aria-hidden": "true" }, X.img("flit"), X.img("pip"), X.img("spark")), h("h1", { text: t("waitT", b, b.lang) }), b.late ? h("p", { text: t("late", b, b.lang) }) : h("div", { class: "bk-count", role: "timer" }, nums.map(function (n, i) { return h("span", null, n, h("small", { text: T[b.lang].D[i] })); })), b.late ? null : h("p", { text: t("waitB", { from: b.from, d: when(b.openAt, undefined, b.lang) }, b.lang) }), b.late ? null : h("div", null, btn("sm tg-white", t("ics", null, b.lang), function () { ics(b, X.base() + "#/together/open/" + code); }))));
    });
    clearInterval(timer); if (b.late) { timer = setInterval(function () { if (my === turn) reader(code); }, 60000); return; }
    (function tick() { if (my !== turn) return; var s = Math.max(0, Math.round((b.openAt - Date.now() - offBy) / 1000)); [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach(function (v, i) { nums[i].textContent = v; }); if (!s) { clearInterval(timer); setTimeout(function () { if (my === turn) reader(code); }, 1200); return; } if (!tick.on) { tick.on = true; timer = setInterval(tick, 1000); } })();
  }

  // ---------- The organizer's page ----------
  function manage(code, extra) {
    var id = code.split(".")[0], given = code.split(".")[1], m = mineAll(), my = turn;
    if (given) { keep(id, { owner: given, to: m[id] && m[id].to || "", kind: m[id] && m[id].kind || "", at: Date.now() }); history.replaceState(null, "", "#/together/m/" + id); m = mineAll(); }
    if (!m[id]) return oops(new Error(t("gone")));
    var owner = m[id].owner, b = null, r0 = {}, paid = "", tries = 0, sec = {}, opened = {}, step = null, busyFilm = "", listen = null, order = extra[0] === "paid" && extra[1];
    wait();
    function take(r) { r0 = Object.assign({}, r0, r); b = r.it; b.film = b.film || null; if (m[id].to !== b.to) keep(id, Object.assign(m[id], { to: b.to })); kick(r.work); return r; }
    function call(q) { return api(Object.assign({ op: "manage", id: id, owner: owner }, q)).then(take); }
    function alive() { return my === turn; }
    function say1(e) { X.toast(e.message); }
    function now(q) { return call(q).then(refresh, say1); }
    function yes() { return b.pieces.filter(function (p) { return p.see === "yes"; }); }
    function going() { return b.film && b.film.state === "making"; }
    (order ? (function ask() { return call({ op: "confirm", order: order }).then(function (r) { paid = r.order.status; if (paid === "pending" && tries++ < 20) setTimeout(function () { if (alive()) ask().then(function () { if (alive()) draw(); }, function () {}); }, 3000); }); })() : call()).then(function () { if (!alive()) return; page(t("forX", b), draw); if (order && paid === "paid") history.replaceState(null, "", "#/together/m/" + id); }, function (e) { if (alive()) oops(e); });
    // Looks again by itself while something is being made, without disturbing what's being typed.
    clearInterval(timer); timer = setInterval(function () {
      if (!alive()) return clearInterval(timer); if (!b || document.hidden) return;
      if (going()) api({ op: "filmAt", id: id, owner: owner }).then(function (r) { if (!alive()) return; kick(r.work); step = r.film; if (r.film && r.film.state !== "making") return call().then(refresh); if (sec.film) film(); }, function () {});
      else if (b.pieces.some(function (p) { return p.prep === "wait"; })) call().then(refresh, function () {});
    }, 4000);

    function draw() {
      tidy(); var done = b.state === "sent"; sec = {}; ["share", "invite", "msgs", "style", "film", "plan", "send", "rest"].forEach(function (k) { sec[k] = h("section", { class: "card stack", id: "tg-s-" + k }); });
      X.render(top([h("div", null, h("p", { class: "tg-eyebrow", text: t("K")[b.kind] }), h("h1", { text: t("forX", b) })), paid ? h("div", { class: "card bk-paid", role: "status" }, X.say(paid === "paid" ? "spark" : "pip", t(paid === "paid" ? "paid" : paid === "pending" ? "paidW" : "paidF"))) : null, sec.share, b.can ? [sec.invite, sec.msgs, sec.style] : null, sec.film, b.can ? [sec.plan, done ? null : sec.send] : null, sec.rest]));
      if (b.can) { invite(); style(); } refresh(); rest();
    }
    function refresh() { if (!alive() || !b) return; if (!sec.film) return draw(); shareBox(); if (b.can) { if (!(live && sec.msgs.contains(document.querySelector(".tg-rec")))) msgs(); plan(); send(); } film(); }
    function url(k) { return X.base() + (k === "invite" ? "#/together/add/" : "#/together/open/") + id + "." + b[k]; }
    function body(x) { return Object.assign({ op: "edit", to: b.to, from: b.from, occasion: b.occasion, lang: b.lang, theme: b.theme, tune: b.tune, openAt: b.openAt, zone: b.zone, due: b.due, ask: b.ask, title: b.title, last: b.last }, x); }
    function save(x) { return call(body(x)).then(function () { X.toast(t("saved")); refresh(); }); }

    function shareBox() {
      sec.share.hidden = b.state !== "sent"; if (sec.share.hidden || sec.share.dataset.key === b.key + b.opened + b.reaction) return; sec.share.dataset.key = b.key + b.opened + b.reaction;
      var fam = b.kind === "memories", wait1 = b.openAt > Date.now();
      fillIn(sec.share, X.say("flit", t(fam ? "doneM" : "doneT", b)), h("p", { text: wait1 ? t("linkC", { d: when(b.openAt, b.zone) }) : t(fam ? "linkM" : "linkT", b) }), share(t(fam ? "shareM" : "shareMsg", b, b.lang), url("key"), "tg-link"),
        h("p", null, h("b", { text: b.reaction ? fill(t("R")[b.reaction], b) : b.opened ? t("openedOn", { d: dayOf(b.opened) }) : t("notOpen") })), h("p", { class: "small muted", text: t("until", { d: dayOf(b.exp) }) }),
        h("div", { class: "row" }, btn("sm ghost", t("as", b), asThem), wait1 ? btn("sm ghost", t("ics"), function () { ics(b, url("key")); }) : null, wait1 && b.locked ? btn("sm ghost", t("reopen"), function () { call({ op: "reopen" }).then(draw, say1); }) : null));
    }
    function asThem() { play(Object.assign({}, b, { pieces: yes() }), r0.t, { preview: true }); }

    function invite() {
      var fam = b.kind === "memories", d = { ask: b.ask, day: "", time: "20:00", zone: myZone() }, lo = b.due ? local(b.due, d.zone) : null; if (lo) { d.day = lo[0]; d.time = lo[1]; }
      fillIn(sec.invite, h("h2", { text: "1. " + t("s1") }), h("p", { text: t(fam ? "s1m" : "s1t", b) }), share(t(fam ? "inviteMsgM" : "inviteMsg", b, b.lang) + (b.due ? " " + t("dueMsg", { d: when(b.due, d.zone, b.lang) }, b.lang) : ""), url("invite"), "tg-invite"),
        input(d, "ask", t("ask"), { maxlength: 400, placeholder: t("askP"), onchange: function () { save({ ask: d.ask }).catch(say1); } }),
        h("details", { class: "bk-x", open: !!b.due }, h("summary", null, h("b", { text: t("due") })), h("div", { class: "stack" }, h("p", { class: "small muted", text: t("dueT") }), h("div", { class: "bk-two" }, input(d, "day", t("day"), { type: "date", id: "tg-due" }), input(d, "time", t("time"), { type: "time", id: "tg-duet" })),
          h("div", { class: "row" }, btn("sm teal", t("save"), function () { if (d.day && d.time) save({ due: epoch(d.day, d.time, d.zone) }).then(invite, say1); }), b.due ? btn("sm ghost", t("clear"), function () { save({ due: null }).then(invite, say1); }) : null))));
    }

    function msgs() {
      var act = document.activeElement; if (act && sec.msgs.contains(act) && /INPUT|SELECT|TEXTAREA/.test(act.tagName) && !msgs.force) return; msgs.force = false;
      var playing = [].some.call(sec.msgs.querySelectorAll("video,audio"), function (v) { return !v.paused; }); if (playing) return;
      var key = JSON.stringify([b.pieces, opened, ui()]); if (msgs.key === key && msgs.at === sec.msgs) return; msgs.key = key; msgs.at = sec.msgs;
      var form = h("div"), ai = r0.ai && b.pieces.some(function (p) { return p.ai && !p.tr && (p.text || p.sub || p.title); }), list = ordered(b.pieces, b.kind);
      fillIn(sec.msgs, h("h2", { text: "2. " + t("s2") + (b.pieces.length ? " (" + b.pieces.length + ")" : "") }), b.pieces.length ? h("p", { class: "small muted", text: t("approveT") }) : X.say("spark", t("empty")), h("ul", { class: "tg-list" }, list.map(item)), form,
        h("div", { class: "row" }, btn("teal", t("addMine"), function (e) { e.currentTarget.hidden = true; form.replaceChildren(pieceForm({ owner: owner }, b, function (_, work) { void work; tidy(); msgs.key = ""; now(); })); }), btn("sm ghost", t("refresh"), function () { now(); }), ai ? btn("sm ghost", t("tr"), function (e) { var z = e.currentTarget; z.disabled = true; call({ op: "translate" }).then(function () { X.toast(t("trDone")); refresh(); }, function (x) { z.disabled = false; say1(x); }); }) : null), ai ? h("p", { class: "small muted", text: t("trT") }) : null);
    }
    function item(p) {
      var i = b.pieces.indexOf(p), st = p.prep === "bad" ? "bad" : p.see, media = null, set = function (x) { return now(Object.assign({ op: "touch", piece: p.id }, x)); };
      if (p.photo) media = h("img", { class: "bk-th", alt: "", loading: "lazy", src: src(id, p.id + "-photo", r0.t) });
      if (p.prep === "done" && p.video) media = h("video", { class: "tg-mini", controls: true, playsinline: true, preload: "none", poster: src(id, p.id + "-thumb", r0.t), src: src(id, p.id + "-clip", r0.t) });
      function move(n) { var o = b.pieces.map(function (q) { return q.id; }); o.splice(i, 1); o.splice(i + n, 0, p.id); now({ op: "order", pages: o, pieces: o }); }
      return h("li", { class: "see-" + st }, media, h("div", { class: "tg-body" }, h("div", { class: "row" }, h("b", { text: p.by }), h("span", { class: "bk-tag t-" + p.see, text: t(p.see === "new" ? "isNew" : p.see) })), info(p) || p.title ? h("p", { class: "small muted", text: [p.title, info(p)].filter(Boolean).join(" · ") }) : null, p.text ? h("p", { class: "tg-text", text: p.text }) : null, p.sub ? h("p", { class: "tg-text tg-cap", text: p.sub }) : null, p.prep === "wait" ? h("p", { class: "small", role: "status", text: t("prep") }) : p.prep === "bad" ? h("p", { class: "err", text: t("badF", p) }) : null, p.prep === "done" && p.voice ? h("audio", { controls: true, preload: "none", src: src(id, p.id + "-voice", r0.t) }) : null,
        h("div", { class: "row" }, p.see !== "yes" && p.prep !== "bad" ? btn("xs teal", t("approve"), function () { set({ see: "yes" }); }, { "aria-label": t("approve") + ": " + p.by }) : null, p.see !== "no" ? btn("xs ghost", t("leave"), function () { set({ see: "no" }); }, { "aria-label": t("leave") + ": " + p.by }) : null,
          b.kind !== "memories" && i ? btn("xs ghost", t("up"), function () { move(-1); }) : null, b.kind !== "memories" && i < b.pieces.length - 1 ? btn("xs ghost", t("down"), function () { move(1); }) : null, btn("xs ghost", t(opened[p.id] ? "less" : "more"), function () { opened[p.id] = !opened[p.id]; msgs.force = true; msgs(); }, { "aria-expanded": String(!!opened[p.id]) }), sure(btn("xs danger", t("drop")), t("sure"), function () { now({ op: "drop", piece: p.id }); })),
        opened[p.id] ? details(p, set) : null));
    }
    function details(p, set) {
      var d = { title: p.title, when: p.when, spot: p.spot }, kids = [];
      if (p.secs > 1.5) {
        var c = (p.cut || [0, p.secs]).slice(), out = h("output", { class: "small" }), mv = function () { return sec.msgs.querySelector('[src*="' + p.id + '-"]:is(video,audio)'); };
        var rng = function (n, label) { var r = h("input", { type: "range", min: 0, max: p.secs, step: .1, oninput: function () { c[n] = Number(r.value); if (c[1] - c[0] < 1) { c[n] = n ? c[0] + 1 : c[1] - 1; r.value = c[n]; } tell(); var v = mv(); if (v) { if (v.preload === "none") v.preload = "metadata"; try { v.currentTime = c[n]; } catch (e) {} } } }); r.value = c[n]; return h("label", null, label, r); };
        var tell = function () { out.textContent = t("trimT", { a: clock(c[0]), b: clock(c[1]) }); }; tell();
        kids.push(h("b", { text: t("trim") }), h("div", { class: "bk-two" }, rng(0, t("sFrom")), rng(1, t("sTo"))), h("div", { class: "row" }, out, btn("xs teal", t("save"), function () { msgs.force = true; set({ cut: c[0] < .1 && c[1] > p.secs - .1 ? null : c }).then(function () { X.toast(t("saved")); }); })));
      }
      kids.push(h("div", { class: "bk-two" }, input(d, "title", t("title"), { id: "tg-t-" + p.id, maxlength: 70 }), input(d, "when", t("when"), { id: "tg-w-" + p.id, maxlength: 7, placeholder: t("whenP") })));
      if (b.kind === "chronicle") { d.spot = d.spot || ""; kids.push(select(d, "spot", t("spot"), t("SP"))); }
      kids.push(h("div", { class: "row" }, btn("xs teal", t("save"), function () { msgs.force = true; opened[p.id] = false; set({ title: d.title, when: d.when, spot: d.spot }).then(function () { X.toast(t("saved")); }); })));
      return h("div", { class: "stack tg-more" }, kids);
    }

    function style() {
      var d = { theme: b.theme, title: b.title, last: b.last, rights: false }, err = h("p", { class: "err", role: "alert" }), songs = h("div", { class: "stack" }), ear = h("audio");
      function tunes() {
        ear.pause(); songs.replaceChildren(h("b", { text: t("music") }), h("div", { class: "typepick", role: "group", "aria-label": t("music") }, ["party", "road", "lull", "", "own"].map(function (k) { return h("button", { type: "button", class: "chip", "aria-pressed": String((d.pick === undefined ? b.tune : d.pick) === k), onclick: function () { d.pick = k; if (k === "own" && !b.song) return tunes(); save({ tune: k }).then(function () { d.pick = undefined; tunes(); }, function (e) { err.textContent = e.message; }); } }, t("M")[k] + (k === "own" && b.song ? ": " + b.song.name : "")); })));
        var cur = d.pick === undefined ? b.tune : d.pick, lb;
        if (cur === "own") songs.append(check(d, "rights", t("rights")), h("p", { class: "small muted", text: t("songT") }), h("div", { class: "row" }, h("label", { class: "btn sm ghost lt-file" }, t("song"), h("input", { type: "file", accept: "audio/*", id: "tg-song", onchange: function (e) { var f = e.target.files[0]; e.target.value = ""; if (f) song(f); } })))); else songs.append(h("p", { class: "small muted", text: t("ours") }));
        if (cur && (cur !== "own" || b.song)) songs.append(h("div", { class: "row" }, lb = btn("sm ghost", t("listen"), function () { if (!ear.paused) { ear.pause(); lb.textContent = t("listen"); return; } lb.textContent = t("stop"); (cur === "own" ? Promise.resolve(src(id, "song", r0.t)) : window.HomfettiArt.tune(cur).then(function (z) { return URL.createObjectURL(z); })).then(function (u) { ear.src = u; ear.onended = function () { lb.textContent = t("listen"); }; return ear.play(); }).catch(function () { lb.textContent = t("listen"); }); })));
      }
      function song(f) {
        err.textContent = ""; if (!d.rights) { err.textContent = t("rights"); return; }
        var q = { op: "song", id: id, owner: owner, rights: true, size: f.size, name: f.name.replace(/\.\w+$/, "") };
        X.toast(t("busy")); api(q).then(function (r) { return each(Array.from({ length: r.n }), 2, function (_, i) { return put(id, "songu" + i, owner, f.slice(i * r.chunk, (i + 1) * r.chunk), 3); }); }).then(function () { return api(Object.assign({ done: true }, q)); }).then(function (r) { take(r); d.pick = undefined; X.toast(t("saved")); tunes(); refresh(); }).catch(function (e) { err.textContent = e.message; });
      }
      tunes();
      fillIn(sec.style, h("h2", { text: "3. " + t("s3") }), looks(d, function () { return Object.assign({}, b); }, function () { save({ theme: d.theme }).catch(say1); }),
        input(d, "title", t("bigT"), { id: "tg-bigt", maxlength: 60, placeholder: big(Object.assign({}, b, { title: "" })), onchange: function () { save({ title: d.title }).then(style, say1); } }), input(d, "last", t("last"), { id: "tg-last", maxlength: 400, rows: 2, placeholder: t("lastP", null, b.lang), onchange: function () { save({ last: d.last }).catch(say1); } }, "textarea"), songs, err, opening());
    }
    function opening() {
      var z = b.zone || myZone(), lo = b.openAt ? local(b.openAt, z) : ["", "09:00"], d = { day: lo[0], time: lo[1], zone: z }, err = h("p", { class: "err", role: "alert" }), zones = []; try { zones = Intl.supportedValuesOf("timeZone"); } catch (e) {} if (zones.indexOf(z) < 0) zones.unshift(z);
      var opts = {}; zones.forEach(function (q) { opts[q] = q.replace(/_/g, " "); });
      return h("details", { class: "bk-x", open: !!b.openAt || b.kind === "capsule" }, h("summary", null, h("b", { text: t("when2") })), h("div", { class: "stack" }, h("p", { class: "small muted", text: t("whenT") }), h("div", { class: "bk-two" }, input(d, "day", t("day"), { type: "date", id: "tg-oday" }), input(d, "time", t("time"), { type: "time", id: "tg-otime" })), select(d, "zone", t("zone"), opts), b.openAt ? h("p", null, h("b", { text: t("opensOn", { d: when(b.openAt, z) }) })) : null, h("p", { class: "small muted", text: t("whenD") + " " + t("keepT") }), err,
        h("div", { class: "row" }, btn("sm teal", t("save"), function () { err.textContent = ""; if (!d.day || !d.time) return; save({ openAt: epoch(d.day, d.time, d.zone), zone: d.zone }).then(style, function (e) { err.textContent = e.message; }); }), b.openAt ? btn("sm ghost", t("ics"), function () { ics(b, url("key")); }) : null, b.openAt && b.kind !== "capsule" ? btn("sm ghost", t("now"), function () { save({ openAt: null }).then(style, say1); }) : null)));
    }

    function film() {
      var f = b.film, v = sec.film.querySelector("video"), main = b.kind === "film"; if (v && !v.paused) return; if (!b.can && !(f && f.state === "done")) { sec.film.hidden = true; return; }
      var key = JSON.stringify([f, step, busyFilm, b.stale, b.covered, yes().length, b.can, r0.t, ui()]); if (film.key === key && film.at === sec.film) return; film.key = key; film.at = sec.film;
      var kids = [h("h2", { text: (b.can ? "4. " : "") + t("s4") })]; if (b.can) kids.push(h("p", { text: t(main ? "s4t" : "s4o") }));
      if (f && f.state === "done") { kids.push(filmBox(b, r0.t)); if (b.stale && b.can) kids.push(h("p", { class: "bk-soon", role: "status", text: t("stale") })); }
      if (f && f.state === "bad") kids.push(h("p", { class: "err", role: "status", text: t("failF") }));
      if (busyFilm || going()) { var n = step && step.step || 0, of = f && f.of || 1, pc = busyFilm ? 4 : Math.round(8 + 90 * n / of); kids.push(h("div", { class: "tg-bar", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pc, "aria-label": t("s4") }, h("i", { style: "width:" + pc + "%" })), h("p", { role: "status" }, h("b", { text: busyFilm || (n ? t("making", { a: Math.min(n + 1, of), b: of }) : t("making0")) }), busyFilm ? null : " " + t("leaveOk"))); }
      else if (b.can) kids.push(!yes().length ? h("p", { class: "muted", text: t("needOk") }) : !b.covered ? h("p", { class: "bk-soon", text: t("needP") }) : h("div", { class: "row" }, btn(f && f.state === "done" && !b.stale ? "ghost" : "spark", t(f && f.state === "done" ? "mkA" : "mk"), make)));
      sec.film.replaceChildren.apply(sec.film, kids);
    }
    function make() {
      var list = yes(), L = b.lang; step = null; busyFilm = t("drawing", { a: 0, b: list.length }); film();
      window.HomfettiArt.film(b, b.kind === "memories" ? ordered(list, b.kind) : list, { top: b.from.charAt(0).toUpperCase() + b.from.slice(1), title: big(b), last: b.last || t("lastP", null, L) }, function (p) { return get(src(id, p.id + "-photo", r0.t)).then(function (z) { return window.HomfettiArt.load(URL.createObjectURL(z)); }); }, function (n) { busyFilm = t("drawing", { a: n, b: list.length }); film(); }).then(function (r) {
        busyFilm = t("sending"); film();
        return api({ op: "arts", id: id, owner: owner, arts: Object.keys(r.files) }).then(function (q) { return each(q.need, 4, function (k) { return put(id, "art-" + k, owner, r.files[k], 3); }); }).then(function () { return call({ op: "film", art: r.art, pieces: r.pieces }); });
      }).then(function () { busyFilm = ""; refresh(); }, function (e) { busyFilm = ""; film(); say1(e); });
    }

    function plan() {
      var paidFor = b.plan !== "free", n = yes().length; sec.plan.hidden = b.covered && !paidFor; if (sec.plan.hidden) return;
      var key = JSON.stringify([b.covered, b.plan, b.choices, n, r0.orders, ui()]); if (plan.key === key && plan.at === sec.plan) return; plan.key = key; plan.at = sec.plan;
      var kids = [h("h2", { text: t(b.covered ? "plans" : "sP") })]; if (paidFor) kids.push(h("p", null, h("b", { text: t("have", { p: t("P")[b.plan] }) })));
      if (b.covered) return sec.plan.replaceChildren.apply(sec.plan, kids);
      var slot = h("div", { class: "stack" }), err = h("p", { class: "err", role: "alert" }), can = b.choices; kids.push(h("p", { text: can.length ? t("need", { n: n, v: yes().filter(function (p) { return p.video; }).length }) : t("none2") }), slot, err); if (!paidFor) kids.push(h("p", { class: "small muted", text: t("freeN") })); sec.plan.replaceChildren.apply(sec.plan, kids); if (!can.length) return;
      api({ op: "plans" }).then(function (c) {
        var pick = can[0], ok = (r0.orders || []).filter(function (o) { return o.status === "paid"; }), cur = (ok[0] || {}).currency || c.currency, had = ok.reduce(function (s, o) { return s + o.amount; }, 0);
        (function show() {
          var go; slot.replaceChildren(h("div", { class: "bk-pick", role: "group", "aria-label": t("sP") }, can.map(function (k) { return h("button", { type: "button", "aria-pressed": String(pick === k), onclick: function () { pick = k; show(); } }, h("b", { text: t("P")[k] }), h("span", { text: planText(c.plans[k]) }), h("strong", { text: money(c.prices[cur][k] - had, cur) })); })), had ? h("p", { class: "small", text: t("upg") }) : "",
            c.mode === "off" ? h("p", { class: "bk-soon", text: t("off") }) : h("div", { class: "row" }, go = btn("spark", t("pay") + " · " + money(c.prices[cur][pick] - had, cur), function () { err.textContent = ""; go.disabled = true; api({ op: "checkout", id: id, owner: owner, plan: pick, currency: cur }).then(function (r) { location.href = r.url; go.disabled = false; }, function (e) { go.disabled = false; err.textContent = e.message; }); })), h("p", { class: "small muted", text: c.mode === "demo" ? t("test") : t("payN") }));
        })();
      }, function (e) { err.textContent = e.message; });
    }

    function send() {
      if (b.state === "sent" || !sec.send.isConnected) return; var n = yes().length, key = JSON.stringify([n, b.covered, b.film && b.film.state, b.stale, b.openAt, b.pieces.some(function (p) { return p.prep === "wait"; }), ui(), b.to]); if (send.key === key && send.at === sec.send) return; send.key = key; send.at = sec.send;
      var act1 = h("div", { class: "stack" }), kids = [h("h2", { text: "5. " + t("s5") })];
      if (!n) kids.push(h("p", { class: "muted", text: t("needOk") }));
      else { kids.push(h("div", { class: "row" }, btn("flit", t("as", b), asThem))); if (b.kind === "film" && !(b.film && b.film.state === "done")) kids.push(h("p", { class: "small", text: t("noFilm", b) })); if (b.stale) kids.push(h("p", { class: "small", text: t("stale") })); if (!b.covered) kids.push(h("p", { class: "bk-soon", text: t("needP").replace(/ [^.]+\.$/, "") })); else kids.push(act1); }
      (function first() { act1.replaceChildren(h("div", { class: "row" }, btn("spark", t("sendB"), function () { var go; act1.replaceChildren(h("p", { role: "status" }, h("b", { text: t(b.kind === "memories" ? "sendQ3" : b.openAt ? "sendQ2" : "sendQ") })), h("div", { class: "row" }, go = btn("spark", t("ok"), function () { go.disabled = true; call({ op: "send" }).then(function () { paid = ""; draw(); window.scrollTo(0, 0); }, function (e) { say1(e); first(); }); }), btn("ghost", t("not"), first))); go.focus(); }))); })();
      sec.send.replaceChildren.apply(sec.send, kids);
    }
    function rest() {
      function del() { api({ op: "delete", id: id, owner: owner }).then(function () { keep(id); X.toast(t("deleted")); X.go("#/together"); }, say1); }
      function fresh(which) { return function () { call({ op: "relink", which: which }).then(function () { X.toast(t("newOk")); draw(); }, say1); }; }
      fillIn(sec.rest, pack({ get id() { return b.id; }, get pieces() { return b.pieces; }, get film() { return b.film; }, to: b.to, from: b.from, kind: b.kind, lang: b.lang, title: b.title, occasion: b.occasion, last: b.last }, r0.t),
        h("details", { class: "bk-x" }, h("summary", null, h("b", { text: t("priv") })), h("div", { class: "stack" }, h("p", { class: "small muted", text: t("priv1t") }), h("div", { class: "row" }, btn("sm ghost", t("priv1"), function () { X.copy(X.base() + "#/together/m/" + id + "." + owner, "OK!"); })),
          h("p", { class: "small muted", text: t("newT") }), h("div", { class: "row" }, sure(btn("sm ghost", t("newI")), t("newQ"), fresh("invite")), sure(btn("sm ghost", t("newK")), t("newQ"), fresh("key"))), h("div", { class: "row" }, sure(btn("sm danger", t("del")), t("delQ"), del)))),
        (r0.orders || []).length ? h("div", { class: "stack tg-tight" }, r0.orders.map(function (o) { return h("p", { class: "small" }, h("b", { text: t("P")[o.plan] + " · " + money(o.amount, o.currency) }), " · " + dayOf(o.at) + " · " + o.id + (o.status === "paid" ? "" : " · " + o.status)); })) : "");
    }
  }

})();
