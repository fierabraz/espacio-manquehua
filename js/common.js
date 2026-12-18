// Contenido inicial, ayudas y conexión con Supabase. Lo usan index.html y admin.html.
(function () {
  const DEFAULTS = {
    config: { whatsapp: "56955555555", email: "hola@espaciomanquehua.cl", direccion: "Av. ejemplo 1234, Vitacura, Santiago", atencion: "Lunes a viernes 9:00 a 22:00\nSábado 9:00 a 14:00" },
    salas: [
      { id: "grande", nombre: "Sala grande", desc: "80 m², piso de madera, espejos y equipo de sonido. Hasta 30 personas.", precio: 18000, icon: "move" },
      { id: "taller", nombre: "Sala taller", desc: "45 m², mesones, lavaplatos y buena luz natural. Hasta 15 personas.", precio: 12000, icon: "art" },
      { id: "terraza", nombre: "Terraza", desc: "Al aire libre con vista al cerro. Ideal para eventos pequeños.", precio: 25000, icon: "sun" },
    ],
    bloques: [{ id: "m", nombre: "Mañana", h: "9:00 a 13:00" }, { id: "t", nombre: "Tarde", h: "14:00 a 18:00" }, { id: "n", nombre: "Noche", h: "18:30 a 22:00" }],
    cerrado: [0],
    ocupado: {},
    cursos: [
      { id: "yoga", nombre: "Yoga integral", cat: "Movimiento", prof: "Prof. por confirmar", dias: [1, 3], h: "19:00", dur: "75 min", precio: 35000, cupos: 16, inscritos: 0, c: "#c4552d" },
      { id: "pilates", nombre: "Pilates mat", cat: "Movimiento", prof: "Prof. por confirmar", dias: [2, 4], h: "9:30", dur: "60 min", precio: 38000, cupos: 12, inscritos: 0, c: "#c4552d" },
      { id: "danza", nombre: "Danza contemporánea", cat: "Movimiento", prof: "Prof. por confirmar", dias: [5], h: "19:30", dur: "90 min", precio: 30000, cupos: 18, inscritos: 0, c: "#c4552d" },
      { id: "ceramica", nombre: "Cerámica en torno", cat: "Arte", prof: "Prof. por confirmar", dias: [2], h: "18:30", dur: "2 h", precio: 52000, cupos: 8, inscritos: 0, c: "#4f86a6" },
      { id: "pintura", nombre: "Acuarela y dibujo", cat: "Arte", prof: "Prof. por confirmar", dias: [6], h: "10:30", dur: "2 h", precio: 40000, cupos: 12, inscritos: 0, c: "#4f86a6" },
      { id: "infantil", nombre: "Arte para niños (6 a 11 años)", cat: "Niños", prof: "Prof. por confirmar", dias: [3, 6], h: "16:00", dur: "75 min", precio: 32000, cupos: 10, inscritos: 0, c: "#b8862b" },
      { id: "medita", nombre: "Meditación guiada", cat: "Bienestar", prof: "Prof. por confirmar", dias: [1, 4], h: "8:00", dur: "45 min", precio: 22000, cupos: 20, inscritos: 0, c: "#7a5c9e" },
    ],
  };

  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clp = n => "$" + (Number(n) || 0).toLocaleString("es-CL");
  const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const ORDEN = [1, 2, 3, 4, 5, 6, 0];
  const COLORS = { "#c4552d": "Arcilla", "#4f86a6": "Azul", "#b8862b": "Mostaza", "#7a5c9e": "Lila", "#2d7a52": "Verde" };
  const safeColor = c => /^#[0-9a-f]{6}$/i.test(c) ? c : "#c4552d";
  const key = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const fmtDay = (d, y) => d.toLocaleDateString("es-CL", y ? { weekday: "long", day: "numeric", month: "long", year: "numeric" } : { weekday: "long", day: "numeric", month: "long" });
  const diasTxt = c => (c.dias || []).map(d => DIAS[d]).join(" y ");
  const hnum = h => { const [a, b] = String(h).split(":"); return (+a || 0) * 60 + (+b || 0) };
  const ICON = {
    move: '<svg viewBox="0 0 120 90" aria-hidden="true"><rect x="5" y="70" width="110" height="10" rx="3" fill="#c4552d"/><circle cx="60" cy="18" r="10" fill="#3a1f2b"/><path d="M60 28 L60 52 M60 36 L36 24 M60 36 L86 22 M60 52 L44 70 M60 52 L78 70" stroke="#3a1f2b" stroke-width="7" stroke-linecap="round" fill="none"/></svg>',
    art: '<svg viewBox="0 0 120 90" aria-hidden="true"><ellipse cx="60" cy="78" rx="40" ry="7" fill="#c4552d" opacity=".4"/><path d="M38 30 C30 50 34 72 48 78 H72 C86 72 90 50 82 30Z" fill="#c4552d"/><ellipse cx="60" cy="30" rx="22" ry="6" fill="#8e3d2a"/><path d="M90 10 L104 58" stroke="#3a1f2b" stroke-width="6" stroke-linecap="round"/></svg>',
    sun: '<svg viewBox="0 0 120 90" aria-hidden="true"><circle cx="86" cy="26" r="14" fill="#e9a35c"/><path d="M5 80 L45 30 L65 52 L78 40 L115 80Z" fill="#8e3d2a"/><path d="M45 30 L65 52 L55 52Z" fill="#c4552d"/></svg>',
  };
  const ICONN = { move: "Movimiento", art: "Arte", sun: "Exterior" };


  // Diseño editable desde el panel
  const TEXTOS = [
    ["marca", "Nombre en el menú", "Espacio Manquehua"],
    ["nav_espacio", "Menú: el espacio", "El espacio"], ["nav_cursos", "Menú: cursos", "Cursos"], ["nav_horario", "Menú: horario", "Horario"], ["nav_arriendos", "Menú: arriendos", "Arriendos"], ["nav_contacto", "Menú: contacto", "Contacto"],
    ["portada_titulo", "Portada: título", "Un lugar para crear, moverse y encontrarse"],
    ["portada_texto", "Portada: texto", "Cursos y talleres para todas las edades, y salas que puedes arrendar por bloque para tus clases, ensayos o eventos."],
    ["boton_1", "Portada: botón 1", "Ver cursos"], ["boton_2", "Portada: botón 2", "Arrendar una sala"],
    ["espacio_titulo", "El espacio: título", "El espacio"], ["espacio_texto", "El espacio: texto", "Salas luminosas a los pies del cerro, equipadas para movimiento, arte y reuniones."], ["espacio_nota", "El espacio: nota al pie", "Contenido de ejemplo: reemplázalo con la información real del espacio."],
    ["cursos_titulo", "Cursos: título", "Cursos y talleres"], ["cursos_texto", "Cursos: texto", ""], ["cursos_nota", "Cursos: nota al pie", "Cursos, precios y cupos de ejemplo."],
    ["horario_titulo", "Horario: título", "Horario semanal"], ["horario_texto", "Horario: texto", "Todas las clases regulares de la semana. Toca una clase para inscribirte."],
    ["arriendos_titulo", "Arriendos: título", "Arriendo de salas"], ["arriendos_texto", "Arriendos: texto", "Elige la sala, revisa los días disponibles y reserva por bloque."], ["arriendos_nota", "Arriendos: nota al pie", "Precios y fechas ocupadas de ejemplo."],
    ["contacto_titulo", "Contacto: título", "Visítanos"], ["contacto_sub", "Contacto: subtítulo 1", "Contacto"], ["atencion_sub", "Contacto: subtítulo 2", "Atención"],
    ["pie", "Pie de página", "Espacio Manquehua"],
  ];
  const SECCIONES = [["espacio", "El espacio"], ["cursos", "Cursos"], ["horario", "Horario"], ["arriendos", "Arriendos"], ["contacto", "Contacto"]];
  const FONTS = ["Outfit", "DM Sans", "Poppins", "Montserrat", "Nunito", "Raleway", "Josefin Sans", "Archivo", "Space Grotesk", "Work Sans", "Playfair Display", "Fraunces", "Lora", "DM Serif Display", "Cormorant Garamond", "Abril Fatface", "Caveat"];
  const DESIGN = {
    colores: { principal: "#3a1f2b", acento: "#c4552d", detalle: "#7cc4e8", fondo: "#ffffff", suave: "#fbe9e1" },
    fuentes: { titulos: "Outfit", texto: "Outfit" },
    textos: Object.fromEntries(TEXTOS.map(t => [t[0], t[2]])),
    orden: SECCIONES.map(s => s[0]),
    ocultas: [],
    portada: "", logo: "",
  };
  DEFAULTS.diseno = DESIGN;

  const hex = c => /^#[0-9a-f]{6}$/i.test(c || "") ? c : null;
  const lum = c => { const v = [1, 3, 5].map(i => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] };
  const onColor = c => lum(c) > .4 ? "#1c1218" : "#ffffff";
  const safeImg = u => typeof u === "string" && (/^data:image\/(png|jpe?g|webp|gif);base64,/.test(u) || /^https:\/\//.test(u)) ? u : "";

  // Aplica el diseño guardado a la página (solo lo que existe en ella)
  function applyDesign(dz) {
    const d = { ...DESIGN, ...(dz || {}) }, col = { ...DESIGN.colores, ...(d.colores || {}) }, f = { ...DESIGN.fuentes, ...(d.fuentes || {}) }, tx = { ...DESIGN.textos, ...(d.textos || {}) };
    const r = document.documentElement.style;
    const P = hex(col.principal) || DESIGN.colores.principal, A = hex(col.acento) || DESIGN.colores.acento;
    r.setProperty("--plum", P); r.setProperty("--clay", A); r.setProperty("--sky", hex(col.detalle) || DESIGN.colores.detalle);
    r.setProperty("--on", onColor(P)); r.setProperty("--on2", onColor(P) === "#ffffff" ? "#ffffffcc" : "#1c1218cc"); r.setProperty("--onc", onColor(A));
    r.setProperty("--bg", `light-dark(${hex(col.fondo) || "#ffffff"},#1c1218)`); r.setProperty("--clay2", `light-dark(${hex(col.suave) || "#fbe9e1"},#3a1e1a)`);
    const fb = FONTS.includes(f.texto) ? f.texto : "Outfit", fh = FONTS.includes(f.titulos) ? f.titulos : "Outfit";
    r.setProperty("--fb", `"${fb}"`); r.setProperty("--fh", `"${fh}"`);
    const link = document.getElementById("fontlink");
    if (link) link.href = "https://fonts.googleapis.com/css2?" + [...new Set([fb, fh])].map(n => "family=" + n.replace(/ /g, "+") + (n === "Caveat" || n === "Abril Fatface" || n === "DM Serif Display" ? "" : ":wght@300;400;600;800")).join("&") + "&display=swap";
    document.querySelectorAll("[data-t]").forEach(el => { const v = tx[el.dataset.t] ?? ""; el.textContent = v; el.hidden = !String(v).trim() });
    const main = document.getElementById("main");
    if (main) {
      const orden = [...(d.orden || []).filter(id => SECCIONES.some(s => s[0] === id)), ...SECCIONES.map(s => s[0]).filter(id => !(d.orden || []).includes(id))];
      const links = document.querySelector("nav .links");
      orden.forEach(id => {
        const sec = document.getElementById(id), a = links && links.querySelector(`a[href="#${id}"]`), off = (d.ocultas || []).includes(id);
        if (sec) { main.appendChild(sec); sec.hidden = off }
        if (a) { links.appendChild(a); if (off) a.hidden = true }
      });
      document.querySelectorAll('.cta a[href^="#"]').forEach(a => { if ((d.ocultas || []).includes(a.getAttribute("href").slice(1))) a.hidden = true });
    }
    const pic = safeImg(d.portada), svg = document.getElementById("heroSvg");
    if (svg) {
      let img = document.getElementById("heroImg");
      if (pic) { if (!img) { img = document.createElement("img"); img.id = "heroImg"; img.className = "pic"; img.alt = ""; svg.after(img) } img.src = pic; svg.style.display = "none" }
      else { if (img) img.remove(); svg.style.display = "" }
    }
    const logo = safeImg(d.logo), slot = document.getElementById("logoSlot");
    if (slot) { const svgL = slot.querySelector("svg"); let im = slot.querySelector("img"); if (logo) { if (!im) { im = document.createElement("img"); im.alt = ""; slot.appendChild(im) } im.src = logo; if (svgL) svgL.style.display = "none" } else { if (im) im.remove(); if (svgL) svgL.style.display = "" } }
  }

  const cfg = window.MQ_CONFIG || {};
  const sb = (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase) ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  const api = {
    online: !!sb,
    sb,
    async content() {
      if (!sb) return clone(DEFAULTS);
      const { data, error } = await sb.from("contenido").select("data").eq("id", 1).maybeSingle();
      if (error) throw error;
      if (!data) return clone(DEFAULTS);
      const c = { ...clone(DEFAULTS), ...data.data };
      c.diseno = { ...clone(DESIGN), ...(data.data.diseno || {}) };
      c.diseno.textos = { ...DESIGN.textos, ...(c.diseno.textos || {}) };
      return c;
    },
    // Bloques ya pedidos o confirmados: { "AAAA-MM-DD": { sala: ["m"] } }
    async taken() {
      if (!sb) return {};
      const { data, error } = await sb.rpc("bloques_tomados", { desde: key(today) });
      if (error) throw error;
      const o = {};
      for (const r of data || []) ((o[r.fecha] = o[r.fecha] || {})[r.sala_id] = o[r.fecha][r.sala_id] || []).push(r.bloque);
      return o;
    },
    // Inscripciones hechas en la web (pendientes y confirmadas) por curso
    async counts() {
      if (!sb) return {};
      const { data, error } = await sb.rpc("inscritos_por_curso");
      if (error) throw error;
      return Object.fromEntries((data || []).map(r => [r.curso_id, Number(r.total) || 0]));
    },
    async inscribir(row) { const { error } = await sb.from("inscripciones").insert(row); if (error) throw error; },
    async reservar(row) { const { error } = await sb.from("reservas").insert(row); if (error) throw error; },
  };

  window.MQ = { DEFAULTS, DESIGN, TEXTOS, SECCIONES, FONTS, applyDesign, safeImg, clone, esc, clp, DIAS, ORDEN, COLORS, safeColor, key, today, fmtDay, diasTxt, hnum, ICON, ICONN, api };
})();
