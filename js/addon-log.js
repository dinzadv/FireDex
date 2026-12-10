/* FireDex · Panel «Content Log» (1:1 con Minecraft Bedrock) + Live Log en tiempo real.
   Formato exacto: {YYYY-MM-DD HH:MM:SS}[{Área}][{nivel}]-{mensaje}
   Niveles: verbose (0) < inform (1) < warning (2) < error (3)
   Archivo rotativo: ContentLog_<N>.txt */
(function () {
  "use strict";
  if (!window.FD_CHECK) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h11M4 12h8M4 18h6"/><path d="m15 16 2.2 2.2L22 13.5"/></svg>';
  const toast = (m) => { if (typeof showToast === "function") showToast(m); };
  const STATE_KEY = "fd_console_state", HEIGHT_KEY = "fd_console_h";
  const L = () => (window.FD_I18N && FD_I18N.get && FD_I18N.get() === "es" ? "es" : "en");
  const TX = (en, es) => (L() === "es" ? es : en);
  const IC = (n) => (window.FD_LINE && FD_LINE.ICONS[n]) || "";
  let filter = "all", open = false, lastSig = null, cleared = false, lastErr = -1;
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let cState = rd(STATE_KEY, "min");
  if (cState !== "open" && cState !== "min" && cState !== "closed") cState = "min";

  /* closed = oculta · min = solo barra con contadores · open = consola completa */
  function setState(st, silent) {
    cState = st;
    if (!silent) wr(STATE_KEY, st);
    const d = $("#lgDock");
    if (d) {
      d.hidden = st === "closed";
      d.dataset.state = st;
      const mb = $("#lgDockMin", d);
      if (mb) {
        mb.innerHTML = st === "open" ? IC("minus") : IC("up");
        mb.title = st === "open" ? TX("Minimize", "Minimizar") : TX("Expand", "Expandir");
      }
    }
    document.body.classList.toggle("lg-console-open", st === "open");
    if (st !== "closed") renderDock();
    updateMore();
  }
  function applyHeight() {
    const h = Math.max(120, Math.min(+rd(HEIGHT_KEY, 240) || 240, Math.round(window.innerHeight * 0.7)));
    const d = $("#lgDock");
    if (d) d.style.setProperty("--lg-h", h + "px");
  }
  function updateMore() {
    const b = $("#moreBtn");
    if (!b) return;
    const res = FD_CHECK.last;
    b.classList.toggle("has-logs", !!(res && res.counts && res.counts.error && cState === "closed"));
  }
  window.FD_CONSOLE = {
    get state() { return cState; },
    open: () => setState("open"),
    close: () => setState("closed"),
    minimize: () => setState("min"),
    toggle: () => setState(cState === "open" ? "closed" : "open")
  };

  function badge(res) {
    const d = $("#lgDock");
    if (!d) return;
    const n = res.counts.error;
    d.classList.toggle("has-err", !!n);
    if (lastErr >= 0 && n > lastErr && cState !== "open") {
      d.classList.remove("flash");
      void d.offsetWidth;
      d.classList.add("flash");
    }
    lastErr = n;
    updateMore();
  }

  function mount() {
    const main = $(".ed-main");
    const status = $("#statusEl");
    if (main && status && !$("#lgDock")) {
      const dock = document.createElement("section");
      dock.id = "lgDock";
      dock.className = "lg-dock";
      dock.innerHTML =
        '<div class="lg-resize" id="lgResize" role="separator" aria-orientation="horizontal"></div>' +
        '<div class="lg-dock-bar" id="lgBar">' +
          '<span class="lg-dock-title"><span class="lg-dock-ico">' + IC("console") + '</span><b>' + TX("Console", "Consola") + '</b><i class="lg-pulse"></i></span>' +
          '<span class="lg-dock-sum" id="lgDockSum"></span>' +
          '<span class="lg-dock-sp"></span>' +
          '<select id="lgDockLvl" class="lg-dock-sel" title="content_log_gui_level">' +
            '<option value="error">error</option><option value="warning">warning</option><option value="inform">inform</option><option value="verbose">verbose</option>' +
          '</select>' +
          '<button type="button" class="lg-dock-btn lg-opt" id="lgDockClear">' + TX("Clear", "Limpiar") + '</button>' +
          '<button type="button" class="lg-dock-btn lg-opt" id="lgDockCopy">' + TX("Copy", "Copiar") + '</button>' +
          '<button type="button" class="lg-dock-btn lg-opt" id="lgDockFull">' + TX("History", "Historial") + '</button>' +
          '<button type="button" class="lg-dock-ib" id="lgDockMin"></button>' +
          '<button type="button" class="lg-dock-ib" id="lgDockClose" title="' + TX("Close console", "Cerrar consola") + '" aria-label="' + TX("Close console", "Cerrar consola") + '">' + IC("close") + '</button>' +
        '</div>' +
        '<div class="lg-dock-body" id="lgDockList"></div>';
      main.insertBefore(dock, status);

      dock.addEventListener("click", (e) => {
        const it = e.target.closest(".lg-drow");
        if (it) {
          const entry = FD_CHECK.last && FD_CHECK.last.entries[+it.dataset.i];
          if (entry && entry.id) goto(entry);
        }
      });
      $("#lgBar", dock).addEventListener("click", (e) => {
        if (e.target.closest("button,select")) return;
        setState(cState === "open" ? "min" : "open");
      });
      $("#lgDockLvl", dock).onchange = (e) => {
        FD_CHECK.setSettings({ content_log_gui_level: e.target.value });
        renderDock();
        if (open && $("#lgRoot")) renderLog();
      };
      $("#lgDockClear", dock).onclick = () => { cleared = true; renderDock(); };
      $("#lgDockCopy", dock).onclick = () => {
        const txt = FD_CHECK.exportContentLogText ? FD_CHECK.exportContentLogText((FD_CHECK.settings || {}).content_log_gui_level || "inform") : "";
        if (!txt) { toast(TX("Nothing to copy", "No hay nada que copiar")); return; }
        if (typeof copyToClipboard === "function") copyToClipboard(txt);
        else if (navigator.clipboard) navigator.clipboard.writeText(txt);
        toast(TX("Console copied", "Consola copiada"));
      };
      $("#lgDockFull", dock).onclick = openLog;
      $("#lgDockMin", dock).onclick = () => setState(cState === "open" ? "min" : "open");
      $("#lgDockClose", dock).onclick = () => setState("closed");
      // redimensionar arrastrando el borde superior
      const rz = $("#lgResize", dock);
      let sy = 0, sh = 0, drag = false;
      const mv = (e) => {
        if (!drag) return;
        const h = Math.max(120, Math.min(sh + (sy - e.clientY), Math.round(window.innerHeight * 0.7)));
        dock.style.setProperty("--lg-h", h + "px");
      };
      const up = () => {
        if (!drag) return;
        drag = false;
        document.body.classList.remove("lg-dragging");
        wr(HEIGHT_KEY, String(parseInt(dock.style.getPropertyValue("--lg-h")) || 240));
        window.removeEventListener("pointermove", mv);
        window.removeEventListener("pointerup", up);
      };
      rz.addEventListener("pointerdown", (e) => {
        if (cState !== "open") return;
        drag = true; sy = e.clientY; sh = dock.getBoundingClientRect().height - 36;
        document.body.classList.add("lg-dragging");
        e.preventDefault();
        window.addEventListener("pointermove", mv);
        window.addEventListener("pointerup", up);
      });
      applyHeight();
      setState(cState, true);
    }
    // atajo: Ctrl + ` abre/cierra la consola
    if (!window.__fdConsoleKey) {
      window.__fdConsoleKey = true;
      document.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && (e.key === "`" || e.code === "Backquote")) { e.preventDefault(); window.FD_CONSOLE.toggle(); }
      });
    }
  }

  function renderDock() {
    const dock = $("#lgDock");
    if (!dock || dock.hidden) return;
    const res = FD_CHECK.last || FD_CHECK.run();
    if (!res) return;
    const cfg = FD_CHECK.settings;
    const minRank = FD_CHECK.LEVELS[cfg.content_log_gui_level] ?? 1;
    $("#lgDockLvl", dock).value = cfg.content_log_gui_level || "inform";

    const list = cleared ? [] : (res.entries || []).filter((e) => (FD_CHECK.LEVELS[e.level] ?? 1) >= minRank);
    $("#lgDockSum", dock).innerHTML =
      (res.counts.error ? '<span class="e">' + res.counts.error + " error" + (res.counts.error > 1 ? "s" : "") + "</span>" : "") +
      (res.counts.warn ? '<span class="w">' + res.counts.warn + " warning" + (res.counts.warn > 1 ? "s" : "") + "</span>" : "") +
      (!res.counts.error && !res.counts.warn ? '<span class="ok">' + TX("No problems", "Sin problemas") + "</span>" : "");
    if (cState !== "open") return;

    const body = $("#lgDockList", dock);
    if (!list.length) {
      body.innerHTML = '<div class="lg-dock-empty">' + (cleared ? TX("Console cleared. Edit any file to see new entries.", "Consola limpia. Edita cualquier archivo para ver nuevas entradas.") : TX("No errors were found.", "No se encontraron errores.")) + "</div>";
      return;
    }
    body.innerHTML = list.slice(0, 200).map((d) => {
      const idx = res.entries.indexOf(d);
      const loc = d.id ? " <span class=\"lg-dloc\">(" + esc(d.path) + ":" + d.line + ")</span>" : "";
      return '<button type="button" class="lg-drow sev-' + esc(d.level) + (d.id ? "" : " no-file") + '" data-i="' + idx + '">' +
        '<span class="lg-dtime">' + esc(d.timestamp) + "</span>" +
        '<span class="lg-darea">[' + esc(d.area) + "]</span>" +
        '<span class="lg-dlvl lvl-' + esc(d.level) + '">[' + esc(d.level) + "]</span>" +
        '<span class="lg-dmsg">-' + esc(d.msg) + loc + "</span>" +
        "</button>";
    }).join("");
  }

  function row(d, i) {
    const loc = d.id ? esc(d.path) + ":" + d.line : "WorldSession";
    return '<button class="lg-it sev-' + esc(d.level) + (d.id ? "" : " no-file") + '" data-i="' + i + '" type="button">' +
      '<span class="lg-tx">' +
      '<span class="lg-meta">' +
      '<span class="lg-time">' + esc(d.timestamp) + "</span>" +
      '<span class="lg-tag area">[' + esc(d.area) + "]</span>" +
      '<span class="lg-tag lvl-' + esc(d.level) + '">[' + esc(d.level) + "]</span>" +
      "</span>" +
      "<b>" + esc(d.msg) + "</b>" +
      "<small>" + loc + "</small>" +
      "</span></button>";
  }

  function renderLog() {
    const root = $("#lgRoot");
    if (!root) return;
    const res = FD_CHECK.last || FD_CHECK.run();
    if (!res) return;

    const cfg = FD_CHECK.settings;
    const minRank = FD_CHECK.LEVELS[cfg.content_log_gui_level] ?? 1;
    const baseEntries = cleared ? [] : (res.entries || []).filter((e) => (FD_CHECK.LEVELS[e.level] ?? 1) >= minRank);
    const list = baseEntries.filter((e) => filter === "all" || filter === e.level || filter === e.area);

    const chip = (id, label, n, cls) => '<button class="lg-chip ' + (cls || "") + (filter === id ? " on" : "") + '" data-f="' + esc(id) + '" type="button">' + esc(label) + (n != null ? " <em>" + n + "</em>" : "") + "</button>";
    let chips = chip("all", "Todo", baseEntries.length) +
      chip("error", "error", res.counts.error, "e") +
      chip("warning", "warning", res.counts.warn, "w");
    if (minRank <= 1) chips += chip("inform", "inform", res.counts.inform || 0, "i");
    if (minRank <= 0) chips += chip("verbose", "verbose", res.counts.verbose || 0, "v");

    const areaCounts = {};
    baseEntries.forEach((e) => { areaCounts[e.area] = (areaCounts[e.area] || 0) + 1; });
    FD_CHECK.AREAS.forEach((a) => { if (areaCounts[a]) chips += chip(a, a, areaCounts[a]); });
    $("#lgChips", root).innerHTML = chips;

    const sess = res.session || {};
    $("#lgSum", root).innerHTML =
      '<span class="sess">' + esc(sess.fileName || "ContentLog_1.txt") + " · " + (sess.bpCount || 0) + " BP, " + (sess.rpCount || 0) + " RP</span>" +
      (res.counts.error ? '<span class="e">' + res.counts.error + " error</span>" : "") +
      (res.counts.warn ? '<span class="w">' + res.counts.warn + " warning</span>" : "") +
      (!res.counts.error && !res.counts.warn ? '<span class="ok">No errors were found</span>' : "");

    $("#lgList", root).innerHTML = list.length
      ? list.map((d) => row(d, res.entries.indexOf(d))).join("")
      : '<div class="lg-empty">' + (cleared ? "Historial borrado. Edita un archivo o pulsa <b>Simular entrada al mundo</b>." : "Sin entradas para el nivel/filtro actual.") + "</div>";

    const v = FD_CHECK.vanilla;
    $("#lgSrc", root).textContent = v === "ready"
      ? "bedrock-samples Mojang · ContentLogFileEndPoint"
      : v === "loading"
        ? "Cargando bedrock-samples…"
        : "ContentLogFileEndPoint (offline)";

    $("#lgLvl", root).value = cfg.content_log_gui_level || "inform";
    $("#lgLang", root).value = cfg.lang || "en";
    const fBtn = $("#lgFileBtn", root);
    fBtn.hidden = !cfg.content_log_file_enabled;
    fBtn.textContent = "Descargar " + (sess.fileName || "ContentLog_1.txt");
  }

  function goto(d) {
    if (!d || !d.id) return;
    if (open) { closeModal(); open = false; }
    openFile(d.id);
    setTimeout(() => { if (typeof goTo === "function") goTo(d.from, d.to, true); }, 80);
  }

  function downloadLogFile() {
    const cfg = FD_CHECK.settings;
    const res = FD_CHECK.last || FD_CHECK.run();
    const fname = (res && res.session && res.session.fileName) || "ContentLog_1.txt";
    const txt = FD_CHECK.exportContentLogText(cfg.content_log_gui_level || "inform");
    if (!txt) { toast("No hay entradas para exportar"); return; }
    const blob = new Blob([txt + "\n"], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(fname + " descargado");
  }

  function openLog() {
    open = true;
    showModal(
      '<div class="modal lg-modal" id="lgRoot">' +
        '<div class="lg-head">' +
          '<div><h3>Content Log History</h3><div class="lg-sum" id="lgSum"></div></div>' +
          '<div class="lg-head-actions">' +
            '<label class="lg-lvl-wrap" title="Idioma .lang"><span>.lang</span>' +
              '<select id="lgLang"><option value="en">en_US</option><option value="es">es_ES</option></select>' +
            '</label>' +
            '<label class="lg-lvl-wrap" title="content_log_gui_level"><span>Nivel</span>' +
              '<select id="lgLvl"><option value="error">Error</option><option value="warning">Warn</option><option value="inform">Info</option><option value="verbose">Verbose</option></select>' +
            '</label>' +
            '<button class="lg-x" id="lgX" type="button" aria-label="Cerrar">&#10005;</button>' +
          '</div>' +
        '</div>' +
        '<div class="lg-chips" id="lgChips"></div>' +
        '<div class="lg-list" id="lgList"></div>' +
        '<div class="lg-foot">' +
          '<span id="lgSrc"></span>' +
          '<button class="lg-btn" id="lgClear" type="button">Clear</button>' +
          '<button class="lg-btn" id="lgFileBtn" type="button">Descargar ContentLog_1.txt</button>' +
          '<button class="lg-btn pri" id="lgSim" type="button">Simular entrada al mundo</button>' +
        '</div>' +
      '</div>',
      (el) => {
        el.addEventListener("click", (e) => {
          const f = e.target.closest("[data-f]");
          if (f) { filter = f.dataset.f; renderLog(); return; }
          const it = e.target.closest(".lg-it");
          if (it) {
            const entry = FD_CHECK.last && FD_CHECK.last.entries[+it.dataset.i];
            if (entry && entry.id) goto(entry);
            return;
          }
          if (e.target.closest("#lgX")) { closeModal(); open = false; }
        });
        $("#lgLvl", el).onchange = (e) => {
          FD_CHECK.setSettings({ content_log_gui_level: e.target.value });
          renderLog();
          renderDock();
        };
        $("#lgLang", el).onchange = (e) => {
          FD_CHECK.setSettings({ lang: e.target.value });
          FD_CHECK.run();
          renderLog();
          renderDock();
        };
        $("#lgClear", el).onclick = () => {
          cleared = true;
          renderLog();
          renderDock();
          toast("Content logs cleared");
        };
        $("#lgFileBtn", el).onclick = downloadLogFile;
        $("#lgSim", el).onclick = () => {
          cleared = false;
          const res = FD_CHECK.simulateWorld();
          renderLog();
          renderDock();
          if (res) toast(res.session.fileName + ": " + res.counts.error + " error, " + res.counts.warn + " warning");
        };
        renderLog();
      }
    );
  }

  FD_CHECK.onChange((res, changed) => {
    if (changed) cleared = false;
    badge(res);
    if (res.sig !== lastSig) {
      lastSig = res.sig;
      if (typeof renderTree === "function" && typeof state !== "undefined" && state && state.root && $("#treeEl")) renderTree();
    }
    renderDock();
    if (open && $("#lgRoot")) renderLog(); else open = false;
  });

  let tries = 0;
  const iv = setInterval(() => {
    if (typeof state !== "undefined" && state && state.root) { clearInterval(iv); mount(); FD_CHECK.run(); }
    else if (++tries > 120) clearInterval(iv);
  }, 150);
  window.FD_LOG = { open: openLog, toggleLive: () => window.FD_CONSOLE.toggle() };
  if (window.FD_I18N) FD_I18N.add([["Open Console", "Abrir Consola"], ["Close Console", "Cerrar Consola"]]);
})();
