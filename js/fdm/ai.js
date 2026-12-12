/* FireCode AI dentro del modelador: crear, modificar y animar con el servicio del editor */
const AIK = { kind: "new", backup: null };
function aiCfgDialog() {
  const c = FD_AICORE.cfg();
  openModal("Configurar FireCode AI",
    '<div class="sec"><div class="row"><span class="lbl" style="min-width:80px">Endpoint</span><input class="txt" id="cfEnd" value="' + esc(c.endpoint) + '"></div>' +
    '<div class="row"><span class="lbl" style="min-width:80px">Modelo</span><input class="txt" id="cfMod" value="' + esc(c.model) + '"></div>' +
    '<div class="row"><span class="lbl" style="min-width:80px">API key</span><input class="txt" id="cfKey" type="password" placeholder="opcional" value="' + esc(c.apiKey) + '"></div>' +
    '<p class="hint" style="margin:6px 0 0">Es la misma configuración del chat de FireCode AI en el editor. Los modelos que se generan son una propuesta: revísalos antes de usarlos.</p></div>',
    '<button class="btn ghost" data-close>Cancelar</button><button class="btn pri" id="cfOk">Guardar</button>');
  $("#cfOk").onclick = () => {
    FD_AICORE.save({ endpoint: $("#cfEnd").value.trim(), model: $("#cfMod").value.trim(), apiKey: $("#cfKey").value });
    closeModal(); toast("IA configurada"); openLibrary("ai");
  };
}
async function initSample() { SAMPLE = {}; }
const AIK_TXT = {
  new: ["Describe tu modelo", "Ej: un zorro pequeño con cola grande, orejas puntiagudas y patas oscuras", ["Zorro", "Robot pequeño", "Casa de aldea", "Espada de fuego", "Dragón bebé", "Tortuga"], "Generar modelo"],
  edit: ["¿Qué quieres cambiar del modelo actual?", "Ej: hazle una cola más larga, añade un casco y pon las orejas más grandes", ["Añade una cola", "Hazlo más grande", "Añade alas", "Añade un sombrero"], "Modificar modelo"],
  anim: ["Describe la animación", "Ej: caminar suave moviendo patas y cola, 1 segundo en bucle", ["Caminar", "Idle respirando", "Atacar", "Saltar", "Mover la cola"], "Crear animación"]
};
const _renderLib = renderLib;
renderLib = function () {
  _renderLib();
  if (LIB.tab !== "ai") return;
  const b = $("#libBody"); if (!b) return;
  const hasEls = Object.keys(S.elements).length > 0, hasGr = Object.keys(S.groups).length > 0;
  if ((AIK.kind === "edit" && !hasEls) || (AIK.kind === "anim" && !hasGr)) AIK.kind = "new";
  const T = AIK_TXT[AIK.kind];
  const secs = $$(".sec", b);
  const first = secs[0];
  if (first) {
    first.querySelector("h4").textContent = T[0];
    const ta = $("#aiPrompt"); if (ta) ta.placeholder = T[1];
    const ch = first.querySelector(".chips"); if (ch) ch.innerHTML = T[2].map((x) => '<button class="chip" data-ex="' + esc(x) + '">' + esc(x) + "</button>").join("");
    first.insertAdjacentHTML("beforebegin", '<div class="sec"><h4>¿Qué hacer?</h4><div class="chips"><button class="chip' + (AIK.kind === "new" ? " on" : "") + '" data-akind="new">Crear modelo nuevo</button><button class="chip' + (AIK.kind === "edit" ? " on" : "") + '"' + (hasEls ? "" : " disabled") + ' data-akind="edit">Modificar el actual</button><button class="chip' + (AIK.kind === "anim" ? " on" : "") + '"' + (hasGr ? "" : " disabled") + ' data-akind="anim">Crear animación</button></div></div>');
  }
  if (AIK.kind !== "new" && secs[1]) secs[1].style.display = "none";
  const go = $("#aiGo"); if (go) { go.lastChild.textContent = T[3]; go.disabled = !!LIB.busy; }
  const row = go && go.parentElement;
  if (row) {
    row.insertAdjacentHTML("beforeend", '<button class="btn ghost" id="aiCfg">' + icon("sliders", "sm") + "Configurar IA</button>" + (AIK.backup ? '<button class="btn ghost" id="aiUndo">' + icon("undo", "sm") + "Restaurar antes de la IA</button>" : ""));
  }
  if (AIK.kind === "edit") b.insertAdjacentHTML("beforeend", '<p class="hint" style="margin:8px 0 0">Esto reemplaza la escena con la versión modificada y se pierde lo pintado. Guarda antes si quieres conservarla; puedes volver atrás con «Restaurar antes de la IA».</p>');
};
document.addEventListener("click", (e) => {
  const m = $("#modal"); if (!m || m.hidden || !m.contains(e.target)) return;
  let x;
  if ((x = e.target.closest("[data-akind]")) && !x.disabled) { AIK.kind = x.dataset.akind; renderLib(); }
  else if (e.target.closest("#aiCfg")) aiCfgDialog();
  else if (e.target.closest("#aiUndo") && AIK.backup) { const o = AIK.backup; AIK.backup = null; closeModal(); loadFromObject(o, "replace"); toast("Modelo restaurado"); }
});
function specOfScene() {
  const r = (a) => a.map((v) => num(v));
  const bones = [];
  const cubeSpec = (el) => ({ name: el.name, from: r(el.from), to: r(el.to), color: el.faces.north.color || "#c9d4e8" });
  const rec = (arr, parent) => arr.forEach((n) => {
    if (S.groups[n.id]) {
      const g = S.groups[n.id];
      const b = { name: g.name, pivot: r(g.origin), parent: parent, cubes: (n.kids || []).filter((k) => S.elements[k.id]).map((k) => cubeSpec(S.elements[k.id])) };
      bones.push(b); rec((n.kids || []).filter((k) => S.groups[k.id]), g.name);
    }
  });
  rec(S.outliner, null);
  const loose = S.outliner.filter((n) => S.elements[n.id]).map((n) => cubeSpec(S.elements[n.id]));
  const out = { name: S.name, bones };
  if (loose.length) out.cubes = loose;
  return out;
}
function boneListText() {
  const out = [];
  const rec = (arr, par) => arr.forEach((n) => { if (S.groups[n.id]) { const g = S.groups[n.id]; out.push('"' + safeId(g.name) + '" (pivote [' + num(-g.origin[0]) + "," + num(g.origin[1]) + "," + num(g.origin[2]) + "]" + (par ? ", dentro de " + par : "") + ")"); rec((n.kids || []).filter((k) => S.groups[k.id]), safeId(g.name)); } });
  rec(S.outliner, null);
  return out.join("\n");
}
const AI_SPEC_EX = '{"name":"zorro","bones":[{"name":"cuerpo","pivot":[0,8,0],"parent":null,"cubes":[{"name":"torso","from":[-3,5,-6],"to":[3,11,5],"color":"#d9772b","faces":{"down":"#f3e6d3"}}]},{"name":"cabeza","pivot":[0,9,-6],"parent":"cuerpo","cubes":[{"name":"craneo","from":[-3,7,-11],"to":[3,13,-5],"color":"#d9772b","faces":{"north":"#f3e6d3"}}]}]}';
const AI_RULES = "Reglas del modelo:\n- Unidades en píxeles (16 px = 1 bloque). Eje Y arriba. El modelo mira hacia -Z, centrado en X=0 y Z=0 y apoya la base en Y=0.\n- Agrupa los cubos en huesos con el pivote en la articulación natural. Un hueso puede tener \"parent\" (nombre de otro hueso) o null.\n- Cada cubo lleva \"from\" [x,y,z] y \"to\" [x,y,z] con from menor que to en cada eje, y un \"color\" hex #rrggbb. Opcional: \"faces\" con colores por cara (north,south,east,west,up,down).\n- Sin texto fuera del JSON.\nFormato exacto (ejemplo):\n" + AI_SPEC_EX;
async function aiAsk(system, user, setSt, ctl) {
  const t0 = Date.now();
  const text = await FD_AICORE.complete([{ role: "system", content: system }, { role: "user", content: user }], { signal: ctl.signal, temperature: 0.4, onText: (t) => setSt("Escribiendo… " + FD_AICORE.stripThink(t).length + " caracteres · " + Math.round((Date.now() - t0) / 1000) + " s") });
  return FD_AICORE.extractJSON(text);
}
async function generateAI() {
  const st = $("#aiStat"), setSt = (t, err) => { if (st) { st.textContent = t; st.classList.toggle("err", !!err); } };
  const desc = LIB.prompt.trim();
  if (!desc) { setSt("Escribe primero lo que quieres.", true); return; }
  const kind = AIK.kind, ctl = new AbortController();
  LIB.ctl = ctl; LIB.busy = true; setBusy(true); setSt("Pensando…");
  try {
    if (kind === "new") {
      const H = +LIB.size || 32, N = { bajo: 14, medio: 28, alto: 48 }[LIB.detail] || 28;
      const spec = await aiAsk("Eres un modelador 3D de bloques para Minecraft Bedrock (estilo Blockbench). Respondes SOLO con un objeto JSON válido.\n" + AI_RULES,
        "Diseña: «" + desc + "».\nAltura total aproximada: " + H + " px. Usa como máximo " + N + " cubos y entre 3 y 12 huesos.", setSt, ctl);
      const n = buildFromSpec(spec, LIB.mode);
      LIB.busy = false; closeModal(); toast("Modelo generado: " + n + " cubos");
    } else if (kind === "edit") {
      const cur = specOfScene();
      const spec = await aiAsk("Eres un modelador 3D de bloques para Minecraft Bedrock. Recibes un modelo en JSON y una petición de cambio; devuelves el modelo COMPLETO ya modificado, en el mismo formato, conservando lo que no se pide cambiar. Respondes SOLO con JSON válido.\n" + AI_RULES,
        "Modelo actual:\n" + JSON.stringify(cur) + "\n\nCambio pedido: «" + desc + "»", setSt, ctl);
      AIK.backup = serialize();
      const n = buildFromSpec(spec, "replace");
      LIB.busy = false; closeModal(); toast("Modelo modificado: " + n + " cubos");
    } else {
      const bones = boneListText();
      const j = await aiAsk("Eres animador de Minecraft Bedrock. Creas animaciones en el formato 'bones' del archivo .animation.json (valores en grados para rotation, en píxeles para position y números para scale; las claves son segundos como texto). Usa SOLO los huesos de la lista, con sus nombres exactos. Respondes SOLO con JSON válido con esta forma:\n{\"name\":\"caminar\",\"length\":1,\"loop\":\"loop\",\"bones\":{\"pierna_izq\":{\"rotation\":{\"0\":[30,0,0],\"0.5\":[-30,0,0],\"1\":[30,0,0]}}}}\n\"loop\" puede ser \"loop\", \"once\" o \"hold\". Para animaciones en bucle el último keyframe repite el primero. Pocos keyframes, movimientos naturales.",
        "Huesos disponibles:\n" + bones + "\n\nAnimación pedida: «" + desc + "»", setSt, ctl);
      const key = "animation." + fileBase() + "." + safeId(j.name || "anim");
      const loop = j.loop === "loop" ? true : j.loop === "hold" ? "hold_on_last_frame" : false;
      const res = importAnimJSON({ animations: { [key]: { loop, animation_length: +j.length || 1, bones: j.bones || {} } } }, true);
      LIB.busy = false; closeModal(); setMode("animate");
      toast(res.count ? "Animación creada" + (res.missing ? " (" + res.missing + " huesos no coincidían)" : "") : "La IA no usó huesos del modelo");
    }
  } catch (e) {
    LIB.busy = false; setBusy(false);
    if (e && (e.name === "AbortError")) setSt("Cancelado.");
    else setSt("No se pudo completar: " + (e && e.message || "error") + (/HTTP|Failed to fetch|NetworkError/i.test(e && e.message || "") ? ". Revisa la configuración de la IA." : ""), true);
  }
}
