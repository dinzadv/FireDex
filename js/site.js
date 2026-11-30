(function () {
  "use strict";
  var ITEMS = ["diamond_sword", "netherite_sword", "netherite_pickaxe", "golden_apple", "enchanted_golden_apple", "elytra", "totem_of_undying", "ender_pearl", "command_block", "structure_block", "barrier", "light_block", "tnt", "shield", "bow", "arrow", "trident", "firework_rocket", "spawn_egg", "diamond_block", "netherite_ingot"];
  var MOBS = ["zombie", "creeper", "skeleton", "villager", "iron_golem", "allay", "warden", "wither", "ender_dragon", "pig", "cow", "horse", "armor_stand", "lightning_bolt", "tnt"];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var tr = function (s) { return window.FD_I18N ? window.FD_I18N.t(s) : s; };
  var lang = function () { return window.FD_I18N ? window.FD_I18N.get() : "es"; };

  function particles() {
    var cv = $("#particles");
    if (!cv) return;
    var g = cv.getContext("2d"), list = [];
    function init() {
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
      var n = Math.min(70, Math.floor(window.innerWidth * window.innerHeight / 24e3));
      list = [];
      for (var i = 0; i < n; i++) list.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.5 + 0.6, vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12, o: Math.random() * 0.4 + 0.1 });
    }
    function tick() {
      g.clearRect(0, 0, cv.width, cv.height);
      list.forEach(function (p) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = cv.width;
        if (p.x > cv.width) p.x = 0;
        if (p.y < 0) p.y = cv.height;
        if (p.y > cv.height) p.y = 0;
        g.beginPath();
        g.fillStyle = "rgba(133,119,248," + p.o + ")";
        g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        g.fill();
      });
      requestAnimationFrame(tick);
    }
    init(); tick();
    window.addEventListener("resize", init);
  }

  function settings() {
    if ($(".st-back")) return;
    var d = document.createElement("div");
    d.className = "st-back";
    function draw() {
      d.innerHTML = '<div class="st-modal" role="dialog" aria-label="Ajustes"><div class="st-head"><h3>Ajustes</h3><button class="st-x" type="button" data-x aria-label="Cerrar">\u2715</button></div>' +
        '<div class="st-row"><div><b>Idioma</b><small>Language</small></div><div class="st-seg"><button type="button" data-l="en" class="' + (lang() === "en" ? "on" : "") + '" data-i18n-skip>English</button><button type="button" data-l="es" class="' + (lang() === "es" ? "on" : "") + '" data-i18n-skip>Espa\u00f1ol</button></div></div>' +
        '<div class="st-row"><div><b>Cookies y datos</b><small>Tus proyectos solo viven en este navegador.</small></div><div class="st-seg"><button type="button" data-fd-cookie="show" data-x>Aviso</button><button type="button" class="danger" data-fd-cookie="wipe">Borrar</button></div></div>' +
        '<div class="st-foot"><a href="/terms/">T\u00e9rminos</a><a href="/privacy/">Privacidad</a><a href="/cookies/">Cookies</a><a href="/legal/">Aviso legal</a></div>' +
        '<div class="st-act"><button class="px-btn green sm" type="button" data-x>Listo</button></div></div>';
    }
    function close() { d.remove(); document.removeEventListener("keydown", esc); }
    function esc(e) { if (e.key === "Escape") close(); }
    draw();
    d.addEventListener("mousedown", function (e) { if (e.target === d) close(); });
    d.addEventListener("click", function (e) {
      var l = e.target.closest("[data-l]");
      if (l) { window.FD_I18N && window.FD_I18N.set(l.getAttribute("data-l")); draw(); return; }
      if (e.target.closest("[data-x]")) close();
    });
    document.addEventListener("keydown", esc);
    document.body.appendChild(d);
  }

  function copy(text, btn, label) {
    var done = function () {
      btn.textContent = tr("\u00a1Copiado!");
      setTimeout(function () { btn.textContent = tr(label); }, 1000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done);
    else {
      var t = document.createElement("textarea");
      t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      t.remove();
    }
  }

  function commands() {
    var q = $("#cmd-q"), list = $("#cmd-list"), empty = $("#cmd-empty");
    if (!q || !list) return;
    var cat = "Todos";
    var cards = $$(".px-card", list);
    var chips = $$(".chips .chip");
    var type = $("#cmd-type"), target = $("#cmd-target"), id = $("#cmd-id"), n = $("#cmd-n"), out = $("#cmd-out"), dl = $("#cmd-dl");
    function filter() {
      var term = q.value.toLowerCase().trim(), shown = 0;
      cards.forEach(function (c) {
        var tag = $(".tag", c).textContent;
        var txt = (c.getAttribute("data-n") + c.getAttribute("data-d") + c.getAttribute("data-s")).toLowerCase();
        var ok = (cat === "Todos" || tag === cat) && txt.indexOf(term) !== -1;
        c.style.display = ok ? "" : "none";
        if (ok) shown++;
      });
      empty.style.display = shown ? "none" : "";
    }
    cards.forEach(function (c) {
      var codes = $$("code.cmd", c);
      c.setAttribute("data-n", $("h3", c).textContent.replace(/^\//, ""));
      c.setAttribute("data-d", $("p", c).textContent);
      c.setAttribute("data-s", codes[0].textContent);
    });
    q.addEventListener("input", filter);
    chips.forEach(function (ch) {
      ch.addEventListener("click", function () {
        cat = ch.getAttribute("data-cat") || ch.textContent;
        chips.forEach(function (x) { x.classList.toggle("on", x === ch); });
        filter();
      });
    });
    function build() {
      out.textContent = type.value === "give" ? "/give " + target.value + " " + id.value + " " + n.value : "/summon " + id.value + " ~ ~ ~";
    }
    function fill() {
      dl.innerHTML = (type.value === "give" ? ITEMS : MOBS).map(function (x) { return '<option value="' + x + '"></option>'; }).join("");
    }
    type.addEventListener("change", function () {
      id.value = type.value === "give" ? "diamond_sword" : "zombie";
      fill(); build();
    });
    [target, id, n].forEach(function (el) { el.addEventListener("input", build); });
    $("#cmd-copy").addEventListener("click", function () { copy(out.textContent, this, "Copiar"); });
    cards.forEach(function (c) {
      var b = $("button", c);
      b.addEventListener("click", function () { copy($$("code.cmd", c)[1].textContent, b, "Copiar ejemplo"); });
    });
    fill(); build(); filter();
  }

  function manifest() {
    var gen = $("#mf-gen");
    if (!gen) return;
    var f = {};
    ["name", "desc", "engine", "type", "script", "server", "ui", "out", "copy", "dl", "title"].forEach(function (k) { f[k] = $("#mf-" + k); });
    var uuid = function () { return crypto.randomUUID(); };
    function build() {
      var bp = f.type.value === "bp", v = f.engine.value.split(".").map(Number);
      var m = {
        format_version: 2,
        header: { name: f.name.value, description: f.desc.value, uuid: uuid(), version: [1, 0, 0], min_engine_version: v.length === 3 ? v : [1, 21, 50] },
        modules: [{ type: bp ? "data" : "resources", uuid: uuid(), version: [1, 0, 0] }]
      };
      if (bp && f.script.checked) {
        m.modules.push({ type: "script", language: "javascript", uuid: uuid(), entry: "scripts/main.js", version: [1, 0, 0] });
        m.dependencies = [{ module_name: "@minecraft/server", version: f.server.value }];
        if (f.ui.value) m.dependencies.push({ module_name: "@minecraft/server-ui", version: f.ui.value });
      }
      f.title.textContent = (bp ? "behavior_pack" : "resource_pack") + "/manifest.json";
      f.out.textContent = JSON.stringify(m, null, 2);
    }
    gen.addEventListener("click", build);
    f.type.addEventListener("change", build);
    f.copy.addEventListener("click", function () { copy(f.out.textContent, f.copy, "Copiar"); });
    f.dl.addEventListener("click", function () {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([f.out.textContent], { type: "application/json" }));
      a.download = "manifest.json";
      a.click();
    });
    build();
  }

  function init() {
    particles();
    var s = $(".px-top .px-ib");
    if (s) s.addEventListener("click", settings);
    commands();
    manifest();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
