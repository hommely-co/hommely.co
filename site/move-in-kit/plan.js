/* Hommely Move-In Kit: the planning engine. Pure functions, no network. Runs in the browser (window.MovePlan) and in Node tests.
   Everything here is general moving practice. It never states laws, supplier stock or delivery dates: where rules differ by
   place, the task says to check official sources. */
(function (root, factory) { if (typeof module === "object" && module.exports) module.exports = factory(); else root.MovePlan = factory(); })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var LANGS = ["en", "es", "fr"];
  // ---- Words. French falls back to English until it's translated. ----
  var W = {
    en: {
      ph_before: "Before the move", ph_packing: "Packing", ph_address: "Address changes & utilities", ph_moveday: "Move day", ph_firstnight: "First night",
      ph_firstweek: "First week", ph_essentials: "Missing essentials", ph_local: "Local checks", ph_custom: "My tasks",
      b_confirm: "Confirm your move date and the time you get the keys", b_movers: "Get 2–3 quotes from movers, or book a truck and helpers",
      b_elevator: "Book the elevator or loading dock with building management", b_sort: "Go through what you own: keep, sell, donate or toss",
      b_measure: "Get measurements of the new place: doorways, stairs and main walls", b_lease: "Read your lease: dates, deposit, inspection, what's included",
      b_ins_rent: "Ask whether tenant insurance is required, and set it up if you want it", b_ins_own: "Set up home insurance to start on your possession date",
      b_kids: "Plan the school or daycare change, and childcare for move day", b_pets: "Update your pet's tag and microchip contact; find a vet nearby",
      b_intl: "Check visa, customs and shipping rules with official sources",
      p_supplies: "Get boxes, tape, markers and padding", p_rare: "Pack things you rarely use first", p_label: "Label every box with its room from this plan",
      p_furn: "Take apart furniture; bag and label the screws", p_docs: "Keep IDs, documents, medication and valuables with you, not in the truck",
      p_night: "Pack a first-night box (see the First night list)", p_kids: "Pack a comfort box for the kids: pyjamas, a favourite toy, snacks",
      p_pets: "Pack a bag for your pet: food, bowls, leash or litter, medication", p_fridge: "Empty and defrost the fridge if it's moving with you",
      a_mail: "Set up mail forwarding with your postal service", a_bank: "Update your address with your bank, cards, employer and subscriptions",
      a_gov: "Update your address with government services, following the official instructions where you live", a_power: "Electricity and gas: transfer or start service at the new place",
      a_net: "Book internet installation early (there can be a wait)", a_water: "Water and waste: check whether they're in your name or included", a_stop: "Stop or transfer services at the old place",
      m_photos: "Photograph the new place before unloading, including any damage", m_meters: "Take photos of the meter readings", m_inspect: "Do the move-in inspection with your landlord and keep a signed copy",
      m_keys: "Check every key, fob, mailbox key and garage remote", m_rooms: "Send boxes to the right rooms using your labels", m_old: "Clean and do a final walkthrough of the old place",
      n_bed: "Make the beds first", n_bath: "Toilet paper, towels and soap in the bathroom", n_food: "Simple food, water and phone chargers within reach",
      n_shut: "Find the main water shut-off and the electrical panel", n_alarm: "Test the smoke and carbon monoxide alarms",
      w_clean: "Clean each room before you unpack it", w_kitchen: "Unpack the kitchen basics", w_bath: "Unpack the bathrooms",
      w_locks: "Consider rekeying the locks", w_kids: "Childproof: outlets, window locks, anchor tall furniture", w_pets: "Check the yard, balcony and windows are safe for your pet",
      w_bins: "Find out your garbage and recycling days", w_health: "Find the nearest pharmacy, clinic and emergency services", w_boxes: "Break down boxes; recycle or pass them on",
      e_rooms: "Review your rooms: what's still missing?", e_budget: "Compare what you've spent with your budget", e_returns: "Check return deadlines for anything that doesn't fit",
      e_warranty: "Register warranties and keep the receipts with each purchase", e_appl: "Plan the big appliances: measure the spaces and the path in",
      l_official: "Check official sources for local registration rules. Hommely doesn't guess these.", l_plugs: "Check plug types and voltage for your electronics",
      r_kitchen: "Kitchen", r_living: "Living room", r_bedroom: "Bedroom", r_primary: "Main bedroom", r_kids: "Kids' room", r_bathroom: "Bathroom", r_entry: "Entry",
      r_laundry: "Laundry", r_pets: "Pet corner", r_home: "Whole home: tools & safety",
      i_dishes: "Plates and bowls", i_cutlery: "Cutlery", i_pots: "Pots and pans", i_knives: "Knives and cutting board", i_glasses: "Glasses and mugs", i_ktowels: "Kitchen towels",
      i_trash: "Trash and recycling bins", i_storage: "Food storage containers", i_kettle: "Kettle or coffee maker", i_clean: "Cleaning supplies", i_fridge: "Fridge", i_stove: "Stove / range",
      i_sofa: "Sofa", i_ctable: "Coffee table", i_light: "Lamps and lighting", i_curtains: "Curtains or blinds", i_rug: "Rug", i_tv: "TV or media unit", i_shelves: "Shelves",
      i_bed: "Bed frame", i_mattress: "Mattress", i_bedding: "Sheets and duvet", i_pillows: "Pillows", i_night: "Nightstand", i_blackout: "Blackout curtains", i_dresser: "Dresser or closet storage",
      i_hangers: "Hangers", i_kbed: "Kids' bed", i_nightlight: "Night light", i_toys: "Toy storage",
      i_towels: "Towels", i_shower: "Shower curtain and liner", i_bathmat: "Bath mat", i_plunger: "Toilet brush and plunger", i_bstore: "Bathroom storage", i_firstaid: "First-aid kit",
      i_shoes: "Shoe rack", i_hooks: "Hooks for coats and bags", i_doormat: "Doormat", i_keys: "Key tray or hook",
      i_basket: "Laundry basket", i_detergent: "Detergent", i_rack: "Drying rack", i_iron: "Iron or steamer", i_washer: "Washer", i_dryer: "Dryer",
      i_pbed: "Pet bed", i_bowls: "Food and water bowls", i_pstore: "Leash, litter or supplies storage",
      i_tools: "Basic toolkit", i_torch: "Flashlight", i_cords: "Extension cords and power bars", i_ext: "Fire extinguisher", i_bulbs: "Spare light bulbs",
      s_have: "Have it", s_check: "Check", s_need: "Need", s_bought: "Bought", s_delivered: "Delivered", s_skip: "Skip",
      a_hello: "I can help with your next steps, deliveries, returns, budget, rooms, and the first night. Ask me something like “what's next?”",
      a_next: "Your next tasks:", a_nothing: "Nothing open right now. Nice work.", a_late: "Overdue:",
      a_deliv: "Deliveries still to arrive:", a_nodeliv: "No deliveries waiting. Add orders under Purchases to track them.", a_deliv_late: "past the date you entered",
      a_ret: "Return deadlines in the next 14 days:", a_noret: "No return deadlines in the next 14 days (only the dates you entered are known).",
      a_budget: "Budget", a_spent: "spent", a_left: "left", a_over: "over budget", a_nobudget: "You haven't set a budget yet. Add one in Setup.",
      a_rooms: "Rooms not ready yet:", a_allready: "Every room is marked ready.", a_missing: "still needed",
      a_night: "First-night checklist:", a_legal: "I can't tell you what the law or a contract requires where you are. Please check official government sources, your lease or purchase agreement, or a qualified professional.",
      a_supplier: "I don't have live information about stores, stock, prices or delivery dates. Check with the seller; I only know the dates you've entered.",
      a_unknown: "I'm not sure about that. I can help with: what's next, deliveries, returns, budget, rooms, the first night.",
      x_days: "days", x_today: "today", x_in: "in", x_ago: "ago",
    },
    es: {
      ph_before: "Antes de la mudanza", ph_packing: "Empaque", ph_address: "Cambio de dirección y servicios", ph_moveday: "Día de la mudanza", ph_firstnight: "Primera noche",
      ph_firstweek: "Primera semana", ph_essentials: "Lo que falta", ph_local: "Revisiones locales", ph_custom: "Mis tareas",
      b_confirm: "Confirma la fecha de la mudanza y la hora de entrega de llaves", b_movers: "Pide 2–3 cotizaciones de mudanza, o reserva un camión y ayuda",
      b_elevator: "Reserva el ascensor o el muelle de carga con la administración", b_sort: "Revisa tus cosas: guardar, vender, donar o desechar",
      b_measure: "Consigue medidas del nuevo lugar: puertas, escaleras y paredes principales", b_lease: "Lee tu contrato: fechas, depósito, inspección y qué incluye",
      b_ins_rent: "Pregunta si se exige seguro de inquilino y contrátalo si lo quieres", b_ins_own: "Contrata el seguro de hogar desde el día de la entrega",
      b_kids: "Planea el cambio de colegio o guardería, y quién cuida a los niños ese día", b_pets: "Actualiza la placa y el microchip de tu mascota; busca un veterinario cerca",
      b_intl: "Revisa reglas de visa, aduana y envío en fuentes oficiales",
      p_supplies: "Consigue cajas, cinta, marcadores y protección", p_rare: "Empaca primero lo que casi no usas", p_label: "Etiqueta cada caja con su habitación de este plan",
      p_furn: "Desarma los muebles; guarda y etiqueta los tornillos", p_docs: "Lleva contigo documentos, medicinas y objetos de valor, no en el camión",
      p_night: "Prepara una caja para la primera noche (mira la lista)", p_kids: "Prepara una caja para los niños: pijamas, un juguete favorito, snacks",
      p_pets: "Prepara una bolsa para tu mascota: comida, platos, correa o arena, medicinas", p_fridge: "Vacía y descongela la nevera si viaja contigo",
      a_mail: "Configura el reenvío de correo con tu servicio postal", a_bank: "Actualiza tu dirección en el banco, tarjetas, trabajo y suscripciones",
      a_gov: "Actualiza tu dirección con los servicios del gobierno, según las instrucciones oficiales de tu lugar", a_power: "Luz y gas: traslada o activa el servicio en la nueva casa",
      a_net: "Reserva pronto la instalación de internet (puede haber espera)", a_water: "Agua y basura: revisa si están a tu nombre o incluidos", a_stop: "Cancela o traslada los servicios de la casa anterior",
      m_photos: "Fotografía la casa antes de descargar, incluidos los daños", m_meters: "Fotografía las lecturas de los medidores", m_inspect: "Haz la inspección de entrada con el arrendador y guarda una copia firmada",
      m_keys: "Revisa todas las llaves, controles, buzón y garaje", m_rooms: "Lleva cada caja a su habitación según la etiqueta", m_old: "Limpia y revisa por última vez la casa anterior",
      n_bed: "Arma las camas primero", n_bath: "Papel higiénico, toallas y jabón en el baño", n_food: "Comida sencilla, agua y cargadores a mano",
      n_shut: "Ubica la llave de paso del agua y el tablero eléctrico", n_alarm: "Prueba los detectores de humo y monóxido de carbono",
      w_clean: "Limpia cada habitación antes de desempacar", w_kitchen: "Desempaca lo básico de la cocina", w_bath: "Desempaca los baños",
      w_locks: "Considera cambiar las cerraduras", w_kids: "Seguridad infantil: enchufes, ventanas, fija los muebles altos", w_pets: "Revisa que patio, balcón y ventanas sean seguros para tu mascota",
      w_bins: "Averigua los días de basura y reciclaje", w_health: "Ubica la farmacia, la clínica y urgencias más cercanas", w_boxes: "Desarma las cajas; recíclalas o regálalas",
      e_rooms: "Revisa tus habitaciones: ¿qué falta?", e_budget: "Compara lo gastado con tu presupuesto", e_returns: "Revisa los plazos de devolución de lo que no sirva",
      e_warranty: "Registra garantías y guarda los recibos con cada compra", e_appl: "Planea los electrodomésticos grandes: mide espacios y el paso",
      l_official: "Revisa en fuentes oficiales las reglas locales de registro. Hommely no las adivina.", l_plugs: "Revisa el tipo de enchufe y el voltaje de tus aparatos",
      r_kitchen: "Cocina", r_living: "Sala", r_bedroom: "Habitación", r_primary: "Habitación principal", r_kids: "Habitación de los niños", r_bathroom: "Baño", r_entry: "Entrada",
      r_laundry: "Lavandería", r_pets: "Rincón de la mascota", r_home: "Toda la casa: herramientas y seguridad",
      i_dishes: "Platos y tazones", i_cutlery: "Cubiertos", i_pots: "Ollas y sartenes", i_knives: "Cuchillos y tabla", i_glasses: "Vasos y tazas", i_ktowels: "Paños de cocina",
      i_trash: "Basureros y reciclaje", i_storage: "Recipientes para comida", i_kettle: "Hervidor o cafetera", i_clean: "Artículos de limpieza", i_fridge: "Nevera", i_stove: "Estufa",
      i_sofa: "Sofá", i_ctable: "Mesa de centro", i_light: "Lámparas e iluminación", i_curtains: "Cortinas o persianas", i_rug: "Alfombra", i_tv: "TV o mueble", i_shelves: "Repisas",
      i_bed: "Base de cama", i_mattress: "Colchón", i_bedding: "Sábanas y edredón", i_pillows: "Almohadas", i_night: "Mesa de noche", i_blackout: "Cortinas opacas", i_dresser: "Cómoda o clóset",
      i_hangers: "Ganchos de ropa", i_kbed: "Cama infantil", i_nightlight: "Luz de noche", i_toys: "Organizador de juguetes",
      i_towels: "Toallas", i_shower: "Cortina de baño", i_bathmat: "Tapete de baño", i_plunger: "Cepillo y destapador", i_bstore: "Organizador de baño", i_firstaid: "Botiquín",
      i_shoes: "Zapatero", i_hooks: "Ganchos para abrigos y bolsos", i_doormat: "Tapete de entrada", i_keys: "Bandeja o gancho para llaves",
      i_basket: "Cesto de ropa", i_detergent: "Detergente", i_rack: "Tendedero", i_iron: "Plancha o vaporizador", i_washer: "Lavadora", i_dryer: "Secadora",
      i_pbed: "Cama de mascota", i_bowls: "Platos de comida y agua", i_pstore: "Organizador de correa, arena o accesorios",
      i_tools: "Caja de herramientas básica", i_torch: "Linterna", i_cords: "Extensiones y multitomas", i_ext: "Extintor", i_bulbs: "Bombillas de repuesto",
      s_have: "Lo tengo", s_check: "Revisar", s_need: "Falta", s_bought: "Comprado", s_delivered: "Entregado", s_skip: "Omitir",
      a_hello: "Te ayudo con tus próximos pasos, entregas, devoluciones, presupuesto, habitaciones y la primera noche. Pregúntame algo como “¿qué sigue?”",
      a_next: "Tus próximas tareas:", a_nothing: "No hay nada pendiente ahora. ¡Bien hecho!", a_late: "Atrasadas:",
      a_deliv: "Entregas pendientes:", a_nodeliv: "No hay entregas pendientes. Agrega pedidos en Compras para seguirlos.", a_deliv_late: "pasó la fecha que anotaste",
      a_ret: "Plazos de devolución en los próximos 14 días:", a_noret: "No hay plazos de devolución en los próximos 14 días (solo conozco las fechas que anotaste).",
      a_budget: "Presupuesto", a_spent: "gastado", a_left: "disponible", a_over: "sobre el presupuesto", a_nobudget: "Aún no tienes presupuesto. Agrégalo en Configuración.",
      a_rooms: "Habitaciones sin terminar:", a_allready: "Todas las habitaciones están listas.", a_missing: "pendientes",
      a_night: "Lista para la primera noche:", a_legal: "No puedo decirte qué exige la ley o un contrato en tu lugar. Consulta fuentes oficiales del gobierno, tu contrato o un profesional.",
      a_supplier: "No tengo información en vivo de tiendas, inventario, precios ni fechas de entrega. Consulta al vendedor; solo conozco las fechas que anotaste.",
      a_unknown: "No estoy seguro. Te ayudo con: qué sigue, entregas, devoluciones, presupuesto, habitaciones, primera noche.",
      x_days: "días", x_today: "hoy", x_in: "en", x_ago: "hace",
    },
    fr: {},
  };
  function t(lang, k) { var l = W[lang] || W.en; return l[k] != null ? l[k] : W.en[k] != null ? W.en[k] : k; }

  // ---- Dates (YYYY-MM-DD, UTC) ----
  function addDays(d, n) { var x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5); }
  function isDate(d) { return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + "T00:00:00Z")); }
  function today() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())).toISOString().slice(0, 10); }

  // ---- Setup ----
  var HOME_TYPES = ["apartment", "condo", "townhouse", "house"], FURN = ["none", "some", "most"];
  var CURRENCIES = ["CAD", "USD", "EUR", "GBP", "AUD", "MXN", "COP"];
  function cleanSetup(s) {
    s = s || {}; var n = function (v, lo, hi, d) { v = Math.round(Number(v)); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
    var out = {
      country: String(s.country || "").trim().slice(0, 60), city: String(s.city || "").trim().slice(0, 60),
      date: isDate(s.date) ? s.date : "", homeType: HOME_TYPES.indexOf(s.homeType) >= 0 ? s.homeType : "apartment",
      bedrooms: n(s.bedrooms, 0, 8, 1), bathrooms: n(s.bathrooms, 1, 6, 1), tenure: s.tenure === "own" ? "own" : "rent",
      people: n(s.people, 1, 12, 1), kids: !!s.kids, pets: !!s.pets, intl: !!s.intl,
      furniture: FURN.indexOf(s.furniture) >= 0 ? s.furniture : "some", appliances: s.appliances !== false,
      budget: Math.max(0, Math.min(1e8, Math.round(Number(s.budget) || 0))), currency: CURRENCIES.indexOf(s.currency) >= 0 ? s.currency : "CAD",
    };
    var errors = [];
    if (!out.date) errors.push("date");
    if (!out.country) errors.push("country");
    return { setup: out, errors: errors };
  }

  // ---- Timeline. [id, phase, days from move day, condition] ----
  var TASKS = [
    ["b_intl", "before", -60, "intl"], ["b_confirm", "before", -45], ["b_movers", "before", -42], ["b_sort", "before", -40], ["b_lease", "before", -30, "rent"],
    ["b_measure", "before", -30], ["b_kids", "before", -30, "kids"], ["b_elevator", "before", -21, "stacked"], ["b_ins_rent", "before", -21, "rent"], ["b_ins_own", "before", -21, "own"], ["b_pets", "before", -21, "pets"],
    ["p_supplies", "packing", -28], ["p_rare", "packing", -21], ["p_label", "packing", -21], ["p_furn", "packing", -7, "hasFurniture"], ["p_docs", "packing", -7],
    ["p_night", "packing", -3], ["p_kids", "packing", -3, "kids"], ["p_pets", "packing", -3, "pets"], ["p_fridge", "packing", -2],
    ["a_net", "address", -21], ["a_mail", "address", -14], ["a_power", "address", -14], ["a_water", "address", -14], ["a_bank", "address", -7], ["a_gov", "address", -7], ["a_stop", "address", -7],
    ["l_official", "local", -30, "intl"], ["l_plugs", "local", -14, "intl"],
    ["m_photos", "moveday", 0], ["m_meters", "moveday", 0], ["m_inspect", "moveday", 0, "rent"], ["m_keys", "moveday", 0], ["m_rooms", "moveday", 0], ["m_old", "moveday", 0],
    ["n_bed", "firstnight", 0], ["n_bath", "firstnight", 0], ["n_food", "firstnight", 0], ["n_shut", "firstnight", 0], ["n_alarm", "firstnight", 0],
    ["w_clean", "firstweek", 1], ["w_kitchen", "firstweek", 1], ["w_bath", "firstweek", 1], ["w_pets", "firstweek", 2, "pets"], ["w_locks", "firstweek", 3, "own"], ["w_kids", "firstweek", 3, "kids"],
    ["w_bins", "firstweek", 5], ["w_health", "firstweek", 7], ["w_boxes", "firstweek", 7],
    ["e_rooms", "essentials", 3], ["e_appl", "essentials", 5, "noAppliances"], ["e_budget", "essentials", 7], ["e_returns", "essentials", 10], ["e_warranty", "essentials", 14],
  ];
  var PHASES = ["before", "packing", "address", "local", "moveday", "firstnight", "firstweek", "essentials", "custom"];
  function cond(c, s) {
    if (!c) return true;
    return { intl: s.intl, rent: s.tenure === "rent", own: s.tenure === "own", kids: s.kids, pets: s.pets, stacked: s.homeType === "apartment" || s.homeType === "condo",
      hasFurniture: s.furniture !== "none", noAppliances: !s.appliances }[c];
  }
  function buildTasks(s) {
    return TASKS.filter(function (r) { return cond(r[3], s); }).map(function (r) { return { id: r[0], t: r[0], phase: r[1], offset: r[2], due: s.date ? addDays(s.date, r[2]) : "", done: false }; });
  }

  // ---- Rooms. Item: [key, kind] where kind f = furniture, s = small/household, c = consumable, a = big appliance ----
  var ROOMS = {
    kitchen: [["i_dishes", "s"], ["i_cutlery", "s"], ["i_pots", "s"], ["i_knives", "s"], ["i_glasses", "s"], ["i_ktowels", "c"], ["i_trash", "s"], ["i_storage", "s"], ["i_kettle", "s"], ["i_clean", "c"], ["i_fridge", "a"], ["i_stove", "a"]],
    living: [["i_sofa", "f"], ["i_ctable", "f"], ["i_light", "s"], ["i_curtains", "s"], ["i_rug", "s"], ["i_tv", "f"], ["i_shelves", "f"]],
    primary: [["i_bed", "f"], ["i_mattress", "f"], ["i_bedding", "s"], ["i_pillows", "s"], ["i_night", "f"], ["i_light", "s"], ["i_blackout", "s"], ["i_dresser", "f"], ["i_hangers", "c"]],
    bedroom: [["i_bed", "f"], ["i_mattress", "f"], ["i_bedding", "s"], ["i_pillows", "s"], ["i_light", "s"], ["i_curtains", "s"], ["i_dresser", "f"], ["i_hangers", "c"]],
    kids: [["i_kbed", "f"], ["i_mattress", "f"], ["i_bedding", "s"], ["i_nightlight", "s"], ["i_toys", "f"], ["i_curtains", "s"], ["i_dresser", "f"]],
    bathroom: [["i_towels", "s"], ["i_shower", "s"], ["i_bathmat", "s"], ["i_plunger", "s"], ["i_bstore", "s"]],
    entry: [["i_shoes", "f"], ["i_hooks", "s"], ["i_doormat", "s"], ["i_keys", "s"]],
    laundry: [["i_basket", "s"], ["i_detergent", "c"], ["i_rack", "s"], ["i_iron", "s"], ["i_washer", "a"], ["i_dryer", "a"]],
    pets: [["i_pbed", "f"], ["i_bowls", "s"], ["i_pstore", "s"]],
    home: [["i_tools", "s"], ["i_torch", "s"], ["i_cords", "s"], ["i_ext", "s"], ["i_bulbs", "c"]],
  };
  var WEIGHT = { kitchen: 22, living: 22, primary: 18, bedroom: 10, kids: 10, bathroom: 5, entry: 3, laundry: 5, pets: 3, home: 4 };
  function startStatus(kind, s) {
    if (kind === "c") return "need";
    if (kind === "a") return s.appliances ? null : "need";
    if (s.furniture === "none") return "need";
    if (s.furniture === "most") return "have";
    return kind === "f" ? "check" : "need";
  }
  function buildRooms(s) {
    var list = [["kitchen", 0], ["living", 0]], i;
    if (s.bedrooms === 0) list.push(["primary", 0]);
    for (i = 1; i <= s.bedrooms; i++) list.push([i === 1 ? "primary" : s.kids && i === 2 ? "kids" : "bedroom", i]);
    for (i = 1; i <= s.bathrooms; i++) list.push(["bathroom", i]);
    list.push(["entry", 0]);
    if (s.homeType === "house" || s.homeType === "townhouse" || !s.appliances) list.push(["laundry", 0]);
    if (s.pets) list.push(["pets", 0]);
    list.push(["home", 0]);
    var total = list.reduce(function (a, r) { return a + WEIGHT[r[0]]; }, 0);
    return list.map(function (r, n) {
      var kind = r[0], idx = r[1];
      var items = ROOMS[kind].map(function (it, j) { return { id: kind + idx + "_" + j, k: it[0], kind: it[1], status: startStatus(it[1], s) }; })
        .filter(function (it) { return it.status && !(kind === "bathroom" && idx > 1 && it.k === "i_firstaid"); });
      if (kind === "bathroom" && idx === 1) items.push({ id: "bathroom1_fa", k: "i_firstaid", kind: "s", status: "need" });
      return { id: "r" + n, kind: kind, idx: idx, budget: s.budget ? Math.round((s.budget * WEIGHT[kind]) / total) : 0, ready: false, items: items };
    });
  }
  function roomName(r, lang) {
    if (r.name) return r.name;
    var base = t(lang, "r_" + r.kind);
    return (r.kind === "bedroom" || (r.kind === "bathroom" && r.idx > 0)) && r.idx ? base + " " + r.idx : base;
  }
  function itemName(it, lang) { return it.name || t(lang, it.k); }

  // ---- State ----
  function create(rawSetup, lang, now) {
    var c = cleanSetup(rawSetup); if (c.errors.length) return { errors: c.errors };
    return { state: { v: 1, product: "movein", lang: LANGS.indexOf(lang) >= 0 ? lang : "en", setup: c.setup, tasks: buildTasks(c.setup), rooms: buildRooms(c.setup), purchases: [],
      license: null, createdAt: now || Date.now(), updatedAt: now || Date.now() } };
  }
  // Setup changed: keep what the person did (done tasks, custom tasks, item statuses, purchases) and rebuild the rest.
  function reconfigure(state, rawSetup) {
    var c = cleanSetup(rawSetup); if (c.errors.length) return { errors: c.errors };
    var done = {}, oldItems = {}, oldRooms = {};
    state.tasks.forEach(function (x) { done[x.id] = x; });
    state.rooms.forEach(function (r) { oldRooms[r.kind + r.idx] = r; r.items.forEach(function (it) { oldItems[r.kind + r.idx + "|" + (it.k || it.id)] = it; }); });
    var tasks = buildTasks(c.setup).map(function (x) { var o = done[x.id]; if (o) { x.done = o.done; if (o.due && o.moved) { x.due = o.due; x.moved = true; } if (o.note) x.note = o.note; } return x; });
    state.tasks.forEach(function (x) { if (x.custom) tasks.push(x); });
    var rooms = buildRooms(c.setup).map(function (r) {
      var o = oldRooms[r.kind + r.idx]; if (!o) return r;
      r.items = r.items.map(function (it) { return oldItems[r.kind + r.idx + "|" + it.k] || it; });
      o.items.forEach(function (it) { if (it.custom) r.items.push(it); });
      r.ready = o.ready; if (o.name) r.name = o.name; if (o.budgetSet) { r.budget = o.budget; r.budgetSet = true; }
      return r;
    });
    state.rooms.forEach(function (r) { if (r.custom) rooms.push(r); });
    var ids = {}; rooms.forEach(function (r) { ids[r.id] = 1; });
    state.purchases.forEach(function (p) { if (p.roomId && !ids[p.roomId]) p.roomId = ""; });
    state.setup = c.setup; state.tasks = tasks; state.rooms = rooms; state.updatedAt = Date.now();
    return { state: state };
  }

  // ---- Free preview vs premium ----
  var FREE = { rooms: 2, purchases: 3 };
  function isPremium(state) { return !!(state.license && state.license.valid && state.license.product === "movein"); }
  function can(state, what, n) {
    if (isPremium(state)) return true;
    if (what === "room") return n < FREE.rooms;                // only the first two rooms are editable
    if (what === "purchase") return state.purchases.length < FREE.purchases;
    if (what === "backup" || what === "delete" || what === "check" || what === "assistant") return true; // your data is always yours
    return false;                                              // docs, custom tasks, CSV, print, Home Passport, budget dashboard
  }

  // ---- Numbers ----
  function roomStats(r) {
    var total = 0, ok = 0, left = 0;
    r.items.forEach(function (it) { if (it.status === "skip") return; total++; if (it.status === "have" || it.status === "delivered") ok++; else left++; });
    return { total: total, ok: ok, left: left, pct: total ? Math.round((ok / total) * 100) : 100, ready: !!r.ready || (total > 0 && left === 0) };
  }
  function spentBy(state) {
    var out = {}; state.purchases.forEach(function (p) { var c = p.currency || state.setup.currency; out[c] = (out[c] || 0) + (Number(p.price) || 0); });
    return out;
  }
  function overview(state, day) {
    day = day || today();
    var tasks = state.tasks, done = tasks.filter(function (x) { return x.done; }).length;
    var late = tasks.filter(function (x) { return !x.done && x.due && x.due < day; });
    var rooms = state.rooms.map(function (r) { return { id: r.id, s: roomStats(r) }; }), ready = rooms.filter(function (r) { return r.s.ready; }).length;
    var waiting = state.purchases.filter(function (p) { return !p.delivered && !p.returned; });
    var spent = spentBy(state), cur = state.setup.currency, inCur = spent[cur] || 0;
    var pctTasks = tasks.length ? done / tasks.length : 1, pctRooms = rooms.length ? ready / rooms.length : 1;
    return {
      tasksDone: done, tasksTotal: tasks.length, late: late.length, roomsReady: ready, roomsTotal: rooms.length, deliveriesWaiting: waiting.length,
      deliveriesLate: waiting.filter(function (p) { return p.expected && p.expected < day; }).length,
      returnsSoon: state.purchases.filter(function (p) { return p.returnBy && !p.returned && p.returnBy >= day && daysBetween(day, p.returnBy) <= 14; }).length,
      budget: state.setup.budget, currency: cur, spent: inCur, spentOther: Object.keys(spent).filter(function (c) { return c !== cur; }).map(function (c) { return { currency: c, amount: spent[c] }; }),
      daysToMove: state.setup.date ? daysBetween(day, state.setup.date) : null,
      readiness: Math.round((pctTasks * 0.5 + pctRooms * 0.5) * 100),
    };
  }
  function money(n, cur, lang) { try { return new Intl.NumberFormat(lang === "es" ? "es" : lang === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: cur, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n); } catch (e) { return cur + " " + n; } }
  function rel(d, day, lang) { var n = daysBetween(day, d); if (n === 0) return t(lang, "x_today"); return n > 0 ? t(lang, "x_in") + " " + n + " " + t(lang, "x_days") : (lang === "es" ? t(lang, "x_ago") + " " + -n + " " + t(lang, "x_days") : -n + " " + t(lang, "x_days") + " " + t(lang, "x_ago")); }

  // ---- The move assistant: rules, not guesses. It answers only from the plan and what the person entered. ----
  function assistant(state, q, lang, day) {
    lang = lang || state.lang; day = day || today(); q = String(q || "").toLowerCase();
    var has = function (re) { return re.test(q); }, lines = [], ov = overview(state, day);
    function taskLine(x) { return (x.title || t(lang, x.t)) + (x.due ? " (" + rel(x.due, day, lang) + ")" : ""); }
    if (!q.trim()) return { text: t(lang, "a_hello"), items: [] };
    if (has(/\b(law|legal|legally|required|requirement|obligat|permit|tax|visa|lease says|contract|ley|legal|obligatori|requisito|impuesto|permiso|contrato)/)) return { text: t(lang, "a_legal"), items: [], kind: "legal" };
    if (has(/\b(in stock|stock|available|availability|cheapest|price of|which store|when will .* arrive|ship(ping)? date|inventario|disponib|más barato|qué tienda|cuándo llega)/)) return { text: t(lang, "a_supplier"), items: [], kind: "supplier" };
    if (has(/deliver|package|parcel|order|arriv|entreg|paquete|pedido|lleg/)) {
      var w = state.purchases.filter(function (p) { return !p.delivered && !p.returned; }).sort(function (a, b) { return (a.expected || "9") < (b.expected || "9") ? -1 : 1; });
      if (!w.length) return { text: t(lang, "a_nodeliv"), items: [], kind: "deliveries" };
      return { text: t(lang, "a_deliv"), kind: "deliveries", items: w.map(function (p) { return p.product + (p.seller ? " · " + p.seller : "") + (p.expected ? " · " + rel(p.expected, day, lang) + (p.expected < day ? " — " + t(lang, "a_deliv_late") : "") : ""); }) };
    }
    if (has(/return|refund|devol|reembols/)) {
      var r = state.purchases.filter(function (p) { return p.returnBy && !p.returned && p.returnBy >= day && daysBetween(day, p.returnBy) <= 14; }).sort(function (a, b) { return a.returnBy < b.returnBy ? -1 : 1; });
      return r.length ? { text: t(lang, "a_ret"), kind: "returns", items: r.map(function (p) { return p.product + " · " + rel(p.returnBy, day, lang); }) } : { text: t(lang, "a_noret"), items: [], kind: "returns" };
    }
    if (has(/budget|spend|spent|money|cost|presupuesto|gast|dinero|cost/)) {
      if (!ov.budget) return { text: t(lang, "a_nobudget"), items: [], kind: "budget" };
      var left = ov.budget - ov.spent;
      lines.push(money(ov.spent, ov.currency, lang) + " " + t(lang, "a_spent") + " / " + money(ov.budget, ov.currency, lang));
      lines.push(left >= 0 ? money(left, ov.currency, lang) + " " + t(lang, "a_left") : money(-left, ov.currency, lang) + " " + t(lang, "a_over"));
      ov.spentOther.forEach(function (o) { lines.push("+ " + money(o.amount, o.currency, lang)); });
      return { text: t(lang, "a_budget") + ":", items: lines, kind: "budget" };
    }
    if (has(/first night|tonight|primera noche|esta noche/)) return { text: t(lang, "a_night"), kind: "night", items: state.tasks.filter(function (x) { return x.phase === "firstnight"; }).map(function (x) { return (x.done ? "✓ " : "○ ") + t(lang, x.t); }) };
    if (has(/room|missing|need|buy|ready|habitaci|falta|comprar|list/)) {
      var notReady = state.rooms.filter(function (rm) { return !roomStats(rm).ready; });
      return notReady.length ? { text: t(lang, "a_rooms"), kind: "rooms", items: notReady.map(function (rm) { var st = roomStats(rm); return roomName(rm, lang) + " · " + st.left + " " + t(lang, "a_missing"); }) } : { text: t(lang, "a_allready"), items: [], kind: "rooms" };
    }
    if (has(/next|todo|to do|what now|start|help|plan|sigue|siguiente|pendiente|ayuda|empez|hacer/)) {
      var open = state.tasks.filter(function (x) { return !x.done; }).sort(function (a, b) { return (a.due || "9") < (b.due || "9") ? -1 : 1; });
      var late = open.filter(function (x) { return x.due && x.due < day; });
      if (!open.length) return { text: t(lang, "a_nothing"), items: [], kind: "next" };
      var items = late.slice(0, 5).map(function (x) { return "⚠ " + taskLine(x); }).concat(open.filter(function (x) { return !(x.due && x.due < day); }).slice(0, 5).map(taskLine));
      return { text: late.length ? t(lang, "a_late") + " " + late.length + ". " + t(lang, "a_next") : t(lang, "a_next"), items: items, kind: "next" };
    }
    return { text: t(lang, "a_unknown"), items: [], kind: "unknown" };
  }

  // ---- Exports ----
  function csvCell(v) { v = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function toCSV(state, lang) {
    lang = lang || state.lang; var rooms = {}; state.rooms.forEach(function (r) { rooms[r.id] = roomName(r, lang); });
    var head = ["Product", "Seller", "Price", "Currency", "Order reference", "Purchase date", "Expected delivery", "Delivered", "Return by", "Room", "Receipts/warranties", "Notes"];
    var rows = state.purchases.map(function (p) { return [p.product, p.seller, p.price, p.currency, p.orderRef, p.date, p.expected, p.delivered ? "yes" : "no", p.returnBy, rooms[p.roomId] || "", (p.docs || []).map(function (d) { return d.name; }).join("; "), p.notes]; });
    return [head].concat(rows).map(function (r) { return r.map(csvCell).join(","); }).join("\r\n") + "\r\n";
  }
  function toBackup(state) { var s = JSON.parse(JSON.stringify(state)); delete s.license; return { schema: "hommely.move-in-kit/1", exportedAt: new Date().toISOString(), state: s }; }
  function fromBackup(obj) {
    if (!obj || obj.schema !== "hommely.move-in-kit/1" || !obj.state || !obj.state.setup || !Array.isArray(obj.state.tasks) || !Array.isArray(obj.state.rooms) || !Array.isArray(obj.state.purchases)) return null;
    var s = obj.state, c = cleanSetup(s.setup); if (c.errors.length) return null; s.setup = c.setup; s.license = null; return s;
  }
  // What carries over into Home Passport: the home, its rooms and what's in them, with receipts and warranties.
  function toPassport(state, lang) {
    lang = lang || state.lang;
    return { schema: "hommely.home-passport.transfer/1", source: "move-in-kit", exportedAt: new Date().toISOString(),
      home: { country: state.setup.country, city: state.setup.city, type: state.setup.homeType, bedrooms: state.setup.bedrooms, bathrooms: state.setup.bathrooms, tenure: state.setup.tenure, movedIn: state.setup.date },
      rooms: state.rooms.map(function (r) {
        return { id: r.id, name: roomName(r, lang), kind: r.kind,
          items: r.items.filter(function (it) { return it.status === "have" || it.status === "delivered"; }).map(function (it) { return { name: itemName(it, lang) }; }),
          purchases: state.purchases.filter(function (p) { return p.roomId === r.id && !p.returned; }).map(function (p) { return { product: p.product, seller: p.seller, price: p.price, currency: p.currency, date: p.date, orderRef: p.orderRef, returnBy: p.returnBy, warrantyUntil: p.warrantyUntil || "", documents: (p.docs || []).map(function (d) { return { name: d.name, kind: d.kind }; }) }; }) };
      }),
      unassigned: state.purchases.filter(function (p) { return !p.roomId && !p.returned; }).map(function (p) { return { product: p.product, seller: p.seller, price: p.price, currency: p.currency, date: p.date, warrantyUntil: p.warrantyUntil || "" }; }),
    };
  }

  // ---- Purchases ----
  function cleanPurchase(p, state) {
    p = p || {}; var str = function (v, n) { return String(v == null ? "" : v).trim().slice(0, n); };
    var out = { id: str(p.id, 40) || "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), product: str(p.product, 120), seller: str(p.seller, 80),
      price: Math.max(0, Math.round((Number(p.price) || 0) * 100) / 100), currency: CURRENCIES.indexOf(p.currency) >= 0 ? p.currency : state.setup.currency, orderRef: str(p.orderRef, 80),
      date: isDate(p.date) ? p.date : "", expected: isDate(p.expected) ? p.expected : "", delivered: !!p.delivered, returnBy: isDate(p.returnBy) ? p.returnBy : "",
      warrantyUntil: isDate(p.warrantyUntil) ? p.warrantyUntil : "", returned: !!p.returned, roomId: str(p.roomId, 20), itemId: str(p.itemId, 40), notes: str(p.notes, 500), docs: Array.isArray(p.docs) ? p.docs.slice(0, 20) : [] };
    return out.product ? out : null;
  }
  // A purchase moves its linked item along: bought, then delivered.
  function syncItem(state, p) {
    if (!p.itemId) return;
    state.rooms.forEach(function (r) { r.items.forEach(function (it) { if (it.id === p.itemId) it.status = p.returned ? "need" : p.delivered ? "delivered" : "bought"; }); });
  }

  return { t: t, W: W, LANGS: LANGS, PHASES: PHASES, HOME_TYPES: HOME_TYPES, CURRENCIES: CURRENCIES, STATUSES: ["have", "check", "need", "bought", "delivered", "skip"], FREE: FREE,
    addDays: addDays, daysBetween: daysBetween, isDate: isDate, today: today, cleanSetup: cleanSetup, create: create, reconfigure: reconfigure, buildTasks: buildTasks, buildRooms: buildRooms,
    roomName: roomName, itemName: itemName, roomStats: roomStats, overview: overview, spentBy: spentBy, money: money, rel: rel, assistant: assistant, isPremium: isPremium, can: can,
    toCSV: toCSV, toBackup: toBackup, fromBackup: fromBackup, toPassport: toPassport, cleanPurchase: cleanPurchase, syncItem: syncItem };
});
