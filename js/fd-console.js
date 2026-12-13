(function () {
  var KEY = "fd_console_state";
  var MAX = 600;
  var entries = [];
  var st = { open: false, min: false, tab: "console", filter: "all" };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  var el = null, listEl = null, inputEl = null, hist = [], hi = 0;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function hhmm(t) { var d = new Date(t); return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()); }

  function add(sev, msg, src) {
    entries.push({ ts: Date.now(), sev: sev, msg: String(msg), src: src || "editor" });
    if (entries.length > MAX) entries.splice(0, entries.length - MAX);
    if (st.open && st.tab === "console") render();
    badge();
  }

  function logEntries() {
    var r = window.FD_CHECK && FD_CHECK.last;
    return r ? r.entries.filter(function (e) { return e.sev === "error" || e.sev === "warn"; }) : [];
  }

  function badge() {
    var b = document.getElementById("termBtn");
    if (!b) return;
    var n = entries.filter(function (e) { return e.sev === "error"; }).length;
    b.classList.toggle("has", n > 0);
  }

  function build() {
    if (el) return;
    el = document.createElement("div");
    el.className = "ed-console";
    el.id = "consoleEl";
    el.hidden = true;
    el.innerHTML =
      '<div class="cn-head">' +
        '<div class="cn-tabs">' +
          '<button type="button" data-tab="console">Consola</button>' +
          '<button type="button" data-tab="log">Registro <b id="cnLogN"></b></button>' +
        '</div>' +
        '<div class="cn-filter" id="cnFilter">' +
          '<button type="button" data-f="all">Todo</button><button type="button" data-f="error">Errores</button><button type="button" data-f="warn">Avisos</button>' +
        '</div>' +
        '<div class="cn-act">' +
          '<button type="button" id="cnClear" title="Limpiar" aria-label="Limpiar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>' +
          '<button type="button" id="cnMin" title="Minimizar" aria-label="Minimizar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>' +
          '<button type="button" id="cnClose" title="Cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '</div>' +
      '</div>' +
      '<div class="cn-body"><div class="cn-list" id="cnList"></div>' +
      '<div class="cn-in" id="cnInRow"><span>&gt;_</span><input id="cnIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="help"></div></div>';
    var status = document.getElementById("statusEl");
    status.parentNode.insertBefore(el, status);
    listEl = el.querySelector("#cnList");
    inputEl = el.querySelector("#cnIn");
    el.querySelector(".cn-tabs").onclick = function (e) {
      var b = e.target.closest("[data-tab]");
      if (!b) return;
      st.tab = b.dataset.tab;
      save();
      render();
    };
    el.querySelector("#cnFilter").onclick = function (e) {
      var b = e.target.closest("[data-f]");
      if (!b) return;
      st.filter = b.dataset.f;
      save();
      render();
    };
    el.querySelector("#cnClear").onclick = function () {
      if (st.tab === "console") entries = [];
      render();
      badge();
    };
    el.querySelector("#cnMin").onclick = function () { st.min = !st.min; save(); render(); relayout(); };
    el.querySelector("#cnClose").onclick = close;
    el.querySelector(".cn-head").addEventListener("dblclick", function (e) {
      if (e.target.closest("button")) return;
      st.min = !st.min; save(); render(); relayout();
    });
    inputEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var v = inputEl.value.trim();
        inputEl.value = "";
        if (v) { hist.push(v); hi = hist.length; run(v); }
      } else if (e.key === "ArrowUp") {
        if (hi > 0) inputEl.value = hist[--hi] || "";
        e.preventDefault();
      } else if (e.key === "ArrowDown") {
        hi = Math.min(hist.length, hi + 1);
        inputEl.value = hist[hi] || "";
        e.preventDefault();
      }
    });
    listEl.addEventListener("click", function (e) {
      var it = e.target.closest("[data-id]");
      if (!it || !it.dataset.id) return;
      if (typeof openFile === "function") {
        openFile(it.dataset.id);
        var from = +it.dataset.from || 0, to = +it.dataset.to || from + 1;
        setTimeout(function () { if (typeof goTo === "function") goTo(from, to); }, 60);
      }
    });
  }

  function run(cmd) {
    add("cmd", cmd, "input");
    var p = cmd.split(/\s+/), c = p[0].toLowerCase();
    if (c === "help" || c === "?") {
      add("info", "Comandos: help · clear · check · errors · warnings · open <ruta> · files", "console");
    } else if (c === "clear" || c === "cls") {
      entries = [];
      render();
    } else if (c === "check") {
      var r = window.FD_CHECK && FD_CHECK.run();
      if (r) add(r.counts.error ? "error" : "ok", r.counts.error + " errores, " + r.counts.warn + " avisos", "check");
      else add("warn", "No hay proyecto cargado", "check");
    } else if (c === "errors" || c === "warnings") {
      var want = c === "errors" ? "error" : "warn";
      var l = logEntries().filter(function (e) { return e.sev === want; });
      if (!l.length) add("ok", "Sin " + (want === "error" ? "errores" : "avisos"), "check");
      l.slice(0, 40).forEach(function (e) { add(e.sev, e.path + ":" + e.line + " " + e.msg, "check"); });
    } else if (c === "files") {
      var n = 0;
      (function walk(x) { (x.children || []).forEach(function (k) { if (k.type === "file") n++; else walk(k); }); })(state.root);
      add("info", n + " archivos en el proyecto", "console");
    } else if (c === "open") {
      var path = cmd.slice(5).trim().toLowerCase(), found = null;
      (function walk(x, pre) { (x.children || []).forEach(function (k) { var pp = pre + "/" + k.name; if (k.type === "file") { if (!found && pp.toLowerCase().slice(1).indexOf(path) >= 0) found = k; } else walk(k, pp); }); })(state.root, "");
      if (found && typeof openFile === "function") { openFile(found.id); add("ok", "Abierto " + found.name, "console"); }
      else add("warn", "No se encontró: " + path, "console");
    } else {
      add("warn", "Comando desconocido: " + c + " (escribe help)", "console");
    }
  }

  function render() {
    if (!el) return;
    el.hidden = !st.open;
    el.classList.toggle("min", !!st.min);
    el.querySelectorAll("[data-tab]").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === st.tab); });
    el.querySelectorAll("[data-f]").forEach(function (b) { b.classList.toggle("on", b.dataset.f === st.filter); });
    el.querySelector("#cnFilter").style.display = st.tab === "log" ? "" : "none";
    el.querySelector("#cnInRow").style.display = st.tab === "console" ? "" : "none";
    var le = logEntries(), n = el.querySelector("#cnLogN");
    n.textContent = le.length ? le.length : "";
    var b = document.getElementById("termBtn");
    if (b) b.classList.toggle("on", st.open);
    if (!st.open || st.min) return;
    var html = "";
    if (st.tab === "console") {
      if (!entries.length) html = '<div class="cn-empty">Consola de FireDex. Escribe <b>help</b> para ver los comandos.</div>';
      html += entries.map(function (e) {
        return '<div class="cn-l ' + e.sev + '"><i>' + hhmm(e.ts) + '</i><span>' + (e.sev === "cmd" ? "&gt; " : "") + esc(e.msg) + '</span></div>';
      }).join("");
    } else {
      var l = le.filter(function (e) { return st.filter === "all" || e.sev === st.filter; });
      if (!l.length) html = '<div class="cn-empty">Sin entradas en el registro del proyecto.</div>';
      html += l.slice(0, 300).map(function (e) {
        return '<div class="cn-l ' + e.sev + ' go" data-id="' + esc(e.id || "") + '" data-from="' + e.from + '" data-to="' + e.to + '"><i>' + esc(e.timestamp ? e.timestamp.replace(/[\[\]]/g, "").slice(-8) : "") + '</i><span>[' + esc(e.area) + '] ' + esc(e.msg) + '<small>' + esc(e.path) + ':' + e.line + '</small></span></div>';
      }).join("");
    }
    var atEnd = listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 30;
    listEl.innerHTML = html;
    if (st.tab === "console" && atEnd) listEl.scrollTop = listEl.scrollHeight;
  }

  function relayout() { if (typeof layoutEditor === "function") layoutEditor(); }

  function open(tab) {
    build();
    if (tab) st.tab = tab;
    st.open = true;
    st.min = false;
    save();
    render();
    relayout();
  }
  function close() {
    st.open = false;
    save();
    render();
    relayout();
  }
  function toggle() { st.open ? close() : open(); }

  window.addEventListener("error", function (e) {
    if (e.target && e.target !== window) return;
    var m = e.message || "";
    if (!m || /ResizeObserver/.test(m)) return;
    add("error", m + (e.filename ? " (" + e.filename.split("/").pop() + ":" + e.lineno + ")" : ""), "runtime");
  });
  window.addEventListener("unhandledrejection", function (e) {
    var r = e.reason;
    add("error", r && (r.message || r.stack) || String(r), "runtime");
  });

  window.FD_CONSOLE = {
    log: function (m, s) { add("log", m, s); },
    info: function (m, s) { add("info", m, s); },
    ok: function (m, s) { add("ok", m, s); },
    warn: function (m, s) { add("warn", m, s); },
    error: function (m, s) { add("error", m, s); },
    clear: function () { entries = []; render(); badge(); },
    open: open, close: close, toggle: toggle, render: render,
    get entries() { return entries; },
    get isOpen() { return st.open; }
  };

  function init() {
    if (!document.getElementById("statusEl")) return;
    build();
    if (window.FD_CHECK) FD_CHECK.onChange(function (r, changed) {
      if (changed) add(r.counts.error ? "error" : r.counts.warn ? "warn" : "ok", "Content Log: " + r.counts.error + " errores, " + r.counts.warn + " avisos", "check");
      else if (st.open) render();
    });
    add("info", "Consola lista", "console");
    render();
    relayout();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 0); });
  else setTimeout(init, 0);
})();
