// Panel: edita el contenido de la web y gestiona inscripciones y reservas.
(function () {
  const { DEFAULTS, DESIGN, TEXTOS, SECCIONES, FONTS, applyDesign, safeImg, clone, esc, clp, DIAS, ORDEN, COLORS, key, today, fmtDay, ICON, ICONN, api } = window.MQ;
  const $ = i => document.getElementById(i);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const sb = api.sb;

  if (!sb) { $("lmsg").textContent = "Falta configurar Supabase en js/config.js."; $("lbtn").disabled = true; return }

  let D = clone(DEFAULTS), W = clone(D), dirty = false, tab = "general", aview = new Date(today.getFullYear(), today.getMonth(), 1), asala = null, saving = false;
  let INS = [], RES = [];
  const setStatus = t => $("astatus").textContent = t;
  const mark = () => { dirty = true; setStatus("Hay cambios sin guardar.") };
  const TABS = [["general", "General"], ["diseno", "Diseño"], ["cursos", "Cursos y horario"], ["salas", "Salas y bloques"], ["fechas", "Calendario de salas"], ["inscripciones", "Inscripciones"], ["reservas", "Reservas"]];
  const ESTADOS = ["pendiente", "confirmada", "cancelada"];
  const fld = (lab, path, val, type = "text", extra = "") => `<label>${lab}<input data-p="${path}" type="${type}" value="${esc(val)}" ${extra}></label>`;
  const when = s => new Date(s).toLocaleString("es-CL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const estadoSel = (tbl, r) => `<select data-estado="${tbl}|${esc(r.id)}" aria-label="Estado">${ESTADOS.map(e => `<option ${e === r.estado ? "selected" : ""}>${e}</option>`).join("")}</select>`;

  const drawTabs = () => $("atabs").innerHTML = TABS.map(([k, t]) => {
    const n = k === "inscripciones" ? INS.filter(r => r.estado === "pendiente").length : k === "reservas" ? RES.filter(r => r.estado === "pendiente").length : 0;
    return `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${t}${n ? ` (${n})` : ""}</button>`
  }).join("");

  const drawPane = () => {
    let h = "";
    if (tab === "general") {
      const c = W.config;
      h = `<div class="ed"><h3>Contacto</h3><div class="g">${fld("WhatsApp (solo números, con 56)", "config.whatsapp", c.whatsapp, "tel")}${fld("Correo", "config.email", c.email, "email")}</div>
      ${fld("Dirección", "config.direccion", c.direccion)}
      <label>Horario de atención<textarea data-p="config.atencion" rows="3">${esc(c.atencion)}</textarea></label></div>
      <div class="ed"><h3>Días cerrados</h3><p class="note">Estos días no se pueden reservar salas.</p><div class="chk">${ORDEN.map(d => `<label><input type="checkbox" data-closed="${d}" ${W.cerrado.includes(d) ? "checked" : ""}>${DIAS[d]}</label>`).join("")}</div></div>`;
    }
    if (tab === "diseno") {
      const z = W.diseno, c = z.colores, f = z.fuentes;
      const col = (k, lab) => `<label>${lab}<input type="color" data-p="diseno.colores.${k}" value="${esc(c[k])}"></label>`;
      const fsel = (k, lab) => `<label>${lab}<select data-p="diseno.fuentes.${k}">${FONTS.map(n => `<option ${n === f[k] ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
      const img = (k, lab, hint) => `<div class="ed"><h3>${lab}</h3><p class="note">${hint}</p><div class="imgp">${safeImg(z[k]) ? `<img src="${esc(z[k])}" alt="">` : '<span class="note">Sin imagen: se usa la ilustración original.</span>'}
        <label class="btn ghost" style="cursor:pointer">Subir imagen<input type="file" accept="image/*" data-img="${k}" hidden></label>${z[k] ? `<button type="button" class="del" data-noimg="${k}">Quitar</button>` : ""}</div></div>`;
      const orden = [...z.orden.filter(id => SECCIONES.some(s => s[0] === id)), ...SECCIONES.map(s => s[0]).filter(id => !z.orden.includes(id))];
      h = `<p class="note">Los cambios se ven en "Vista previa" antes de guardar. Deja un texto vacío para ocultarlo.</p>
      <div class="actions" style="justify-content:flex-start;margin-bottom:14px"><button type="button" id="preview">Vista previa</button><button type="button" class="ghost" id="resetDesign">Volver al diseño original</button></div>
      <div class="ed"><h3>Colores</h3><div class="g">${col("principal", "Principal (menú, portada, contacto)")}${col("acento", "Acento (botones)")}${col("detalle", "Detalle")}${col("fondo", "Fondo")}${col("suave", "Fondo suave (bandas, etiquetas)")}</div></div>
      <div class="ed"><h3>Tipografías</h3><div class="g">${fsel("titulos", "Títulos")}${fsel("texto", "Texto")}</div></div>
      ${img("portada", "Imagen de portada", "Reemplaza la ilustración del cerro. Ideal horizontal, como una foto del espacio.")}
      ${img("logo", "Logo", "Se muestra junto al nombre en el menú.")}
      <div class="ed"><h3>Secciones</h3><p class="note">Ordénalas con las flechas y elige cuáles se muestran.</p><div class="secs">${orden.map((id, i) => `<div class="sec"><strong>${esc(SECCIONES.find(s => s[0] === id)[1])}</strong>
        <label style="flex-direction:row;display:flex;align-items:center;gap:6px;font-weight:400"><input type="checkbox" data-show="${id}" ${z.ocultas.includes(id) ? "" : "checked"} style="width:18px;height:18px;min-height:auto">Mostrar</label>
        <button type="button" data-mv="${i}|-1" ${i ? "" : "disabled"} aria-label="Subir">↑</button><button type="button" data-mv="${i}|1" ${i < orden.length - 1 ? "" : "disabled"} aria-label="Bajar">↓</button></div>`).join("")}</div></div>
      <div class="ed"><h3>Textos</h3>${TEXTOS.map(([k, lab]) => `<label>${esc(lab)}<textarea data-p="diseno.textos.${k}" rows="${(z.textos[k] || "").length > 60 ? 3 : 1}">${esc(z.textos[k] ?? "")}</textarea></label>`).join("")}</div>`;
    }
    if (tab === "cursos") {
      h = '<p class="note">"Inscritos fuera de la web" suma a las inscripciones hechas en la web para calcular los cupos que quedan.</p>' + W.cursos.map((c, i) => `<div class="ed"><div class="hd"><h3>${esc(c.nombre || "Curso nuevo")}</h3><button type="button" class="del" data-del="cursos.${i}">Eliminar</button></div>
      <div class="g">${fld("Nombre", `cursos.${i}.nombre`, c.nombre)}${fld("Categoría", `cursos.${i}.cat`, c.cat, "text", 'list="catlist"')}${fld("Profesor/a", `cursos.${i}.prof`, c.prof)}</div>
      <div class="chk">${ORDEN.map(d => `<label><input type="checkbox" data-day="${i}:${d}" ${(c.dias || []).includes(d) ? "checked" : ""}>${DIAS[d]}</label>`).join("")}</div>
      <div class="g">${fld("Hora de inicio", `cursos.${i}.h`, c.h, "time")}${fld("Duración", `cursos.${i}.dur`, c.dur)}${fld("Precio mensual", `cursos.${i}.precio`, c.precio, "number", 'min="0" step="1000"')}${fld("Cupos", `cursos.${i}.cupos`, c.cupos, "number", 'min="0"')}${fld("Inscritos fuera de la web", `cursos.${i}.inscritos`, c.inscritos, "number", 'min="0"')}
      <label>Color<select data-p="cursos.${i}.c">${Object.entries(COLORS).map(([x, n]) => `<option value="${x}" ${x === c.c ? "selected" : ""}>${n}</option>`).join("")}</select></label></div></div>`).join("")
        + `<datalist id="catlist">${[...new Set(W.cursos.map(c => c.cat))].map(c => `<option value="${esc(c)}">`).join("")}</datalist><button type="button" id="addCurso">Agregar curso</button>`;
    }
    if (tab === "salas") {
      h = W.salas.map((s, i) => `<div class="ed"><div class="hd"><h3>${esc(s.nombre || "Sala nueva")}</h3><button type="button" class="del" data-del="salas.${i}">Eliminar</button></div>
      <div class="g">${fld("Nombre", `salas.${i}.nombre`, s.nombre)}${fld("Precio por bloque", `salas.${i}.precio`, s.precio, "number", 'min="0" step="1000"')}
      <label>Ilustración<select data-p="salas.${i}.icon">${Object.keys(ICON).map(k => `<option value="${k}" ${k === s.icon ? "selected" : ""}>${ICONN[k]}</option>`).join("")}</select></label></div>
      <label>Descripción<textarea data-p="salas.${i}.desc" rows="2">${esc(s.desc)}</textarea></label></div>`).join("")
        + `<button type="button" id="addSala">Agregar sala</button><h3 style="margin-top:28px">Bloques de arriendo</h3>`
        + W.bloques.map((b, i) => `<div class="ed"><div class="g">${fld("Nombre", `bloques.${i}.nombre`, b.nombre)}${fld("Horario", `bloques.${i}.h`, b.h)}</div></div>`).join("");
    }
    if (tab === "fechas") {
      if (!W.salas.some(s => s.id === asala)) asala = W.salas[0]?.id;
      const first = (aview.getDay() + 6) % 7, n = new Date(aview.getFullYear(), aview.getMonth() + 1, 0).getDate();
      let cells = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map(x => `<span class="pad" style="text-align:center;font-size:13px;color:var(--soft)">${x}</span>`).join("") + '<span class="pad"></span>'.repeat(first);
      for (let i = 1; i <= n; i++) {
        const d = new Date(aview.getFullYear(), aview.getMonth(), i), k = key(d), off = d < today || W.cerrado.includes(d.getDay()), t = (W.ocupado[k] && W.ocupado[k][asala]) || [];
        const res = RES.filter(r => r.fecha === k && r.sala_id === asala && r.estado !== "cancelada");
        cells += `<div class="c ${off ? "off" : ""} ${d < today ? "past" : ""}"><b>${i} <span class="note" style="font-weight:400">${DIAS[d.getDay()].slice(0, 3)}</span></b>${off ? `<span class="note">${d < today ? "Pasado" : "Cerrado"}</span>` : W.bloques.map(b => {
          const r = res.find(x => x.bloque === b.id);
          return r ? `<span class="res" title="${esc(r.nombre)}">${esc(b.nombre)}: ${esc(r.nombre.split(" ")[0])}${r.estado === "pendiente" ? " (pend.)" : ""}</span>`
            : `<button type="button" class="${t.includes(b.id) ? "on" : ""}" data-occ="${k}|${esc(b.id)}" aria-pressed="${t.includes(b.id)}">${esc(b.nombre)}</button>`
        }).join("")}</div>`;
      }
      h = `<div class="ed"><p class="note">Los bloques en ciruela son reservas hechas en la web. Toca un bloque libre (verde) para bloquearlo a mano (arcilla), por ejemplo una reserva que llegó por teléfono. Luego guarda.</p>
      <div class="chk">${W.salas.map(s => `<label><input type="radio" name="asala" data-asala="${esc(s.id)}" ${s.id === asala ? "checked" : ""}>${esc(s.nombre)}</label>`).join("")}</div>
      <div class="calhead"><button type="button" id="aprev" aria-label="Mes anterior">‹</button><h3>${cap(aview.toLocaleDateString("es-CL", { month: "long", year: "numeric" }))}</h3><button type="button" id="anext" aria-label="Mes siguiente">›</button></div>
      <div class="occ">${cells}</div></div>`;
    }
    if (tab === "inscripciones") {
      h = INS.length ? '<div class="list">' + INS.map(r => `<div class="item"><div><strong>${esc(r.nombre)}</strong> · ${esc(r.curso_nombre || r.curso_id)}${r.lista_espera ? '<span class="pill">Lista de espera</span>' : ""}<div class="who">${esc(r.email)} · ${esc(r.telefono)} · ${when(r.created_at)}</div>${r.comentario ? `<div class="who">${esc(r.comentario)}</div>` : ""}</div>${estadoSel("inscripciones", r)}</div>`).join("") + "</div>"
        : '<p class="note">Todavía no hay inscripciones.</p>';
    }
    if (tab === "reservas") {
      h = RES.length ? '<div class="list">' + RES.map(r => `<div class="item"><div><strong>${esc(r.sala_nombre || r.sala_id)}</strong> · ${esc(fmtDay(new Date(r.fecha + "T00:00")))} · ${esc(r.bloque_nombre || r.bloque)}<div class="who">${esc(r.nombre)} · ${esc(r.email)} · ${esc(r.telefono)}${r.personas ? " · " + esc(r.personas) + " personas" : ""}${r.actividad ? " · " + esc(r.actividad) : ""}</div>${r.comentario ? `<div class="who">${esc(r.comentario)}</div>` : ""}</div>${estadoSel("reservas", r)}</div>`).join("") + "</div>"
        : '<p class="note">Todavía no hay reservas.</p>';
    }
    $("apane").innerHTML = h;
  };

  // Reduce una imagen a un ancho máximo y la devuelve como data URL
  const shrink = (file, max) => new Promise((ok, fail) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / img.width), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(max < 500 ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", .82)) };
    img.onerror = () => { URL.revokeObjectURL(url); fail() }; img.src = url;
  });
  const setPath = (p, val) => { const k = p.split("."); let o = W; for (let i = 0; i < k.length - 1; i++) o = o[k[i]]; const last = k[k.length - 1]; o[last] = typeof o[last] === "number" ? (Number(val) || 0) : val };
  $("atabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (!b) return; tab = b.dataset.tab; drawTabs(); drawPane() });
  $("apane").addEventListener("input", e => {
    const t = e.target;
    if (t.dataset.estado) return;
    if (t.dataset.p) { setPath(t.dataset.p, t.value); mark(); if (t.dataset.p.startsWith("diseno.colores")) applyDesign(W.diseno); return }
    if (t.dataset.closed) { const d = +t.dataset.closed; W.cerrado = t.checked ? [...new Set([...W.cerrado, d])] : W.cerrado.filter(x => x !== d); mark(); return }
    if (t.dataset.day) { const [i, d] = t.dataset.day.split(":").map(Number), c = W.cursos[i]; c.dias = t.checked ? [...new Set([...(c.dias || []), d])].sort() : (c.dias || []).filter(x => x !== d); mark(); return }
    if (t.dataset.asala) { asala = t.dataset.asala; drawPane(); return }
    if (t.dataset.show) { const id = t.dataset.show, z = W.diseno; z.ocultas = t.checked ? z.ocultas.filter(x => x !== id) : [...new Set([...z.ocultas, id])]; mark(); return }
  });
  $("apane").addEventListener("change", async e => {
    const t = e.target;
    if (t.dataset.p && t.tagName === "SELECT") { setPath(t.dataset.p, t.value); mark(); return }
    if (t.dataset.img) { const file = t.files && t.files[0]; if (!file) return; setStatus("Procesando imagen…");
      try { W.diseno[t.dataset.img] = await shrink(file, t.dataset.img === "logo" ? 240 : 1600); mark(); drawPane() } catch { setStatus("No se pudo leer esa imagen.") } return }
    if (t.dataset.estado) {
      const [tbl, id] = t.dataset.estado.split("|"), list = tbl === "reservas" ? RES : INS, r = list.find(x => x.id === id), prev = r.estado;
      t.disabled = true;
      const { error } = await sb.from(tbl).update({ estado: t.value }).eq("id", id);
      t.disabled = false;
      if (error) { t.value = prev; setStatus(error.code === "23505" ? "Ese bloque ya tiene otra reserva activa." : "No se pudo cambiar el estado."); return }
      r.estado = t.value; setStatus("Estado actualizado."); drawTabs();
    }
  });
  $("apane").addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.noimg) { W.diseno[t.dataset.noimg] = ""; mark(); drawPane(); return }
    if (t.dataset.mv) { const [i, dir] = t.dataset.mv.split("|").map(Number), z = W.diseno, o = [...z.orden.filter(id => SECCIONES.some(s => s[0] === id)), ...SECCIONES.map(s => s[0]).filter(id => !z.orden.includes(id))]; [o[i], o[i + dir]] = [o[i + dir], o[i]]; z.orden = o; mark(); drawPane(); return }
    if (t.id === "resetDesign") { W.diseno = clone(DESIGN); applyDesign(W.diseno); mark(); drawPane(); return }
    if (t.id === "preview") { try { localStorage.setItem("mq_preview", JSON.stringify(W)); window.open("./?vista-previa", "_blank") } catch { setStatus("La vista previa no está disponible: la imagen puede ser muy grande.") } return }
    if (t.dataset.del) { const [a, i] = t.dataset.del.split("."); W[a].splice(+i, 1); mark(); drawPane(); return }
    if (t.id === "addCurso") { W.cursos.push({ id: "c" + Date.now().toString(36), nombre: "", cat: "", prof: "", dias: [], h: "18:00", dur: "60 min", precio: 0, cupos: 10, inscritos: 0, c: "#c4552d" }); mark(); drawPane(); return }
    if (t.id === "addSala") { W.salas.push({ id: "s" + Date.now().toString(36), nombre: "", desc: "", precio: 0, icon: "move" }); mark(); drawPane(); return }
    if (t.id === "aprev") { aview = new Date(aview.getFullYear(), aview.getMonth() - 1, 1); drawPane(); return }
    if (t.id === "anext") { aview = new Date(aview.getFullYear(), aview.getMonth() + 1, 1); drawPane(); return }
    if (t.dataset.occ) {
      const [k, b] = t.dataset.occ.split("|"), day = W.ocupado[k] = W.ocupado[k] || {}, arr = day[asala] || [];
      day[asala] = arr.includes(b) ? arr.filter(x => x !== b) : [...arr, b];
      if (!day[asala].length) delete day[asala]; if (!Object.keys(day).length) delete W.ocupado[k];
      mark(); drawPane();
    }
  });
  $("aundo").addEventListener("click", () => { W = clone(D); applyDesign(W.diseno); dirty = false; setStatus("Cambios descartados."); drawPane() });
  $("asave").addEventListener("click", async () => {
    if (saving) return; saving = true; $("asave").disabled = true; setStatus("Guardando…");
    W.cursos.forEach(c => { c.nombre = c.nombre || "Curso sin nombre"; c.cat = c.cat || "Otros" }); W.salas.forEach(s => s.nombre = s.nombre || "Sala sin nombre");
    const limit = key(new Date(today.getTime() - 30 * 864e5));
    for (const k of Object.keys(W.ocupado)) if (k < limit) delete W.ocupado[k];
    const { error } = await sb.from("contenido").upsert({ id: 1, data: W, updated_at: new Date().toISOString() });
    saving = false; $("asave").disabled = false;
    if (error) { setStatus("No se pudo guardar: " + error.message); return }
    D = clone(W); dirty = false; setStatus("Guardado. La web ya muestra los cambios."); drawPane();
  });
  addEventListener("beforeunload", e => { if (dirty) e.preventDefault() });

  const loadAll = async () => {
    setStatus("Cargando…");
    try {
      D = await api.content(); W = clone(D); applyDesign(D.diseno);
      const [a, b] = await Promise.all([
        sb.from("inscripciones").select("*").order("created_at", { ascending: false }).limit(500),
        sb.from("reservas").select("*").gte("fecha", key(new Date(today.getTime() - 60 * 864e5))).order("fecha").limit(1000),
      ]);
      if (a.error || b.error) throw a.error || b.error;
      INS = a.data; RES = b.data;
      setStatus("Al día.");
    } catch (err) { setStatus("No se pudieron cargar los datos: " + (err.message || err)) }
    drawTabs(); drawPane();
  };

  const show = async session => {
    if (!session) { $("loginBox").hidden = false; $("panel").hidden = true; return }
    const { data: ok } = await sb.rpc("es_admin");
    if (!ok) { $("lmsg").textContent = "Este correo no tiene permiso de administrador."; await sb.auth.signOut(); return }
    $("loginBox").hidden = true; $("panel").hidden = false; loadAll();
  };
  $("lf").addEventListener("submit", async e => {
    e.preventDefault(); $("lbtn").disabled = true; $("lmsg").textContent = "";
    const { data, error } = await sb.auth.signInWithPassword({ email: $("lemail").value.trim(), password: $("lpass").value });
    $("lbtn").disabled = false;
    if (error) { $("lmsg").textContent = "Correo o contraseña incorrectos."; return }
    show(data.session);
  });
  $("logout").addEventListener("click", async () => { await sb.auth.signOut(); show(null) });
  sb.auth.getSession().then(({ data }) => show(data.session));
})();
