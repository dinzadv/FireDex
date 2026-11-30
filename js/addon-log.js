

(function () {
  "use strict";
  if (!window.FD_CHECK) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h11M4 12h8M4 18h6"/><path d="m15 16 2.2 2.2L22 13.5"/></svg>';
  const toast = (m) => { if (typeof showToast === "function") showToast(m); };
  let filter = "all", open = false, showCL = false, lastSig = null;

  function badge(res) {
    const b = $("#logBtn .lg-badge");
    if (!b) return;
    const n = res.counts.error + res.counts.warn;
    b.hidden = !n;
    b.textContent = n > 99 ? "99+" : n;
    b.className = "lg-badge " + (res.counts.error ? "e" : "w");
  }

  function mount() {
    const foot = $(".ed-side-foot");
    if (!foot || $("#logBtn")) return;
    const b = document.createElement("button");
    b.className = "ed-foot-btn";
    b.id = "logBtn";
    b.type = "button";
    b.innerHTML = "<span>" + ICON + "</span><small>Registro</small><i class=\"lg-badge\" hidden></i>";
    foot.insertBefore(b, $("#settingsBtn") || null);
    b.addEventListener("click", openLog);
  }

  function row(d, i) {
    const msg = d.msg.replace(/^\[[^\]]+\]\s*/, "");
    return '<button class="lg-it sev-' + d.sev + '" data-i="' + i + '" type="button"><span class="lg-dot"></span><span class="lg-tx"><b>' + esc(msg) + "</b><small>" + esc(d.path) + " · línea " + d.line + " · " + esc(d.cat) + "</small></span></button>";
  }

  function renderLog() {
    const root = $("#lgRoot");
    if (!root) return;
    const res = FD_CHECK.last || FD_CHECK.run();
    if (!res) return;
    const all = res.all;
    const list = all.filter((d) => filter === "all" || filter === d.sev || filter === d.cat);
    const chip = (id, label, n, cls) => '<button class="lg-chip ' + (cls || "") + (filter === id ? " on" : "") + '" data-f="' + esc(id) + '" type="button">' + esc(label) + (n != null ? " <em>" + n + "</em>" : "") + "</button>";
    let chips = chip("all", "Todo", all.length) + chip("error", "Errores", res.counts.error, "e") + chip("warn", "Avisos", res.counts.warn, "w");
    FD_CHECK.CATS.forEach((c) => { if (res.cats[c]) chips += chip(c, c, res.cats[c]); });
    $("#lgChips", root).innerHTML = chips;
    $("#lgSum", root).innerHTML = res.counts.error || res.counts.warn ? '<span class="e">' + res.counts.error + " errores</span><span class=\"w\">" + res.counts.warn + " avisos</span>" : '<span class="ok">Sin problemas</span>';
    $("#lgList", root).innerHTML = list.length ? list.map((d) => row(d, all.indexOf(d))).join("") : '<div class="lg-empty">' + (all.length ? "Nada en este filtro." : "No se detectó ningún problema.<br><small>Se revisan identificadores BP↔RP, texturas, entidades, dependencias, componentes, versiones y modelos.</small>") + "</div>";
    const v = FD_CHECK.vanilla;
    $("#lgSrc", root).textContent = v === "ready" ? "Comparado con los datos oficiales de Mojang." : v === "loading" ? "Cargando datos oficiales de Mojang…" : "Sin datos de Mojang (sin conexión): lo referido a recursos de Minecraft se marca en amarillo.";
    $("#lgClBox", root).hidden = !showCL;
  }

  function goto(d) {
    closeModal();
    open = false;
    openFile(d.id);
    setTimeout(() => { if (typeof goTo === "function") goTo(d.from, d.to, true); }, 80);
  }

  function openLog() {
    open = true;
    showModal('<div class="modal lg-modal" id="lgRoot"><div class="lg-head"><div><h3>Registro del proyecto</h3><div class="lg-sum" id="lgSum"></div></div><button class="lg-x" id="lgX" type="button" aria-label="Cerrar">&#10005;</button></div>' +
      '<div class="lg-chips" id="lgChips"></div><div class="lg-list" id="lgList"></div>' +
      '<div class="lg-cl" id="lgClBox" hidden><p>Minecraft no tiene una API que un navegador pueda consultar en vivo: el propio juego escribe sus errores en el <b>Content Log</b>. Actívalo en <i>Ajustes → Creador → Content Log GUI / Archivo</i>, abre tu mundo y pega aquí el texto (o carga el archivo ContentLog.txt). Marco cada error en su archivo.</p><textarea id="lgText" spellcheck="false" placeholder="[Json][error]-entities/robot.json | ..."></textarea><div class="lg-row"><label class="lg-btn">Cargar archivo<input type="file" id="lgFile" accept=".txt,.log,text/plain" hidden></label><button class="lg-btn" id="lgClear" type="button">Quitar los del juego</button><button class="lg-btn pri" id="lgGo" type="button">Analizar</button></div></div>' +
      '<div class="lg-foot"><span id="lgSrc"></span><button class="lg-btn" id="lgCL" type="button">Content Log del juego</button><button class="lg-btn pri" id="lgRe" type="button">Comprobar de nuevo</button></div></div>', (el) => {
      el.addEventListener("click", (e) => {
        const f = e.target.closest("[data-f]");
        if (f) { filter = f.dataset.f; renderLog(); return; }
        const it = e.target.closest(".lg-it");
        if (it) { goto(FD_CHECK.last.all[+it.dataset.i]); return; }
        if (e.target.closest("#lgX")) { closeModal(); open = false; }
      });
      $("#lgRe", el).onclick = () => { FD_CHECK.run(); renderLog(); toast("Proyecto comprobado"); };
      $("#lgCL", el).onclick = () => { showCL = !showCL; renderLog(); };
      $("#lgClear", el).onclick = () => { FD_CHECK.clearContentLog(); setTimeout(renderLog, 300); };
      $("#lgFile", el).onchange = (e) => { const f = e.target.files[0]; if (f) f.text().then((t) => { $("#lgText", el).value = t; }); };
      $("#lgGo", el).onclick = () => {
        const n = FD_CHECK.importContentLog($("#lgText", el).value, state.root);
        FD_CHECK.run();
        renderLog();
        toast(n ? n + " mensajes del juego asignados a tus archivos" : "No encontré mensajes [error]/[warning] que coincidan con tus archivos");
      };
      renderLog();
    });
  }

  FD_CHECK.onChange((res) => {
    badge(res);
    if (res.sig !== lastSig) {
      lastSig = res.sig;
      if (typeof renderTree === "function" && typeof state !== "undefined" && state && state.root && $("#treeEl")) renderTree();
    }
    if (open && $("#lgRoot")) renderLog(); else open = false;
  });

  let tries = 0;
  const iv = setInterval(() => {
    if (typeof state !== "undefined" && state && state.root) { clearInterval(iv); mount(); FD_CHECK.run(); }
    else if (++tries > 120) clearInterval(iv);
  }, 150);
  window.FD_LOG = { open: openLog };
})();
