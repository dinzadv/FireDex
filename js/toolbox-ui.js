/* FireDex · ToolBox a pantalla completa: lista de herramientas a la izquierda, ficha con banner,
   "By FireDex Team", documentacion y boton Abrir/Open a la derecha. Movil: lista -> ficha. */
(function () {
  "use strict";
  var LAST_KEY = "fd_toolbox_last";
  var ORDER = ["textures", "blocks", "hud", "mobs", "structures", "imgjson", "models", "manifest", "snippets", "uuid", "jsonfmt", "colors"];
  var overlay = null, selected = null, keyHandler = null;

  function lang() { return window.FD_I18N && FD_I18N.get && FD_I18N.get() === "es" ? "es" : "en"; }
  function tx(en, es) { return lang() === "es" ? es : en; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function url(p) { return window.FD_URL ? FD_URL(p) : "../" + p; }
  function meta(id) { var m = (window.FD_TOOLBOX_META || {})[id]; return m ? { banner: m.banner, d: m[lang()] || m.en } : null; }
  function tools() {
    var list = (typeof TOOLBOX_TOOLS !== "undefined" ? TOOLBOX_TOOLS : []).slice();
    list.sort(function (a, b) { var x = ORDER.indexOf(a.id), y = ORDER.indexOf(b.id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    return list;
  }
  function nameOf(t) { var m = meta(t.id); return m && m.d.name || t.name; }
  function sumOf(t) { var m = meta(t.id); return m && m.d.sum || t.desc; }
  function isBeta(t) { var m = meta(t.id); return !!(t.beta || (m && m.d.beta)); }
  function ico(n) { return (window.FD_LINE && FD_LINE.ICONS[n]) || ""; }

  function close() {
    if (!overlay) return;
    overlay.classList.add("out");
    var o = overlay; overlay = null;
    document.removeEventListener("keydown", keyHandler, true);
    document.body.classList.remove("tbx-lock");
    setTimeout(function () { o.remove(); }, 160);
  }

  function section(title, items, ordered) {
    if (!items || !items.length) return "";
    var tag = ordered ? "ol" : "ul";
    return '<section class="tbx-sec"><h3>' + esc(title) + "</h3><" + tag + ">" + items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</" + tag + "></section>";
  }

  var ACCENT = {"textures": "#c075f0", "blocks": "#c8a06a", "hud": "#6cc4e8", "mobs": "#52c25a", "structures": "#3fc0b0", "models": "#ff8f3f", "uuid": "#a07cf2", "jsonfmt": "#f0a24a", "colors": "#ee7aa0", "snippets": "#5bb6ff", "manifest": "#ffc233", "imgjson": "#ff7f9e"};
  function renderDetail(t) {
    var m = meta(t.id), d = (m && m.d) || {};
    var acc = ACCENT[t.id] || "#4c8dff";
    var banner = m && m.banner ? '<img src="' + esc(url(m.banner)) + '" alt="" draggable="false">' : "";
    var main = overlay.querySelector("#tbxDetail");
    main.innerHTML =
      '<div class="tbx-scroll" style="--acc:' + acc + '">' +
        '<div class="tbx-hero"><figure class="tbx-banner">' + banner + '</figure><div class="tbx-cover">' + t.icon + "</div></div>" +
        '<div class="tbx-body">' +
        '<div class="tbx-head"><div class="tbx-title"><h2>' + esc(nameOf(t)) + "</h2>" + (isBeta(t) ? '<span class="tbx-beta">BETA</span>' : "") + "</div>" +
        '<div class="tbx-by"><span>By</span><img class="tbx-by-logo" src="' + esc(url("img/logo-192.png")) + '" alt=""><span>FireDex Team</span><i class="tbx-ver" title="' + tx("Verified", "Verificado") + '">' + ico("verified") + "</i></div></div>" +
        '<p class="tbx-lead">' + esc(sumOf(t)) + "</p>" +
        '<div class="tbx-actions"><button type="button" class="tbx-open" id="tbxOpen">' + tx("Open", "Abrir") + "</button></div>" +
        section(tx("What it does", "Qué hace"), d.what, false) +
        section(tx("How to use it", "Cómo se usa"), d.steps, true) +
        section(tx("Tips", "Consejos"), d.tips, false) +
      "</div></div>" +
      '<div class="tbx-sticky"><button type="button" class="tbx-open" id="tbxOpen2">' + tx("Open", "Abrir") + " · " + esc(nameOf(t)) + "</button></div>";
    var go = function () { openTool(t); };
    main.querySelector("#tbxOpen").onclick = go;
    main.querySelector("#tbxOpen2").onclick = go;
    main.querySelector(".tbx-scroll").scrollTop = 0;
  }

  function openTool(t) {
    try { localStorage.setItem(LAST_KEY, t.id); } catch (e) { }
    var fn = t.onOpen;
    close();
    if (typeof fn === "function") setTimeout(fn, 30);
  }

  function select(id, showDetail) {
    var list = tools();
    var t = list.filter(function (x) { return x.id === id; })[0] || list[0];
    if (!t) return;
    selected = t.id;
    overlay.querySelectorAll(".tbx-item").forEach(function (b) {
      var on = b.dataset.id === t.id;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderDetail(t);
    if (showDetail) overlay.dataset.view = "detail";
  }

  function renderList(q) {
    var box = overlay.querySelector("#tbxList");
    q = (q || "").trim().toLowerCase();
    var html = tools().filter(function (t) {
      return !q || (nameOf(t) + " " + sumOf(t)).toLowerCase().indexOf(q) >= 0;
    }).map(function (t) {
      return '<button type="button" class="tbx-item' + (t.id === selected ? " on" : "") + '" data-id="' + esc(t.id) + '" role="option">' +
        '<span class="tbx-item-ico">' + t.icon + "</span>" +
        '<span class="tbx-item-tx"><b>' + esc(nameOf(t)) + (isBeta(t) ? '<em class="tbx-beta">BETA</em>' : "") + "</b><small>" + esc(sumOf(t)) + "</small></span>" +
        '<span class="tbx-item-go">' + ico("chevron") + "</span></button>";
    }).join("");
    box.innerHTML = html || '<div class="tbx-none">' + tx("No tools match your search.", "Ninguna herramienta coincide con tu búsqueda.") + "</div>";
  }

  function show(openId) {
    if (overlay) close();
    var logo = url("img/logo.png");
    overlay = document.createElement("div");
    overlay.className = "tbx-screen";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "ToolBox");
    overlay.dataset.view = "list";
    overlay.innerHTML =
      '<aside class="tbx-side">' +
        '<div class="tbx-side-head">' +
          '<img class="tbx-logo" src="' + esc(logo) + '" alt="FireDex">' +
          '<div class="tbx-brand"><b>ToolBox</b><small>' + tx("Tools for your addon", "Herramientas para tu addon") + "</small></div>" +
          '<button type="button" class="tbx-x" id="tbxClose" aria-label="' + tx("Close", "Cerrar") + '">' + ico("close") + "</button>" +
        "</div>" +
        '<div class="tbx-search"><span>' + ico("find") + '</span><input id="tbxQ" type="search" autocomplete="off" spellcheck="false" placeholder="' + tx("Search tools…", "Buscar herramientas…") + '"></div>' +
        '<div class="tbx-list" id="tbxList" role="listbox"></div>' +
      "</aside>" +
      '<section class="tbx-main">' +
        '<div class="tbx-mhead"><button type="button" class="tbx-mback" id="tbxBackList">' + ico("back") + "<span>" + tx("Tools", "Herramientas") + '</span></button><button type="button" class="tbx-x" id="tbxClose2" aria-label="' + tx("Close", "Cerrar") + '">' + ico("close") + "</button></div>" +
        '<div class="tbx-detail" id="tbxDetail"></div>' +
      "</section>";
    document.body.appendChild(overlay);
    document.body.classList.add("tbx-lock");

    var last = null;
    try { last = localStorage.getItem(LAST_KEY); } catch (e) { }
    selected = openId || last || (tools()[0] && tools()[0].id);
    renderList("");
    select(selected, false);

    overlay.querySelector("#tbxClose").onclick = close;
    overlay.querySelector("#tbxClose2").onclick = close;
    overlay.querySelector("#tbxBackList").onclick = function () { overlay.dataset.view = "list"; };
    overlay.querySelector("#tbxQ").addEventListener("input", function (e) { renderList(e.target.value); });
    overlay.querySelector("#tbxList").addEventListener("click", function (e) {
      var b = e.target.closest(".tbx-item");
      if (b) select(b.dataset.id, true);
    });
    keyHandler = function (e) {
      if (!overlay) return;
      if (e.key === "Escape") {
        e.preventDefault(); e.stopPropagation();
        if (overlay.dataset.view === "detail" && window.innerWidth <= 860) overlay.dataset.view = "list"; else close();
      } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && document.activeElement && document.activeElement.id !== "tbxQ" || (e.key === "ArrowDown" || e.key === "ArrowUp") && document.activeElement && document.activeElement.id === "tbxQ") {
        var items = Array.prototype.slice.call(overlay.querySelectorAll(".tbx-item"));
        if (!items.length) return;
        var i = items.findIndex(function (b) { return b.dataset.id === selected; });
        i = Math.max(0, Math.min(items.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
        e.preventDefault();
        select(items[i].dataset.id, false);
        items[i].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter" && document.activeElement && document.activeElement.id === "tbxQ") {
        var t = tools().filter(function (x) { return x.id === selected; })[0];
        if (t) openTool(t);
      }
    };
    document.addEventListener("keydown", keyHandler, true);
  }

  window.showToolboxModal = function () { show(); };
  window.FD_TOOLBOX = { open: show, close: close };
  if (window.FD_I18N) FD_I18N.add([["Open", "Abrir"], ["ToolBox", "ToolBox"]]);
})();
/* enlace «edit/#toolbox» desde la portada */
(function () {
  if (location.hash !== "#toolbox") return;
  var n = 0, iv = setInterval(function () {
    if (typeof state !== "undefined" && state && state.root && typeof TOOLBOX_TOOLS !== "undefined" && TOOLBOX_TOOLS.length > 6) {
      clearInterval(iv);
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { }
      window.showToolboxModal();
    } else if (++n > 80) clearInterval(iv);
  }, 150);
})();
