function replaceTexture(img, name, t) {
  t = t || curTexObj() || S.textures[0];
  if (!t) {
    importTexture(img, name);
    return;
  }
  const w = clamp(img.naturalWidth || img.width, 1, 1024), h = clamp(img.naturalHeight || img.height, 1, 1024);
  t.w = w;
  t.h = h;
  const l = { id: uid(), name: "Imagen", canvas: newCanvas(w, h), visible: true, opacity: 1 };
  l.canvas.getContext("2d").drawImage(img, 0, 0, w, h);
  t.layers = [l];
  t.noBake = true;
  if (name) t.name = name;
  setupTexObj(t);
  S.curTex = t.id;
  S.curLayer = l.id;
  Object.values(S.elements).forEach((e) => {
    if (e.boxUv && DIRS.some((d) => e.faces[d].tex === t.id)) syncBox(e);
  });
  clearMats();
  rebuildScene();
  commit();
  refreshAll();
  if (typeof scheduleSave === "function") scheduleSave();
}
function texDataURL(t) {
  flushTex();
  return t.comp.toDataURL("image/png");
}
function pickImageFile() {
  return new Promise((res) => {
    const f = document.createElement("input");
    f.type = "file";
    f.accept = "image/png,image/jpeg,image/webp,image/*";
    f.onchange = () => res(f.files[0] || null);
    f.click();
  });
}
async function fileToImg(file) {
  const u = URL.createObjectURL(file);
  try {
    return await loadImg(u);
  } finally {
    URL.revokeObjectURL(u);
  }
}
function openTextureDialog() {
  const t = curTexObj() || S.textures[0];
  const proj = typeof FDP !== "undefined" && FDP.project ? treeFiles(FDP.project.root).filter((f) => /\.(png|jpe?g|webp)$/i.test(f.node.name) && /^data:image/.test(f.node.content || "")) : [];
  const linked = new Set((FDP && FDP.links && FDP.links.tex || []).map((n) => n.id));
  const cur = FDP && FDP.texNode ? FDP.texNode.id : null;
  proj.sort((a, b) => linked.has(b.node.id) - linked.has(a.node.id) || a.path.localeCompare(b.path));
  const prev = t ? texDataURL(t) : "";
  const list = proj.length ? '<div class="sec"><h4>Texturas del proyecto</h4><div class="texgrid">' + proj.map((f, i) => '<button class="texpick' + (f.node.id === cur ? " on" : "") + '" data-tp="' + i + '"><img src="' + f.node.content + '" alt=""><b>' + esc(f.node.name) + "</b><span>" + esc(f.path) + "</span>" + (linked.has(f.node.id) ? "<em>Vinculada</em>" : "") + "</button>").join("") + "</div></div>" : "";
  openModal(
    "Textura del modelo",
    '<div class="texcur"><div class="texprev" id="texDrop">' + (prev ? '<img src="' + prev + '" alt="">' : "<span>Sin textura</span>") + '</div><div class="texinfo"><b>' + esc(t ? t.name : "Sin textura") + "</b><span>" + (t ? t.w + " \xD7 " + t.h + " px" : "Importa o crea una") + "</span>" + (FDP && FDP.texNode ? "<span>Archivo: " + esc(relPathSafe(FDP.texNode)) + "</span>" : "") + '<div class="row wrap" style="margin-top:10px"><button class="btn pri" id="texRep">' + icon("upload", "sm") + 'Reemplazar con una imagen</button><button class="btn" id="texNew">' + icon("plus", "sm") + 'Nueva en blanco</button><button class="btn ghost" id="texDl">' + icon("download", "sm") + 'Descargar PNG</button></div><p class="hint" style="margin:8px 0 0">Tambi\xE9n puedes arrastrar una imagen sobre la vista previa. El tama\xF1o de la nueva imagen se adopta y las UV se mantienen.</p></div></div>' + list,
    '<button class="btn pri" data-close>Listo</button>'
  );
  const apply = async (file) => {
    if (!file) return;
    try {
      replaceTexture(await fileToImg(file), file.name.replace(/\.[^.]+$/, ""), t);
      toast("Textura reemplazada");
      closeModal();
      openTextureDialog();
    } catch (e) {
      toast("No se pudo leer la imagen");
    }
  };
  $("#texRep").onclick = async () => apply(await pickImageFile());
  $("#texNew").onclick = () => {
    const s = +prompt("Tama\xF1o (px, cuadrado)", t ? Math.max(t.w, t.h) : 64);
    if (!s) return;
    const n = makeTexture(t && t.name || "textura", clamp(s, 1, 1024), clamp(s, 1, 1024));
    n.noBake = true;
    S.textures.push(n);
    S.curTex = n.id;
    S.curLayer = n.layers[0].id;
    Object.values(S.elements).forEach((e) => DIRS.forEach((d) => {
      e.faces[d].tex = n.id;
    }));
    clearMats();
    rebuildScene();
    commit();
    refreshAll();
    if (FDP) FDP.texId = n.id;
    closeModal();
    toast("Textura nueva");
  };
  $("#texDl").onclick = () => {
    if (t) saveFile((t.name || "textura") + ".png", dataToBlob(texDataURL(t)));
  };
  const drop = $("#texDrop");
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => {
    e.preventDefault();
    drop.classList.add("over");
  }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("over")));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const f = e.dataTransfer.files[0];
    if (f && /^image\//.test(f.type)) apply(f);
  });
  drop.addEventListener("click", async () => apply(await pickImageFile()));
  $$(".texpick").forEach((b) => b.onclick = async () => {
    const f = proj[+b.dataset.tp];
    const img = await loadImg(f.node.content);
    replaceTexture(img, f.node.name.replace(/\.\w+$/, ""), t);
    FDP.texNode = f.node;
    toast("Ahora usa \xAB" + f.node.name + "\xBB");
    closeModal();
    openTextureDialog();
  });
}
function relPathSafe(n) {
  try {
    return relPath(n);
  } catch (e) {
    return n.name;
  }
}
function dataToBlob(url) {
  const p = url.split(","), m = /:(.*?);/.exec(p[0])[1], b = atob(p[1]), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new Blob([u], { type: m });
}
