// Web pública: muestra el contenido y recibe inscripciones y reservas.
(function () {
  const { DEFAULTS, applyDesign, clone, esc, clp, DIAS, ORDEN, safeColor, key, today, fmtDay, diasTxt, hnum, ICON, api } = window.MQ;
  const $ = i => document.getElementById(i);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  let D = clone(DEFAULTS), TAKEN = {}, COUNTS = {};
  let cat = "Todos", sala = null, view = new Date(today.getFullYear(), today.getMonth(), 1), selDay = null, selBlock = null;

  const taken = (k, s) => [...((D.ocupado[k] && D.ocupado[k][s]) || []), ...((TAKEN[k] && TAKEN[k][s]) || [])];
  const status = d => { if (d < today || D.cerrado.includes(d.getDay())) return "full"; const t = new Set(taken(key(d), sala)).size; return t >= D.bloques.length ? "full" : t ? "part" : "free" };
  const used = c => (Number(c.inscritos) || 0) + (COUNTS[c.id] || 0);

  const drawFilters = () => {
    const cats = ["Todos", ...new Set(D.cursos.map(c => c.cat))]; if (!cats.includes(cat)) cat = "Todos";
    $("filters").innerHTML = cats.map(c => `<button aria-pressed="${c === cat}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  };
  const drawCursos = () => {
    $("cursosList").innerHTML = D.cursos.filter(c => cat === "Todos" || c.cat === cat).map(c => {
      const u = used(c), left = c.cupos - u, full = left <= 0;
      return `<article class="curso"><span class="tag" style="color:${safeColor(c.c)}">${esc(c.cat)}</span><h3>${esc(c.nombre)}</h3>
      <div class="meta"><span>${esc(diasTxt(c))} · ${esc(c.h)} · ${esc(c.dur)}</span><span>${esc(c.prof)}</span></div>
      <div class="cupos">${full ? "Sin cupos, puedes quedar en lista de espera" : esc(left) + " cupos disponibles de " + esc(c.cupos)}<div class="bar"><i style="width:${Math.min(100, (u / c.cupos * 100) || 0)}%"></i></div></div>
      <div class="foot"><span class="price">${clp(c.precio)}<small style="font-size:14px;font-weight:400;color:var(--soft)"> /mes</small></span><button data-curso="${esc(c.id)}">${full ? "Lista de espera" : "Inscribirme"}</button></div></article>`
    }).join("") || '<p class="cupos">Pronto publicaremos nuevos cursos.</p>';
  };
  const drawWeek = () => {
    $("week").innerHTML = ORDEN.map(d => {
      const cl = D.cursos.filter(c => (c.dias || []).includes(d)).sort((a, b) => hnum(a.h) - hnum(b.h));
      return `<div class="day"><h3>${DIAS[d]}</h3>${cl.length ? cl.map(c => `<button class="slot" data-curso="${esc(c.id)}" style="--c:${safeColor(c.c)};width:100%;text-align:left;display:block;color:var(--ink);font-weight:400;min-height:44px;border-radius:10px"><b>${esc(c.h)} · ${esc(c.dur)}</b>${esc(c.nombre)}</button>`).join("") : '<div class="empty">Sin clases</div>'}</div>`
    }).join("");
  };
  const drawOpts = () => $("opts").innerHTML = D.salas.map(s => `<button class="opt" aria-pressed="${s.id === sala}" data-sala="${esc(s.id)}"><div><strong>${esc(s.nombre)}</strong><span>${esc(s.desc)}</span></div><span class="pr">${clp(s.precio)}<br><span>por bloque</span></span></button>`).join("");
  const drawCal = () => {
    $("mlabel").textContent = cap(view.toLocaleDateString("es-CL", { month: "long", year: "numeric" }));
    $("prev").disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
    const first = (view.getDay() + 6) % 7, n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let h = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map(x => `<span class="dn">${x}</span>`).join("") + "<span></span>".repeat(first);
    for (let i = 1; i <= n; i++) {
      const d = new Date(view.getFullYear(), view.getMonth(), i), st = status(d), k = key(d);
      h += `<button class="${st}" data-day="${k}" ${st === "full" ? "disabled" : ""} aria-pressed="${selDay === k}" aria-label="${fmtDay(d)}">${i}</button>`;
    }
    $("grid").innerHTML = h;
  };
  const drawBlocks = () => {
    if (!selDay) { $("blockArea").innerHTML = '<p class="cupos" style="margin-top:14px">Elige un día para ver los bloques libres.</p>'; return }
    const t = taken(selDay, sala), d = new Date(selDay + "T00:00");
    $("blockArea").innerHTML = `<h3 style="margin-top:16px;font-size:17px">${esc(fmtDay(d))}</h3><div class="blocks">${D.bloques.map(b => `<button data-block="${esc(b.id)}" ${t.includes(b.id) ? "disabled" : ""} aria-pressed="${selBlock === b.id}">${esc(b.nombre)} · ${esc(b.h)}</button>`).join("")}</div><div style="margin-top:14px"><button id="reservar" ${selBlock ? "" : "disabled"}>Solicitar reserva</button></div>`;
  };
  const render = () => {
    applyDesign(D.diseno);
    if (!D.salas.some(s => s.id === sala)) sala = D.salas[0]?.id ?? null;
    if (selDay && status(new Date(selDay + "T00:00")) === "full") { selDay = null; selBlock = null }
    if (selDay && selBlock && taken(selDay, sala).includes(selBlock)) selBlock = null;
    $("dir").textContent = D.config.direccion;
    $("contact").innerHTML = "WhatsApp: +" + esc(D.config.whatsapp) + "<br>" + esc(D.config.email) + '<br><a href="https://www.instagram.com/espacio_manquehua/">Instagram @espacio_manquehua</a>';
    $("hours").textContent = D.config.atencion; $("hours").style.whiteSpace = "pre-line";
    $("facts").innerHTML = [[D.cursos.length, "cursos"], [D.salas.length, "espacios en arriendo"], [new Set(D.cursos.flatMap(c => c.dias || [])).size, "días con clases"]].map(([n, t]) => `<div><strong>${n}</strong>${t}</div>`).join("");
    $("salas").innerHTML = D.salas.map(s => `<div class="sala">${ICON[s.icon] || ICON.move}<h3>${esc(s.nombre)}</h3><p>${esc(s.desc)}</p></div>`).join("");
    drawFilters(); drawCursos(); drawWeek(); drawOpts(); drawCal(); drawBlocks();
  };

  $("filters").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; cat = b.dataset.cat; drawFilters(); drawCursos() });
  $("opts").addEventListener("click", e => { const b = e.target.closest("[data-sala]"); if (!b) return; sala = b.dataset.sala; selBlock = null; if (selDay && status(new Date(selDay + "T00:00")) === "full") selDay = null; drawOpts(); drawCal(); drawBlocks() });
  $("prev").addEventListener("click", () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawCal() });
  $("next").addEventListener("click", () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawCal() });
  $("grid").addEventListener("click", e => { const b = e.target.closest("[data-day]"); if (!b) return; selDay = b.dataset.day; selBlock = null; drawCal(); drawBlocks() });
  $("blockArea").addEventListener("click", e => { const b = e.target.closest("[data-block]"); if (b) { selBlock = b.dataset.block; drawBlocks(); return } if (e.target.id === "reservar") openRent() });

  /* formulario */
  const dlg = $("dlg"); let ctx = null;
  const open = c => {
    ctx = c; $("ftitle").textContent = c.title; $("fsum").innerHTML = c.sum; $("rentFields").style.display = c.type === "rent" ? "" : "none";
    $("f").style.display = ""; $("done").classList.remove("on"); $("fsend").disabled = false; $("fsend").textContent = "Enviar solicitud";
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-curso]"); if (!b) return; const c = D.cursos.find(x => x.id === b.dataset.curso); if (!c) return;
    const full = c.cupos - used(c) <= 0;
    open({ type: "curso", title: full ? "Lista de espera" : "Inscripción", full, item: c, sum: `<strong>${esc(c.nombre)}</strong><br>${esc(diasTxt(c))} · ${esc(c.h)} · ${clp(c.precio)} al mes` });
  });
  const openRent = () => {
    const s = D.salas.find(x => x.id === sala), b = D.bloques.find(x => x.id === selBlock), d = new Date(selDay + "T00:00"); if (!s || !b) return;
    open({ type: "rent", title: "Reserva de sala", item: s, block: b, day: d, dayKey: selDay, sum: `<strong>${esc(s.nombre)}</strong><br>${esc(fmtDay(d, 1))} · ${esc(b.nombre)} (${esc(b.h)}) · ${clp(s.precio)}` });
  };
  $("fcancel").addEventListener("click", () => dlg.close());
  $("close").addEventListener("click", () => dlg.close());

  // Vista previa desde el panel (cambios sin guardar)
  const preview = () => { if (!/vista-previa/.test(location.search)) return null; try { const p = JSON.parse(localStorage.getItem("mq_preview")); if (!p) return null; const c = { ...clone(DEFAULTS), ...p }; c.diseno = { ...DEFAULTS.diseno, ...(p.diseno || {}) }; return c } catch { return null } };
  const refresh = async () => {
    const [d, t, c] = await Promise.all([api.content(), api.taken(), api.counts()]);
    D = preview() || d; TAKEN = t; COUNTS = c; render();
  };

  $("f").addEventListener("submit", async e => {
    e.preventDefault();
    const v = i => $(i).value.trim();
    let m = ctx.type === "curso"
      ? `Hola Espacio Manquehua, quiero ${ctx.full ? "quedar en lista de espera de" : "inscribirme en"} ${ctx.item.nombre} (${diasTxt(ctx.item)} ${ctx.item.h}).`
      : `Hola Espacio Manquehua, quiero reservar ${ctx.item.nombre} el ${fmtDay(ctx.day, 1)}, bloque ${ctx.block.nombre} (${ctx.block.h}). Personas: ${v("fpeople")}. Actividad: ${v("fkind")}.`;
    m += `\nNombre: ${v("fname")}\nCorreo: ${v("fmail")}\nTeléfono: ${v("fphone")}` + (v("fnote") ? `\nComentario: ${v("fnote")}` : "");

    if (api.online) {
      $("fsend").disabled = true; $("fsend").textContent = "Enviando…";
      try {
        const base = { nombre: v("fname"), email: v("fmail"), telefono: v("fphone"), comentario: v("fnote") || null };
        if (ctx.type === "curso") await api.inscribir({ ...base, curso_id: ctx.item.id, curso_nombre: ctx.item.nombre, lista_espera: !!ctx.full });
        else await api.reservar({ ...base, sala_id: ctx.item.id, sala_nombre: ctx.item.nombre, fecha: ctx.dayKey, bloque: ctx.block.id, bloque_nombre: ctx.block.nombre, personas: Number(v("fpeople")) || null, actividad: v("fkind") });
        $("dtitle").textContent = "¡Solicitud recibida!";
        $("dtext").textContent = ctx.type === "curso"
          ? "Te contactaremos para confirmar tu cupo y enviarte los datos de pago. Si quieres, avísanos también por WhatsApp."
          : "El bloque queda apartado mientras confirmamos tu reserva. Te contactaremos con los datos de pago. Si quieres, avísanos también por WhatsApp.";
        if (ctx.type === "rent") { selBlock = null; refresh().catch(() => {}) }
      } catch (err) {
        $("fsend").disabled = false; $("fsend").textContent = "Enviar solicitud";
        if (err && err.code === "23505") {
          alertBox("Ese bloque se acaba de reservar. Cierra esta ventana y elige otro horario.");
          $("fsend").disabled = true; selBlock = null; refresh().catch(() => {}); return;
        }
        alertBox("No pudimos enviar la solicitud. Inténtalo de nuevo o escríbenos por WhatsApp.");
        return;
      }
    } else {
      $("dtitle").textContent = "Solicitud lista";
      $("dtext").textContent = "Envíala por WhatsApp para confirmar tu cupo. Te responderemos con los datos de pago.";
    }
    $("msg").value = m;
    $("wa").href = "https://wa.me/" + String(D.config.whatsapp).replace(/\D/g, "") + "?text=" + encodeURIComponent(m);
    $("mailAlt").textContent = "También puedes escribir a " + D.config.email + ".";
    $("f").style.display = "none"; $("done").classList.add("on"); $("f").reset();
  });
  const alertBox = t => { let p = $("ferr"); if (!p) { p = document.createElement("p"); p.id = "ferr"; p.style.cssText = "color:var(--clay);font-weight:600;margin:0"; $("fsum").after(p) } p.textContent = t };
  dlg.addEventListener("close", () => { const p = $("ferr"); if (p) p.remove() });
  $("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("msg").value); $("copy").textContent = "Copiado" } catch { $("msg").select() } });

  D = preview() || D;
  if (preview()) { const b = document.createElement("div"); b.textContent = "Vista previa: estos cambios aún no están guardados."; b.style.cssText = "position:fixed;bottom:12px;left:50%;transform:translateX(-50%);background:#1c1218;color:#fff;padding:10px 16px;border-radius:99px;z-index:9;font-size:14px"; document.body.appendChild(b) }
  render();
  if (api.online) refresh().catch(err => console.warn("No se pudieron cargar los datos", err));
})();
