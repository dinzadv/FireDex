const TOOLS = {
  select: ["select", "Seleccionar", "V"],
  move: ["move", "Mover", "G"],
  rotate: ["rotate", "Rotar", "R"],
  resize: ["resize", "Redimensionar", "S"],
  brush: ["pencil", "Pincel", "B"],
  eraser: ["eraser", "Borrador", "E"],
  fill: ["bucket", "Relleno", "F"],
  picker: ["picker", "Gotero", "I"],
  line: ["line", "L\xEDnea", "L"],
  rect: ["rect", "Rect\xE1ngulo", "U"],
  ellipse: ["ellipse", "Elipse", "O"]
};
const isMobile = () => window.matchMedia("(max-width:860px)").matches;
const isCoarse = () => window.matchMedia("(pointer:coarse)").matches;
const isTouchUI = isMobile;
let openPanelId = null, hintT = null, lastHint = "";
function hasPose() {
  return Object.keys(S.pose || {}).some((k) => Object.keys(S.pose[k]).length);
}
function tb(ic, tip, act, kb, on, dis, cls) {
  return '<button class="tb' + (on ? " on" : "") + (cls ? " " + cls : "") + '" data-act="' + act + '" data-tip="' + esc(tip + (kb ? "  (" + kb + ")" : "")) + '" aria-label="' + esc(tip) + '"' + (dis ? " disabled" : "") + ">" + icon(ic) + "</button>";
}
function renderTools() {
  const m = S.mode;
  let h = "";
  if (m === "paint") {
    ["brush", "eraser", "fill", "picker", "line", "rect", "ellipse"].forEach((k) => h += tb(TOOLS[k][0], TOOLS[k][1], "ptool:" + k, TOOLS[k][2], PT.tool === k));
    h += '<div class="tsep"></div><button class="tb" data-act="panel:paint" data-tip="Color y pincel" aria-label="Color y pincel"><span style="width:24px;height:24px;border-radius:8px;background:' + PT.color + ';border:2px solid var(--fg2)"></span></button>';
  } else {
    ["select", "move", "rotate", "resize"].forEach((k) => h += tb(TOOLS[k][0], TOOLS[k][1], "tool:" + k, TOOLS[k][2], S.tool === k));
    h += '<div class="tsep"></div>';
    if (m === "edit") {
      h += tb("cube", "Nuevo cubo", "addCube", "Ctrl+B") + tb("group", "Agrupar / nuevo grupo", "addGroup", "Ctrl+G") + tb("copy", "Duplicar", "dup", "Ctrl+D") + tb("mirror", "Copia espejo en X", "mirrorXc", "") + tb("trash", "Eliminar", "del", "Supr");
    } else {
      const p = hasPose();
      h += tb("diamond", p ? "Guardar pose como keyframe" : "A\xF1adir keyframe", "kfHere", "K", p, false, p ? "pulse" : "") + tb(S.playing ? "pause" : "play", S.playing ? "Pausar" : "Reproducir", "play", "Espacio", S.playing) + tb("stop", "Detener", "stopAnim", "") + tb("wand", "Keyframe autom\xE1tico al mover", "autokey", "", S.set.autokey);
    }
  }
  h += '<button class="tb pnl' + (openPanelId ? " on" : "") + '" data-act="panelsBtn" aria-label="Paneles">' + icon("layers") + "</button>";
  $("#tools").innerHTML = h;
}
function updateUndoUI() {
  const u = $("#bUndo"), r = $("#bRedo");
  if (u) u.disabled = !H.undo.length;
  if (r) r.disabled = !H.redo.length;
}
function setTool(t) {
  if (["brush", "eraser", "fill", "picker", "line", "rect", "ellipse"].includes(t)) {
    PT.tool = t;
  } else S.tool = t;
  renderTools();
  renderPaint();
  updateHint();
  invalidate();
}
function setMode(m) {
  if (m === S.mode) return;
  S.playing = false;
  S.pose = {};
  S.mode = m;
  $("#app").dataset.mode = m;
  $$("#modes button").forEach((b) => {
    const on = b.dataset.mode === m;
    b.classList.toggle("on", on);
    b.setAttribute("aria-selected", on);
  });
  if (m === "paint") ensureTexture();
  if (m === "animate" && S.tool === "select") S.tool = "move";
  $("#work").dataset.uv = m === "paint" || m === "edit" && S.uvOpen ? "on" : "off";
  if (isMobile()) showPanel(null);
  renderNav();
  applyTransforms();
  refreshAll();
  updateSelVis();
  invalidate();
  setTimeout(() => {
    resizeGL();
    drawUV();
  }, 40);
}
function toggleUV() {
  const w = $("#work"), on = w.dataset.uv !== "on";
  w.dataset.uv = on ? "on" : "off";
  if (S.mode === "edit") S.uvOpen = on;
  syncViewUI();
  setTimeout(() => {
    resizeGL();
    UV.fitted = false;
    drawUV();
  }, 40);
}
function updateHint() {
  const t = isCoarse(), m = S.mode;
  let s = "";
  if (m === "edit") {
    if (!Object.keys(S.elements).length) s = "Toca \xABcubo\xBB en la barra para a\xF1adir el primero";
    else if (!S.sel.length) s = t ? "Toca un cubo para seleccionarlo \xB7 arrastra para girar" : "Clic en un cubo para seleccionarlo \xB7 arrastra para orbitar \xB7 rueda = zoom";
    else s = { select: "Seleccionado", move: "Mover: arrastra una flecha", rotate: "Rotar: arrastra un anillo", resize: "Redimensionar: arrastra un cubito" }[S.tool];
  } else if (m === "paint") {
    s = { brush: "Pincel: dibuja sobre el modelo o la textura", eraser: "Borrador", fill: "Relleno: toca para llenar", picker: "Gotero: toca un p\xEDxel", line: "L\xEDnea: arrastra en la textura", rect: "Rect\xE1ngulo: arrastra en la textura", ellipse: "Elipse: arrastra en la textura" }[PT.tool];
    if (t && VIEW.nav) s += " \xB7 modo navegar";
  } else {
    const a = curAnimObj();
    if (!a) s = "Crea una animaci\xF3n en el panel Pose";
    else if (!S.sel.length) s = "Selecciona un hueso para posarlo";
    else s = S.set.autokey ? "Cada cambio crea un keyframe" : "Posa el hueso y pulsa \u25C7 para guardar el keyframe";
  }
  const h = $("#hint");
  if (!h) return;
  h.textContent = s;
  if (!isMobile()) {
    h.classList.add("show");
    return;
  }
  if (s !== lastHint) {
    lastHint = s;
    h.classList.add("show");
    clearTimeout(hintT);
    hintT = setTimeout(() => h.classList.remove("show"), 3e3);
  }
}
function updateStat() {
  const n = Object.keys(S.elements).length, g = Object.keys(S.groups).length, t = curTexObj();
  $("#stat").innerHTML = n + " cubos \xB7 " + g + " huesos" + (t ? "<br>textura " + t.w + "\xD7" + t.h : "");
}
function syncViewUI() {
  $("#projLbl").textContent = VIEW.ortho ? "Ortogonal" : "Perspectiva";
  $("#bGrid").classList.toggle("on", S.set.grid);
  $("#bWire").classList.toggle("on", S.set.wire);
  $("#bNav").classList.toggle("on", VIEW.nav);
  $("#bUV").classList.toggle("on", $("#work").dataset.uv === "on");
  $("#bNav").style.display = isCoarse() ? "" : "none";
  if (gridGroup) gridGroup.visible = S.set.grid;
  invalidate();
}
function refreshAll() {
  refreshUVSelect();
  renderTools();
  renderOutliner();
  renderProps();
  renderPaint();
  renderAnimPanel();
  renderTimeline();
  drawUV();
  updateUndoUI();
  updateHint();
  updateStat();
  syncViewUI();
}
const MENUS = {
  file: [
    ["sparkles", "Biblioteca de modelos\u2026", "lib:tpl"],
    ["sparkles", "Generar un modelo con IA\u2026", "lib:ai"],
    ["upload", "Abrir archivo\u2026", "open", "Ctrl+O"],
    ["save", "Guardar proyecto (.json)", "saveProject", "Ctrl+S"],
    ["save", "Guardar en \xABMis modelos\xBB", "lib:mine"],
    "-",
    "#Exportar",
    ["download", "Geometr\xEDa Bedrock (.geo.json)", "expGeo"],
    ["download", "Animaci\xF3n Bedrock (.animation.json)", "expAnim"],
    ["download", "Proyecto tipo Blockbench (.bbmodel)", "expBB"],
    ["image", "Textura actual (.png)", "expPng"],
    "-",
    ["image", "Importar textura PNG\u2026", "impPng"]
  ],
  edit: [
    ["copy", "Copiar", "copy", "Ctrl+C"],
    ["copy", "Pegar", "paste", "Ctrl+V"],
    ["copy", "Duplicar", "dup", "Ctrl+D"],
    ["trash", "Eliminar", "del", "Supr"],
    "-",
    ["group", "Agrupar selecci\xF3n", "addGroup", "Ctrl+G"],
    ["mirror", "Copia espejo (eje X)", "mirrorXc"],
    ["fliph", "Voltear en X", "mirrorX"],
    ["flipv", "Voltear en Y", "mirrorY"],
    ["fliph", "Voltear en Z", "mirrorZ"],
    ["focus", "Centrar modelo en la cuadr\xEDcula", "center"],
    "-",
    ["select", "Seleccionar todo", "selAll", "Ctrl+A"]
  ],
  view: [
    ["cube", "Cambiar perspectiva / ortogonal", "proj"],
    ["focus", "Encuadrar", "frame", "F"],
    "-",
    "#Vistas",
    ["cube", "Frente", "view:front", "1"],
    ["cube", "Atr\xE1s", "view:back", "2"],
    ["cube", "Izquierda", "view:left", "3"],
    ["cube", "Derecha", "view:right", "4"],
    ["cube", "Arriba", "view:top", "5"],
    ["cube", "Abajo", "view:bottom", "6"],
    ["cube", "Isom\xE9trica", "view:iso", "0"],
    "-",
    ["grid", "Mostrar cuadr\xEDcula", "grid"],
    ["box", "Ver malla (wireframe)", "wire"],
    ["cube", "Contorno fino de cubos", "edges"],
    ["uv", "Mostrar / ocultar editor UV", "uv"],
    ["sun", "Tema claro / oscuro", "theme"],
    "-",
    ["sliders", "Ajustes\u2026", "settings"],
    ["help", "Atajos y ayuda", "help"]
  ]
};
function menuHTML(items) {
  return items.map((it) => {
    if (it === "-") return "<hr>";
    if (it[0] === "#") return '<div class="mh">' + esc(it.slice(1)) + "</div>";
    return '<button data-act="' + it[2] + '">' + icon(it[0], "sm") + "<span>" + esc(it[1]) + "</span>" + (it[3] && !isCoarse() ? '<span class="kbd">' + esc(it[3]) + "</span>" : "") + "</button>";
  }).join("");
}
function openMenu(anchor, items, key) {
  const m = $("#menu"), app = $("#app").getBoundingClientRect(), r = anchor.getBoundingClientRect();
  m.innerHTML = menuHTML(items);
  m.hidden = false;
  const w = m.offsetWidth;
  m.style.left = clamp(r.left - app.left, 8, app.width - w - 8) + "px";
  m.style.top = r.bottom - app.top + 6 + "px";
  m.dataset.for = key || anchor.dataset.menu || anchor.id || "";
}
function closeMenu() {
  const m = $("#menu");
  if (m && !m.hidden) m.hidden = true;
}
function initMenus() {
  $$(".mbtn").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const m = $("#menu");
    if (!m.hidden && m.dataset.for === b.dataset.menu) {
      closeMenu();
      return;
    }
    openMenu(b, MENUS[b.dataset.menu]);
  }));
  $("#bMenu").addEventListener("click", (e) => {
    e.stopPropagation();
    const m = $("#menu");
    if (!m.hidden && m.dataset.for === "bMenu") {
      closeMenu();
      return;
    }
    openMenu(e.currentTarget, ["#Archivo", ...MENUS.file, "-", "#Editar", ...MENUS.edit, "-", "#Ver", ...MENUS.view.filter((x) => x[2] !== "uv"), "-", ["sliders", "Ajustes\u2026", "settings"]], "bMenu");
  });
  $("#bViews").addEventListener("click", (e) => {
    e.stopPropagation();
    const m = $("#menu");
    if (!m.hidden && m.dataset.for === "bViews") {
      closeMenu();
      return;
    }
    openMenu(e.currentTarget, [["cube", "Frente", "view:front"], ["cube", "Atr\xE1s", "view:back"], ["cube", "Izquierda", "view:left"], ["cube", "Derecha", "view:right"], ["cube", "Arriba", "view:top"], ["cube", "Abajo", "view:bottom"], ["cube", "Isom\xE9trica", "view:iso"], "-", ["grid", "Cuadr\xEDcula", "grid"], ["box", "Malla", "wire"]], "bViews");
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#menu,.mbtn,#bViews,#bMenu")) closeMenu();
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || b.disabled) return;
    if (b.closest("#menu")) closeMenu();
    doAct(b.dataset.act, b);
  });
  $("#menu").addEventListener("click", (e) => e.stopPropagation());
}
function doAct(a, el) {
  const [k, v] = a.split(":");
  switch (k) {
    case "undo":
      undo();
      break;
    case "redo":
      redo();
      break;
    case "tool":
      setTool(v);
      break;
    case "ptool":
      setTool(v);
      break;
    case "mode":
      setMode(v);
      break;
    case "addCube":
      opAddCube();
      break;
    case "addGroup":
      opAddGroup();
      break;
    case "dup":
      opDuplicate();
      break;
    case "del":
      opDelete();
      break;
    case "copy":
      opCopy();
      break;
    case "paste":
      opPaste();
      break;
    case "mirrorXc":
      opMirror(0, true);
      break;
    case "mirrorX":
      opMirror(0, false);
      break;
    case "mirrorY":
      opMirror(1, false);
      break;
    case "mirrorZ":
      opMirror(2, false);
      break;
    case "center":
      opCenterModel();
      break;
    case "selAll":
      selectIds(Object.keys(S.elements));
      break;
    case "view":
      setView(v);
      break;
    case "proj":
      VIEW.ortho = !VIEW.ortho;
      syncViewUI();
      break;
    case "grid":
      S.set.grid = !S.set.grid;
      syncViewUI();
      break;
    case "wire":
      setWire(!S.set.wire);
      syncViewUI();
      break;
    case "edges":
      setEdges(!S.set.edges);
      break;
    case "frame":
      frameAll();
      break;
    case "uv":
      if (isMobile()) showPanel("uv");
      else toggleUV();
      break;
    case "theme":
      toggleTheme();
      break;
    case "panel":
      showPanel(v);
      break;
    case "panelsBtn":
      showPanel(openPanelId ? null : defaultPanel());
      break;
    case "lib":
      openLibrary(v || "tpl");
      break;
    case "new":
      openLibrary("tpl");
      break;
    case "open":
      openFileDialog();
      break;
    case "saveProject":
      saveProjectFile();
      break;
    case "saveProj":
      doSave();
      break;
    case "ai":
      openLibrary("ai");
      break;
    case "texdlg":
      openTextureDialog();
      break;
    case "animdlg":
      openAnimDialog();
      break;
    case "integ":
      openIntegration();
      break;
    case "back":
      goBack();
      break;
    case "expGeo":
      exportGeo();
      break;
    case "expAnim":
      exportAnim();
      break;
    case "expBB":
      exportBB();
      break;
    case "expPng":
      exportPng();
      break;
    case "impPng":
      importPngDialog();
      break;
    case "settings":
      openSettings();
      break;
    case "help":
      openHelp();
      break;
    case "animNew":
      createAnim();
      break;
    case "play":
      togglePlay();
      break;
    case "stopAnim":
      stopAnim();
      break;
    case "kfHere":
      kfHere();
      break;
    case "autokey":
      S.set.autokey = !S.set.autokey;
      toast(S.set.autokey ? "Keyframe autom\xE1tico activado" : "Keyframe autom\xE1tico desactivado");
      renderTools();
      renderAnimPanel();
      updateHint();
      break;
  }
}
const PANELS_BY_MODE = { edit: ["outliner", "props", "uv"], paint: ["paint", "uv", "outliner"], animate: ["anim", "tl", "outliner"] };
const PANEL_INFO = { outliner: ["scene", "Escena"], props: ["props", "Propiedades"], paint: ["palette", "Pintura"], anim: ["film", "Pose"], uv: ["uv", "UV"], tl: ["clock", "Tiempo"] };
function defaultPanel() {
  return S.mode === "paint" ? "paint" : S.mode === "animate" ? "anim" : S.sel.length ? "props" : "outliner";
}
function renderNav() {
  const nav = $("#mnav");
  if (!nav) return;
  if (!isMobile() || !openPanelId) {
    nav.hidden = true;
    nav.innerHTML = "";
    return;
  }
  nav.hidden = false;
  nav.innerHTML = PANELS_BY_MODE[S.mode].map((p) => '<button data-nav="' + p + '" class="' + (p === openPanelId ? "on" : "") + '">' + icon(PANEL_INFO[p][0], "sm") + "<span>" + PANEL_INFO[p][1] + "</span></button>").join("") + '<button class="close" data-nav-close aria-label="Cerrar paneles">' + icon("x") + "</button>";
}
function showPanel(id) {
  if (!isMobile()) {
    openPanelId = null;
    return;
  }
  if (id && !PANELS_BY_MODE[S.mode].includes(id)) id = defaultPanel();
  openPanelId = id || null;
  $$(".panel").forEach((p) => p.classList.toggle("on", !!id && p.id === "p-" + id));
  renderNav();
  renderTools();
  if (id) {
    renderProps();
    renderPaint();
    renderAnimPanel();
    renderTimeline();
    renderOutliner();
  }
  setTimeout(() => {
    resizeGL();
    drawUV();
    invalidate();
  }, 30);
}
function closePanelsForMode() {
  showPanel(null);
}
function openPanel(id) {
  showPanel(id);
}
function initPanels() {
  $("#mnav").addEventListener("click", (e) => {
    const b = e.target.closest("[data-nav]");
    if (b) {
      showPanel(b.dataset.nav);
      return;
    }
    if (e.target.closest("[data-nav-close]")) showPanel(null);
  });
  $$("[data-handle]").forEach((h) => {
    let on = false, moved = false, y0 = 0;
    h.addEventListener("pointerdown", (e) => {
      on = true;
      moved = false;
      y0 = e.clientY;
      h.setPointerCapture(e.pointerId);
    });
    h.addEventListener("pointermove", (e) => {
      if (!on) return;
      if (Math.abs(e.clientY - y0) > 4) moved = true;
      const w = $("#work").getBoundingClientRect();
      const pct = clamp((w.bottom - e.clientY - 58) / w.height * 100, 16, 82);
      $("#work").style.setProperty("--shh", pct + "%");
    });
    const end = (e) => {
      if (!on) return;
      on = false;
      const w = $("#work").getBoundingClientRect();
      const cur = parseFloat(getComputedStyle($("#work")).getPropertyValue("--shh")) || 40;
      if (!moved) {
        $("#work").style.setProperty("--shh", (cur < 50 ? 72 : 38) + "%");
      } else if (cur <= 17) {
        showPanel(null);
        $("#work").style.setProperty("--shh", "40%");
      }
      setTimeout(() => {
        resizeGL();
        drawUV();
      }, 30);
    };
    h.addEventListener("pointerup", end);
    h.addEventListener("pointercancel", end);
  });
  $$("#modes button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  $("#bUV").addEventListener("click", () => {
    if (isMobile()) showPanel("uv");
    else toggleUV();
  });
  window.matchMedia("(max-width:860px)").addEventListener("change", () => {
    showPanel(null);
    setTimeout(() => {
      resizeGL();
      drawUV();
      syncViewUI();
      updateHint();
    }, 60);
  });
}
let dragIds = null;
function renderOutliner() {
  const b = $("#outBody");
  if (!S.outliner.length) {
    b.innerHTML = '<div class="empty"><b>Escena vac\xEDa</b>A\xF1ade un cubo o carga una plantilla desde Archivo \u25B8 Nuevo.</div>';
    return;
  }
  let h = "";
  const rec = (arr, depth) => {
    for (const n of arr) {
      const g = S.groups[n.id], d = nodeData(n.id);
      if (!d) continue;
      const sel = S.sel.includes(n.id), vis = d.visible !== false;
      h += '<div class="tr' + (sel ? " sel" : "") + (vis ? "" : " hid") + '" data-id="' + n.id + '" draggable="true" style="padding-left:' + (4 + depth * 14) + 'px">' + (g ? '<span class="tw' + (g.open ? "" : " cl") + '" data-a="tog">' + icon("chev", "sm") + "</span>" : '<span class="tw"></span>') + (g ? icon("group", "sm") : '<span class="dot" style="background:' + (d.color || "#ccc") + '"></span>') + '<span class="nm">' + esc(d.name) + '</span><span class="ra"><button data-a="lock" aria-label="Bloquear" class="' + (d.locked ? "act" : "") + '">' + icon("lock", "sm") + '</button><button data-a="vis" aria-label="Visibilidad">' + icon(vis ? "eye" : "eyeoff", "sm") + "</button></span></div>";
      if (g && g.open) rec(n.kids || [], depth + 1);
    }
  };
  rec(S.outliner, 0);
  b.innerHTML = h;
}
function initOutliner() {
  const b = $("#outBody");
  b.addEventListener("click", (e) => {
    const row = e.target.closest(".tr");
    if (!row || row.querySelector(".ren")) return;
    const id = row.dataset.id, a = e.target.closest("[data-a]");
    if (a) {
      const d = nodeData(id);
      if (a.dataset.a === "tog") {
        d.open = !d.open;
        renderOutliner();
        return;
      }
      if (a.dataset.a === "vis") {
        d.visible = d.visible === false;
        applyTransforms();
        commit();
        renderOutliner();
        return;
      }
      if (a.dataset.a === "lock") {
        d.locked = !d.locked;
        commit();
        renderOutliner();
        return;
      }
    }
    selectIds([id], e.shiftKey || e.ctrlKey || e.metaKey ? "toggle" : null);
  });
  b.addEventListener("dblclick", (e) => {
    const row = e.target.closest(".tr");
    if (!row || e.target.closest("[data-a]")) return;
    startRename(row);
  });
  b.addEventListener("dragstart", (e) => {
    const row = e.target.closest(".tr");
    if (!row) return;
    dragIds = S.sel.includes(row.dataset.id) ? rootSel() : [row.dataset.id];
    e.dataTransfer.setData("text/plain", "n");
    e.dataTransfer.effectAllowed = "move";
  });
  const clr = () => $$(".tr.drop,.tr.dropb,.tr.dropa", b).forEach((r) => r.classList.remove("drop", "dropb", "dropa"));
  const zone = (e, row) => {
    const r = row.getBoundingClientRect(), y = (e.clientY - r.top) / r.height;
    if (S.groups[row.dataset.id]) return y < 0.25 ? "b" : y > 0.75 ? "a" : "in";
    return y < 0.5 ? "b" : "a";
  };
  b.addEventListener("dragover", (e) => {
    if (!dragIds) return;
    const row = e.target.closest(".tr");
    e.preventDefault();
    clr();
    if (!row) return;
    const z = zone(e, row);
    row.classList.add(z === "in" ? "drop" : z === "b" ? "dropb" : "dropa");
  });
  b.addEventListener("dragleave", (e) => {
    if (!b.contains(e.relatedTarget)) clr();
  });
  b.addEventListener("drop", (e) => {
    e.preventDefault();
    const row = e.target.closest(".tr");
    clr();
    if (!dragIds) return;
    const ids = dragIds;
    dragIds = null;
    if (!row) {
      moveInto(ids, null);
      return;
    }
    const z = zone(e, row), tid = row.dataset.id;
    if (z === "in") {
      moveInto(ids, tid);
    } else {
      const f = findNode(tid), pid = f.parent ? f.parent.id : null;
      let idx = f.arr.indexOf(f.node) + (z === "a" ? 1 : 0);
      const before = ids.filter((i) => {
        const q = findNode(i);
        return q && q.arr === f.arr && f.arr.indexOf(q.node) < idx;
      }).length;
      moveInto(ids, pid, idx - before);
    }
  });
  b.addEventListener("dragend", () => {
    dragIds = null;
    clr();
  });
}
function startRename(row) {
  const id = row.dataset.id, d = nodeData(id), nm = row.querySelector(".nm");
  const inp = document.createElement("input");
  inp.className = "ren";
  inp.value = d.name;
  nm.replaceWith(inp);
  inp.focus();
  inp.select();
  const done = (ok) => {
    if (done.d) return;
    done.d = 1;
    if (ok && inp.value.trim()) {
      d.name = inp.value.trim();
      commit();
    }
    renderOutliner();
    renderProps();
    renderTimeline();
  };
  inp.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") done(true);
    if (e.key === "Escape") done(false);
  });
  inp.addEventListener("blur", () => done(true));
}
function nf(label, key, val, cls, step) {
  return '<label class="nf"><span class="nl ' + (cls || "") + '" data-scrub="' + (step || 1) + '">' + label + '</span><input type="number" inputmode="decimal" data-k="' + key + '" step="' + (step || 1) + '" value="' + num(val) + '" aria-label="' + esc(key) + '"></label>';
}
function nf3(key, v, step) {
  return '<div class="row">' + nf("X", key + ".0", v[0], "x", step) + nf("Y", key + ".1", v[1], "y", step) + nf("Z", key + ".2", v[2], "z", step) + "</div>";
}
function getK(d, k) {
  if (k.startsWith("size.")) return Math.abs(d.to[+k.slice(5)] - d.from[+k.slice(5)]);
  if (k.startsWith("pos.")) return d.from[+k.slice(4)];
  const [a, b] = k.split(".");
  return b !== void 0 ? d[a][+b] : d[a];
}
function setK(d, k, v) {
  if (k.startsWith("size.")) {
    const i = +k.slice(5);
    d.to[i] = d.from[i] + Math.max(0, v);
    return;
  }
  if (k.startsWith("pos.")) {
    const i = +k.slice(4), s = v - d.from[i];
    d.from[i] += s;
    d.to[i] += s;
    return;
  }
  const [a, b] = k.split(".");
  if (b !== void 0) d[a][+b] = v;
  else d[a] = v;
}
function groupOptions(selfIds) {
  let o = '<option value="">(ra\xEDz)</option>';
  walk(S.outliner, (n) => {
    if (S.groups[n.id] && !selfIds.some((s) => s === n.id || isAncestor(s, n.id))) o += '<option value="' + n.id + '">' + esc(S.groups[n.id].name) + "</option>";
  });
  return o;
}
function renderProps() {
  const b = $("#propsBody");
  if (!b) return;
  if (S.mode !== "edit" && !isTouchUI()) return;
  const id = S.sel[S.sel.length - 1], d = id && nodeData(id);
  if (!d) {
    b.innerHTML = '<div class="empty"><b>Nada seleccionado</b>Toca un cubo en el visor o en la escena para ver sus propiedades.</div><div class="row wrap" style="justify-content:center"><button class="btn pri" data-act="addCube">' + icon("cube", "sm") + 'Nuevo cubo</button><button class="btn" data-act="addGroup">' + icon("group", "sm") + 'Nuevo grupo</button><button class="btn" data-act="lib:tpl">' + icon("file", "sm") + "Plantillas</button></div>";
    return;
  }
  const g = isGroup(id), el = g ? null : d;
  let h = "";
  h += '<div class="sec"><h4>' + (g ? "Grupo / hueso" : "Cubo") + (S.sel.length > 1 ? " \xB7 " + S.sel.length + " seleccionados" : "") + '</h4><div class="row"><input class="txt" data-k="name" value="' + esc(d.name) + '" aria-label="Nombre"></div><div class="row"><span class="lbl">Dentro de</span><select class="sel" id="parentSel" aria-label="Padre">' + groupOptions(rootSel()) + "</select></div></div>";
  if (S.sel.length > 1) {
    h += '<div class="sec"><h4>Varios elementos</h4><div class="row wrap"><button class="btn" data-act="addGroup">' + icon("group", "sm") + 'Agrupar</button><button class="btn" data-act="mirrorXc">' + icon("mirror", "sm") + 'Copia espejo X</button><button class="btn" data-act="dup">' + icon("copy", "sm") + 'Duplicar</button></div><div class="hint">Los campos num\xE9ricos editan el \xFAltimo elemento seleccionado. Las flechas del visor mueven toda la selecci\xF3n.</div></div>';
  }
  if (g) {
    h += '<div class="sec"><h4>Pivote</h4>' + nf3("origin", d.origin, 0.5) + '</div><div class="sec"><h4>Rotaci\xF3n</h4>' + nf3("rotation", d.rotation, 1) + '</div><div class="sec"><h4>Acciones</h4><div class="row wrap"><button class="btn" data-do="pivotCenter">' + icon("focus", "sm") + 'Pivote al centro</button><button class="btn" data-do="addCubeIn">' + icon("cube", "sm") + "A\xF1adir cubo dentro</button></div></div>";
  } else {
    h += '<div class="sec"><h4>Posici\xF3n (esquina m\xEDnima)</h4>' + nf3("pos", el.from, 0.5) + '</div><div class="sec"><h4>Tama\xF1o</h4>' + nf3("size", [0, 1, 2].map((i) => Math.abs(el.to[i] - el.from[i])), 0.5) + '</div><div class="sec"><h4>Pivote</h4>' + nf3("origin", el.origin, 0.5) + '<div class="row"><button class="btn sm" data-do="pivotCenter">Pivote al centro del cubo</button></div></div><div class="sec"><h4>Rotaci\xF3n</h4>' + nf3("rotation", el.rotation, 1) + '<div class="row"><span class="lbl">Inflar</span>' + nf("+", "inflate", el.inflate, "", 0.25) + "</div></div>";
    const f = el.faces[S.face];
    h += '<div class="sec"><h4>Caras y color</h4><div class="chips" style="margin-bottom:8px">' + DIRS.map((dr) => '<button class="fchip' + (S.face === dr ? " on" : "") + (el.faces[dr].enabled === false ? " off" : "") + '" style="background:' + el.faces[dr].color + '" data-face="' + dr + '" title="' + DIRNAME[dr] + '">' + DIRLBL[dr] + "</button>").join("") + '</div><div class="row"><label class="sw" style="background:' + f.color + '" title="Color de la cara"><input type="color" data-fk="color" value="' + f.color + '"></label><span class="hint" style="flex:1">' + DIRNAME[S.face] + '</span><label class="row" style="margin:0;gap:5px"><input type="checkbox" data-fk="enabled" ' + (f.enabled !== false ? "checked" : "") + '>visible</label></div><div class="row"><span class="lbl">Textura</span><select class="sel" data-fk="tex"><option value="">Sin textura (color)</option>' + S.textures.map((t) => '<option value="' + t.id + '"' + (f.tex === t.id ? " selected" : "") + ">" + esc(t.name) + "</option>").join("") + '</select></div><div class="row"><span class="lbl">Giro UV</span><select class="sel" data-fk="rot">' + [0, 90, 180, 270].map((r) => '<option value="' + r + '"' + ((f.rot || 0) === r ? " selected" : "") + ">" + r + "\xB0</option>").join("") + '</select></div><div class="row wrap"><button class="btn sm" data-do="colorAll">Color a todas</button><button class="btn sm" data-do="autoColor">' + icon("wand", "sm") + 'Colores auto</button><button class="btn sm" data-do="applyTex">' + icon("image", "sm") + "Aplicar textura</button></div></div>";
    h += '<div class="sec"><h4>UV</h4><div class="row"><label class="row" style="margin:0;gap:6px"><input type="checkbox" data-uk="boxUv" ' + (el.boxUv ? "checked" : "") + ">UV de caja (estilo Minecraft)</label></div>";
    if (el.boxUv) {
      h += '<div class="row">' + nf("U", "uvOffset.0", el.uvOffset[0], "", 1) + nf("V", "uvOffset.1", el.uvOffset[1], "", 1) + '</div><div class="row"><label class="row" style="margin:0;gap:6px"><input type="checkbox" data-uk="mirrorUv" ' + (el.mirrorUv ? "checked" : "") + ">Espejar UV</label></div>";
    } else {
      const u = f.uv;
      h += '<div class="row">' + nf("x1", "fuv.0", u[0], "", 1) + nf("y1", "fuv.1", u[1], "", 1) + '</div><div class="row">' + nf("x2", "fuv.2", u[2], "", 1) + nf("y2", "fuv.3", u[3], "", 1) + "</div>";
    }
    h += "</div>";
  }
  b.innerHTML = h;
  const ps = $("#parentSel");
  if (ps) ps.value = parentId(id) || "";
}
function syncPropsLive() {
  const id = S.sel[S.sel.length - 1], d = id && nodeData(id);
  if (!d) return;
  $$("#propsBody input[data-k]").forEach((i) => {
    if (i === document.activeElement || i.type === "text") return;
    const k = i.dataset.k;
    try {
      i.value = num(getK(d, k));
    } catch (e) {
    }
  });
  $$("#propsBody input[data-k^=pos], #propsBody input[data-k^=size]").forEach(() => {
  });
  updateStat();
}
function initProps() {
  const b = $("#propsBody");
  b.addEventListener("input", (e) => {
    const t = e.target, id = S.sel[S.sel.length - 1], d = id && nodeData(id);
    if (!d) return;
    if (t.dataset.k) {
      const k = t.dataset.k;
      if (k.startsWith("fuv.")) {
        const f = d.faces[S.face];
        f.uv[+k.slice(4)] = parseFloat(t.value) || 0;
        refreshCube(id);
        drawUV();
        return;
      }
      if (k === "name") {
        d.name = t.value;
        renderOutlinerLite();
        return;
      }
      const v = parseFloat(t.value);
      if (isNaN(v)) return;
      setK(d, k, v);
      if (S.elements[id]) {
        syncBox(d);
        refreshCube(id);
      } else applyTransforms();
      syncPropsLive();
      drawUV();
    } else if (t.dataset.fk) {
      const el = d;
      if (!S.elements[id]) return;
      const f = el.faces[S.face], k = t.dataset.fk;
      if (k === "color") {
        f.color = t.value;
        t.parentElement.style.background = t.value;
        if (S.face === "north") el.color = t.value;
        refreshCube(id);
        renderOutlinerLite();
        drawUV();
      }
    }
  });
  b.addEventListener("change", (e) => {
    const t = e.target, id = S.sel[S.sel.length - 1], d = id && nodeData(id);
    if (!d) return;
    if (t.id === "parentSel") {
      moveInto(rootSel(), t.value || null);
      return;
    }
    if (t.dataset.uk) {
      d[t.dataset.uk] = t.checked;
      if (t.dataset.uk === "boxUv" && t.checked) {
        const tx = elTex(d);
        if (tx) allocUV(d, texById(tx));
      }
      syncBox(d);
      refreshCube(id);
      commit();
      renderProps();
      drawUV();
      return;
    }
    if (t.dataset.fk) {
      const el = d, f = el.faces[S.face], k = t.dataset.fk;
      if (k === "enabled") f.enabled = t.checked;
      else if (k === "tex") {
        const tex = texById(t.value);
        if (tex) {
          compound(() => {
            assignTexture(el, tex);
            S.curTex = tex.id;
            commit();
          });
        } else DIRS.forEach((x) => el.faces[x].tex = null);
      } else if (k === "rot") f.rot = parseInt(t.value, 10) || 0;
      refreshCube(id);
      commit();
      renderProps();
      drawUV();
      return;
    }
    commit();
  });
  b.addEventListener("click", (e) => {
    const fc = e.target.closest("[data-face]");
    if (fc) {
      S.face = fc.dataset.face;
      renderProps();
      drawUV();
      return;
    }
    const dobtn = e.target.closest("[data-do]");
    if (!dobtn) return;
    const id = S.sel[S.sel.length - 1], d = id && nodeData(id);
    if (!d) return;
    switch (dobtn.dataset.do) {
      case "pivotCenter": {
        const c = isGroup(id) ? centerOfGroup(id) : nodeCenter(id);
        d.origin = c.map(num);
        if (S.elements[id]) refreshCube(id);
        else applyTransforms();
        commit();
        renderProps();
        break;
      }
      case "addCubeIn": {
        const el = makeCube({ from: [d.origin[0] - 4, d.origin[1], d.origin[2] - 4], to: [d.origin[0] + 4, d.origin[1] + 8, d.origin[2] + 4] });
        addElement(el, id);
        selectIds([el.uuid]);
        rebuildScene();
        commit();
        refreshAll();
        break;
      }
      case "colorAll": {
        const c = d.faces[S.face].color;
        DIRS.forEach((x) => d.faces[x].color = c);
        refreshCube(id);
        commit();
        renderProps();
        renderOutlinerLite();
        break;
      }
      case "autoColor": {
        const c = autoColors();
        DIRS.forEach((x) => d.faces[x].color = c[x]);
        d.color = c.north;
        refreshCube(id);
        commit();
        renderProps();
        renderOutlinerLite();
        break;
      }
      case "applyTex": {
        const tex = ensureTexture();
        compound(() => {
          rootSel().forEach((i) => {
            if (S.elements[i]) assignTexture(S.elements[i], tex);
          });
          rebuildScene();
          commit();
        });
        refreshAll();
        toast("Textura \xAB" + tex.name + "\xBB aplicada");
        break;
      }
    }
  });
  let sc = null;
  b.addEventListener("pointerdown", (e) => {
    const l = e.target.closest("[data-scrub]");
    if (!l) return;
    const inp = l.parentElement.querySelector("input");
    sc = { inp, x: e.clientX, v: parseFloat(inp.value) || 0, step: parseFloat(l.dataset.scrub) || 1, moved: false };
    l.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  b.addEventListener("pointermove", (e) => {
    if (!sc) return;
    const dx = e.clientX - sc.x;
    if (Math.abs(dx) > 2) sc.moved = true;
    if (!sc.moved) return;
    let v = sc.v + Math.round(dx / 6) * sc.step;
    v = Math.round(v / sc.step) * sc.step;
    sc.inp.value = num(v);
    sc.inp.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const end = () => {
    if (sc) {
      if (sc.moved) sc.inp.dispatchEvent(new Event("change", { bubbles: true }));
      else sc.inp.focus();
      sc = null;
    }
  };
  b.addEventListener("pointerup", end);
  b.addEventListener("pointercancel", end);
}
function centerOfGroup(id) {
  const ids = cubesUnder(id);
  if (!ids.length) return S.groups[id].origin.slice();
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  ids.forEach((i) => {
    const e = S.elements[i];
    for (let k = 0; k < 3; k++) {
      mn[k] = Math.min(mn[k], e.from[k], e.to[k]);
      mx[k] = Math.max(mx[k], e.from[k], e.to[k]);
    }
  });
  return [0, 1, 2].map((k) => (mn[k] + mx[k]) / 2);
}
function renderOutlinerLite() {
  $$("#outBody .tr").forEach((r) => {
    const d = nodeData(r.dataset.id);
    if (!d) return;
    const nm = r.querySelector(".nm");
    if (nm) nm.textContent = d.name;
    const dot = r.querySelector(".dot");
    if (dot) dot.style.background = d.color || "#ccc";
  });
}
