/* FireDex · Inicio v1.4.6 */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var ic = function (n) { return '<img src="img/home/' + n + '.svg" alt="">'; };

  var NAV = [["inicio", "Inicio", "home"], ["comandos", "Comandos", "commands"], ["guia", "Guía", "guide"], ["docs", "Documentación", "docs"]];
  var SHORT = { docs: "Docs" };
  var LEGAL = [
    ["ai", "IA y políticas de uso", "ai/", "ai", "Cómo funciona FireCode AI, qué datos envía y reglas de uso."],
    ["terms", "Términos y condiciones", "terms/", "terms", "Condiciones de uso del servicio."],
    ["privacy", "Política de privacidad", "privacy/", "shield", "Cómo tratamos la información."],
    ["cookies", "Política de cookies", "cookies/", "cookie", "Cookies y almacenamiento local."],
    ["legal", "Aviso legal", "legal/", "legal", "Titularidad, marcas y licencias."]
  ];
  var TITLES = { inicio: "Inicio", comandos: "Comandos", guia: "Guía", docs: "Documentación", legal: "Documentación" };

  if (window.FD_I18N && FD_I18N.add) FD_I18N.add([
    ["Add-Ons", "Add-Ons"], ["Your projects", "Tus proyectos"], ["View all", "Ver todos"], ["Guide", "Guía"], ["Commands", "Comandos"], ["Documentation", "Documentación"],
    ["Create addons for Minecraft Bedrock", "Crea addons para Minecraft Bedrock"],
    ["Code editor, content checker and FireCode AI, all in your browser.", "Editor de código, revisor de contenido y FireCode AI, todo en tu navegador."],
    ["Create new project", "Crear nuevo proyecto"], ["The editor opens with your addon ready.", "Se abrirá el editor con tu addon listo."],
    ["Upload addon", "Subir addon"], ["Learn and look things up", "Aprende y consulta"],
    ["FireDex guide", "Guía de FireDex"], ["Addon structure and best practices.", "Estructura de un addon y buenas prácticas."],
    ["30+ with syntax and examples.", "Más de 30 con sintaxis y ejemplo."], ["AI and policies", "IA y políticas"], ["How we use AI and what data it sends.", "Cómo usamos la IA y qué datos envía."],
    ["Your projects are stored only in this browser. FireDex is independent and not affiliated with Mojang or Microsoft.", "Tus proyectos se guardan solo en este navegador. FireDex es independiente y no está afiliado a Mojang ni a Microsoft."],
    ["Everything you need to use FireDex with confidence: guides, AI and policies.", "Todo lo que necesitas saber para usar FireDex con tranquilidad: guías, IA y políticas."],
    ["New", "Nuevo"], ["Upload", "Subir"], ["Search add-on…", "Buscar add-on…"], ["Profile", "Perfil"], ["Guest", "Invitado"], ["You are not signed in yet", "Aún no has iniciado sesión"],
    ["Sign in", "Iniciar sesión"], ["Create account", "Crear cuenta"],
    ["Accounts are not available yet. Meanwhile your projects are stored only in this browser and you do not need to sign up.", "Las cuentas todavía no están disponibles. Mientras tanto, tus proyectos se guardan solo en este navegador y no necesitas registrarte."],
    ["Preferences", "Preferencias"], ["Language", "Idioma"], ["Cookies and data", "Cookies y datos"], ["Your projects live in this browser.", "Tus proyectos viven en este navegador."],
    ["Notice", "Aviso"], ["Delete", "Borrar"], ["Privacy", "Privacidad"], ["Terms", "Términos"], ["Legal notice", "Aviso legal"], ["Cookies", "Cookies"],
    ["AI and usage policies", "IA y políticas de uso"], ["How FireCode AI works, what data it sends and the rules of use.", "Cómo funciona FireCode AI, qué datos envía y reglas de uso."],
    ["Terms and conditions", "Términos y condiciones"], ["Terms of use of the service.", "Condiciones de uso del servicio."],
    ["Privacy policy", "Política de privacidad"], ["How we handle information.", "Cómo tratamos la información."],
    ["Cookie policy", "Política de cookies"], ["Cookies and local storage.", "Cookies y almacenamiento local."],
    ["Ownership, trademarks and licences.", "Titularidad, marcas y licencias."],
    ["Home", "Inicio"], ["Close", "Cerrar"], ["No projects yet", "Aún no tienes proyectos"], ["Tap to create the first one", "Toca para crear el primero"],
    ["FireDex v1.4.6 · independent, not affiliated with Mojang or Microsoft", "FireDex v1.4.6 · independiente, no afiliado a Mojang ni a Microsoft"],
    ["Version", "Versión"]
  ]);

  /* ---------- navegación ---------- */
  function renderNav() {
    $("#h2Nav").innerHTML = NAV.map(function (n) { return '<button type="button" class="h2-nv" data-go="' + n[0] + '" data-nav="' + n[0] + '">' + ic(n[2]) + "<span>" + n[1] + "</span></button>"; }).join("");
    $("#h2Bottom").innerHTML = NAV.map(function (n) { return '<button type="button" data-go="' + n[0] + '" data-nav="' + n[0] + '">' + ic(n[2]) + "<span>" + (SHORT[n[0]] || n[1]) + "</span></button>"; }).join("");
    $("#docsGrid").innerHTML =
      '<button type="button" class="h2-tile" data-go="guia">' + ic("guide") + "<b>Guía de FireDex</b><small>Estructura de un addon y buenas prácticas.</small></button>" +
      '<button type="button" class="h2-tile" data-go="comandos">' + ic("commands") + "<b>Comandos</b><small>Más de 30 con sintaxis y ejemplo.</small></button>" +
      LEGAL.map(function (l) { return '<button type="button" class="h2-tile" data-go="legal-' + l[0] + '">' + ic(l[3]) + "<b>" + l[1] + "</b><small>" + l[4] + "</small></button>"; }).join("");
  }
  function parse() {
    var h = location.hash.replace(/^#/, ""), i = h.indexOf("-");
    var v = i < 0 ? h : h.slice(0, i), s = i < 0 ? "" : h.slice(i + 1);
    if (v === "tools" || v === "crear" || !TITLES[v]) v = "inicio";
    if (v === "legal" && !LEGAL.some(function (l) { return l[0] === s; })) s = "ai";
    return { v: v, s: s, raw: h };
  }
  function frame(v, src) {
    var box = $('.h2-view[data-v="' + v + '"]'), f = $("iframe", box);
    if (!f) { f = document.createElement("iframe"); f.setAttribute("title", TITLES[v]); box.appendChild(f); }
    if (f.getAttribute("data-src") !== src) { f.setAttribute("data-src", src); f.src = src; }
  }
  function legalTabs(s) {
    var box = $('.h2-view[data-v="legal"]'), bar = $(".h2-subtabs", box);
    if (!bar) { bar = document.createElement("div"); bar.className = "h2-subtabs"; box.insertBefore(bar, box.firstChild); }
    bar.innerHTML = LEGAL.map(function (l) { return '<button type="button" data-go="legal-' + l[0] + '" class="' + (l[0] === s ? "on" : "") + '">' + ic(l[3]) + "<span>" + l[1] + "</span></button>"; }).join("");
  }
  function render() {
    var st = parse(), nav = st.v === "legal" ? "docs" : st.v;
    $$("[data-nav]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-nav") === nav); });
    $$(".h2-view").forEach(function (s) { s.classList.toggle("on", s.getAttribute("data-v") === st.v); });
    if (st.v === "comandos") frame("comandos", "commands/?embed=1");
    if (st.v === "guia") frame("guia", "guide/?embed=1" + (st.s ? "#" + st.s : ""));
    if (st.v === "legal") { legalTabs(st.s); frame("legal", LEGAL.filter(function (l) { return l[0] === st.s; })[0][2] + "?embed=1"); }
    document.title = (st.v === "inicio" ? "Inicio" : TITLES[st.v]) + " · FireDex";
    if (st.raw === "crear") { history.replaceState(null, "", "#inicio"); openSheet(); }
  }
  document.addEventListener("click", function (e) {
    var g = e.target.closest("[data-go]");
    if (g) {
      e.preventDefault(); closeAll();
      var to = "#" + g.getAttribute("data-go");
      if (location.hash === to) render(); else location.hash = to;
    }
  });
  window.addEventListener("hashchange", render);

  /* ---------- hoja de Add-Ons ---------- */
  var sheet = $("#addonsSheet"), psheet = $("#profileSheet");
  function openSheet() { sheet.hidden = false; document.body.classList.add("h2-lock"); setTimeout(function () { var q = $("#sheetQ"); q && !matchMedia("(pointer:coarse)").matches && q.focus(); }, 60); }
  function closeSheet() { sheet.hidden = true; document.body.classList.remove("h2-lock"); }
  function openProfile() { psheet.hidden = false; document.body.classList.add("h2-lock"); syncLang(); $("#acctMsg").hidden = true; }
  function closeProfile() { psheet.hidden = true; document.body.classList.remove("h2-lock"); }
  function closeAll() { closeSheet(); closeProfile(); }
  $("#addonsBox").addEventListener("click", openSheet);
  $("#sheetClose").addEventListener("click", closeSheet);
  $("#profileClose").addEventListener("click", closeProfile);
  Array.prototype.forEach.call(document.querySelectorAll(".js-profile"), function (b) { b.addEventListener("click", openProfile); });
  [sheet, psheet].forEach(function (b) { b.addEventListener("pointerdown", function (e) { if (e.target === b) closeAll(); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });
  $("#sheetNew").addEventListener("click", function () { closeSheet(); $("#createBtn").click(); });
  $("#sheetUp").addEventListener("click", function () { closeSheet(); $("#uploadCard").click(); });
  $("#sheetQ").addEventListener("input", function () {
    var v = this.value.trim().toLowerCase();
    $$("#projectsArea .project-card").forEach(function (c) {
      var n = (c.querySelector(".project-name") || {}).textContent || "";
      c.style.display = !v || n.toLowerCase().indexOf(v) >= 0 ? "" : "none";
    });
  });

  /* vista previa en el recuadro */
  async function preview() {
    var list = [];
    try { list = (await getProjectsIndex()).sort(function (a, b) { return b.updatedAt - a.updatedAt; }); } catch (e) { }
    var box = $("#boxList"), cnt = $("#boxCount"), foot = $("#boxFoot");
    if (!list.length) {
      cnt.textContent = "Tus proyectos";
      box.innerHTML = '<span class="h2-empty">Aún no tienes proyectos</span>';
      foot.textContent = "Toca para crear el primero";
      return;
    }
    cnt.textContent = list.length + (list.length === 1 ? " proyecto" : " proyectos");
    foot.textContent = list.length > 3 ? "Ver todos (" + list.length + ")" : "Ver todos";
    box.innerHTML = list.slice(0, 3).map(function (p) {
      return '<span class="h2-row"><img class="th" src="' + esc(p.cover || "img/logo.png") + '" alt=""><span class="nm">' + esc(p.name) + '</span><span class="ag">' + esc(typeof fdAgo === "function" ? fdAgo(p.updatedAt) : "") + "</span></span>";
    }).join("");
  }
  document.addEventListener("fd:projects", preview);
  preview();

  /* ---------- perfil ---------- */
  function lang() { return window.FD_I18N ? FD_I18N.get() : "es"; }
  function syncLang() { $$("[data-l]", psheet).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-l") === lang()); }); }
  psheet.addEventListener("click", function (e) {
    var l = e.target.closest("[data-l]");
    if (l) { window.FD_I18N && FD_I18N.set(l.getAttribute("data-l")); syncLang(); return; }
    if (e.target.closest("[data-acct]")) { $("#acctMsg").hidden = false; return; }
    if (e.target.closest("[data-fd-cookie]")) closeProfile();
  });

  /* ---------- versión ---------- */
  var vc = $("#versionCard");
  vc.addEventListener("click", function (e) { e.stopImmediatePropagation(); });
  renderNav(); render();
})();
