(function() {
  "use strict";
  const C = window.FD_MOBS_CORE, Mech = window.FD_MOBS_MECH, VW = window.FD_MOBS_VIEW, PAINT = window.FD_MOBS_PAINT;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const T = (s) => window.FD_I18N ? window.FD_I18N.t(s) : s;
  const numv = (el, d) => {
    const n = parseFloat(el.value);
    return isFinite(n) ? n : d;
  };
  function geoChoices(M) {
    const out = [];
    M.b.geo.forEach((f, fi) => {
      let j = null;
      try {
        j = C.parse(f.text);
      } catch (e) {
        return;
      }
      C.definesIds("geo", j).forEach((id) => out.push({ fi, id }));
    });
    return out;
  }
  function wantedGeo(M) {
    const choices = geoChoices(M);
    if (!choices.length) return null;
    if (M.geoSel) {
      const hit = choices.find((c) => c.fi === M.geoSel.fi && c.id === M.geoSel.id);
      if (hit) return hit;
    }
    const d = M.clientDesc();
    const want = d && d.geometry && (d.geometry.default || Object.values(d.geometry)[0]);
    return choices.find((c) => c.id === want) || choices[0];
  }
  function editGeo(text, id, fn) {
    const j = C.parse(text);
    let node = null;
    if (Array.isArray(j["minecraft:geometry"])) node = j["minecraft:geometry"].find((g) => g.description && g.description.identifier === id);
    else {
      const k = Object.keys(j).find((x) => x.split(":")[0] === id);
      node = k ? j[k] : null;
    }
    if (!node) throw new Error("geometry");
    node.bones = node.bones || [];
    fn(node.bones, node);
    return C.J(j);
  }
  function texIndexFor(M) {
    const d = M.clientDesc();
    const p = d && d.textures && (d.textures.default || Object.values(d.textures)[0]);
    const i = p ? M.b.tex.findIndex((t) => t.path.replace(/\.png$/i, "") === p) : -1;
    return i >= 0 ? i : M.b.tex.length ? 0 : -1;
  }
  function loadImg(src) {
    return new Promise((res) => {
      if (!src) return res(null);
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
  }
  function ensureTexture(M) {
    if (M.b.tex.length) return false;
    const d = M.clientDesc();
    const p = d && d.textures && (d.textures.default || Object.values(d.textures)[0]);
    if (!p) return false;
    const c = document.createElement("canvas");
    const g = M.geo ? C.parse(M.b.geo[0] ? M.b.geo[0].text : "{}") : null;
    let w = 64, h = 64;
    const m = M.b.geo[0] ? VW.parseModel(M.b.geo[0].text) : null;
    if (m) {
      w = m.texW;
      h = m.texH;
    }
    c.width = w;
    c.height = h;
    M.b.tex.push({ path: p + ".png", data: c.toDataURL("image/png") });
    return !!g || true;
  }
  function model(ctx) {
    const { M, el } = ctx;
    ctx.cleanup();
    const choice = wantedGeo(M);
    const anims = [];
    const d = M.clientDesc();
    const animDefs = {};
    M.b.anim.forEach((f) => {
      try {
        Object.assign(animDefs, C.parse(f.text).animations || {});
      } catch (e) {
      }
    });
    if (d && d.animations) Object.keys(d.animations).forEach((k) => {
      const id = d.animations[k];
      if (animDefs[id]) anims.push({ key: k, id });
    });
    Object.keys(animDefs).forEach((id) => {
      if (!anims.some((a) => a.id === id)) anims.push({ key: id.replace(/^animation\./, ""), id });
    });
    const choices = geoChoices(M);
    el.innerHTML = `<div class="mb-model">
<div class="mb-vp"><canvas id="mbCv"></canvas>
<div class="mb-vbar"><button class="mb-b" id="mbReset">Reset view</button><button class="mb-b" id="mbWire">Wireframe</button><button class="mb-b" id="mbShot">Screenshot</button></div>
<div class="mb-anim"><select id="mbAnim"><option value="">No animation</option>${anims.map((a) => `<option value="${esc(a.id)}" data-i18n-skip>${esc(a.key)}</option>`).join("")}</select><button class="mb-b" id="mbPlay">Play</button>
<label><span>Speed</span><input type="range" id="mbSpd" min="0" max="3" step="0.1" value="1"></label><label><span>Walk speed</span><input type="range" id="mbWalk" min="0" max="3" step="0.1" value="1"></label></div>
<div class="mb-hint">Drag to rotate, scroll or pinch to zoom, tap a part to select it.</div></div>
<div class="mb-panel">
${choices.length > 1 ? `<div class="mb-field"><label>Geometry</label><select id="mbGeoSel">${choices.map((c, i) => `<option value="${i}" data-i18n-skip${choice && c.fi === choice.fi && c.id === choice.id ? " selected" : ""}>${esc(c.id)}</option>`).join("")}</select></div>` : ""}
<h4>Bones</h4><div class="mb-bones" id="mbBones"></div>
<h4>Edit selected bone</h4>
<div class="mb-sel" id="mbSelName" data-i18n-skip></div>
<div class="mb-grid3"><div class="mb-field"><label>Origin X</label><input type="number" step="any" id="cOx" value="-4"></div><div class="mb-field"><label>Origin Y</label><input type="number" step="any" id="cOy" value="0"></div><div class="mb-field"><label>Origin Z</label><input type="number" step="any" id="cOz" value="-4"></div>
<div class="mb-field"><label>Width</label><input type="number" step="any" id="cSx" value="8"></div><div class="mb-field"><label>Height</label><input type="number" step="any" id="cSy" value="8"></div><div class="mb-field"><label>Depth</label><input type="number" step="any" id="cSz" value="8"></div>
<div class="mb-field"><label>UV U</label><input type="number" step="1" id="cU" value="0"></div><div class="mb-field"><label>UV V</label><input type="number" step="1" id="cV" value="0"></div><div class="mb-field"><label>Inflate</label><input type="number" step="any" id="cI" value="0"></div></div>
<div class="mb-chips"><button class="mb-b" id="mbAddCube">Add cube</button><button class="mb-b" id="mbDelCube">Remove last cube</button><button class="mb-b danger" id="mbDelBone">Delete bone</button></div>
<div class="mb-field"><label>New bone name</label><div class="mb-inl"><input type="text" id="mbNewBone" placeholder="tail" spellcheck="false" autocapitalize="off"><button class="mb-b" id="mbAddBone">Add bone</button></div></div>
<h4>Resize model</h4>
<div class="mb-inl"><input type="number" step="0.05" min="0.1" max="10" value="1.5" id="mbScale"><button class="mb-b" id="mbScaleGo">Resize</button></div>
<label class="mb-chk"><input type="checkbox" id="mbScaleBox" checked><span>Also resize the hitbox</span></label>
<h4>Geometry JSON</h4>
<textarea id="mbGeoTxt" class="mb-code" spellcheck="false" rows="12"></textarea><div class="mb-err" id="mbGeoErr"></div>
</div></div>`;
    const q = (s) => el.querySelector(s);
    if (!choice) {
      q(".mb-panel").innerHTML = `<div class="mb-empty">This mob has no geometry. Use the Files tab or add one from a vanilla base.</div>`;
      return;
    }
    let sel = M.selBone || null;
    const cv = q("#mbCv");
    const viewer = VW.create(cv, { onPick: (b) => {
      selectBone(b);
    } });
    ctx.onClean(() => viewer.destroy());
    M.geoSel = { fi: choice.fi, id: choice.id };
    const geoText = () => M.b.geo[choice.fi].text;
    q("#mbGeoTxt").value = geoText();
    const reload = () => {
      const m = viewer.setModel(geoText(), choice.id);
      drawBones();
      if (sel) viewer.select(sel);
      return m;
    };
    function drawBones() {
      const m = viewer.model, box = q("#mbBones");
      if (!m) {
        box.innerHTML = `<div class="mb-empty">Invalid geometry.</div>`;
        return;
      }
      box.innerHTML = m.bones.map((b) => `<div class="mb-bone${sel === b.name ? " on" : ""}" data-b="${esc(b.name)}"><button class="mb-eye${viewer.isHidden(b.name) ? " off" : ""}" data-eye="${esc(b.name)}" title="Show or hide">&#9673;</button><span class="mb-bn" data-i18n-skip>${esc(b.name)}</span><small data-i18n-skip>${b.cubes.length}</small></div>`).join("");
      q("#mbSelName").textContent = sel || "\u2014";
    }
    function selectBone(n) {
      sel = n;
      M.selBone = n;
      viewer.select(n);
      drawBones();
    }
    reload();
    viewer.setTexture(M.imgCache && M.imgCache.model);
    (async () => {
      const i = texIndexFor(M);
      if (i >= 0) {
        const im = await loadImg(M.b.tex[i].data);
        viewer.setTexture(im);
      }
    })();
    q("#mbBones").onclick = (e) => {
      const eye = e.target.closest("[data-eye]");
      if (eye) {
        viewer.setHidden(eye.dataset.eye, !viewer.isHidden(eye.dataset.eye));
        drawBones();
        return;
      }
      const b = e.target.closest("[data-b]");
      if (b) selectBone(b.dataset.b);
    };
    q("#mbReset").onclick = () => viewer.resetView();
    q("#mbWire").onclick = (e) => {
      const on = !e.currentTarget.classList.contains("on");
      e.currentTarget.classList.toggle("on", on);
      viewer.setWire(on);
    };
    q("#mbShot").onclick = () => {
      const a = document.createElement("a");
      a.href = viewer.snapshot();
      a.download = (M.cfg.name || M.b.id) + "_preview.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    q("#mbAnim").onchange = (e) => {
      const def = animDefs[e.target.value] || null;
      viewer.setAnimation(def);
      if (def && !viewer.playing) {
        viewer.play(true);
        q("#mbPlay").textContent = T("Pause");
      }
    };
    q("#mbPlay").onclick = (e) => {
      const p = viewer.play();
      e.currentTarget.textContent = T(p ? "Pause" : "Play");
    };
    q("#mbSpd").oninput = (e) => viewer.setSpeed(+e.target.value);
    q("#mbWalk").oninput = (e) => viewer.setWalk(+e.target.value);
    const gs = q("#mbGeoSel");
    if (gs) gs.onchange = () => {
      const c = choices[+gs.value];
      M.geoSel = { fi: c.fi, id: c.id };
      ctx.rerender();
    };
    const commit = (fn, okMsg) => {
      try {
        M.b.geo[choice.fi].text = editGeo(geoText(), choice.id, fn);
        q("#mbGeoTxt").value = geoText();
        q("#mbGeoErr").textContent = "";
        ctx.touch();
        reload();
        if (okMsg) ctx.toast(T(okMsg));
      } catch (e) {
        ctx.toast(T("Could not edit the geometry."));
      }
    };
    q("#mbAddCube").onclick = () => {
      if (!sel) return ctx.toast(T("Select a bone first."));
      const v = (id, d2) => numv(q(id), d2);
      const cube = { origin: [v("#cOx", 0), v("#cOy", 0), v("#cOz", 0)], size: [v("#cSx", 1), v("#cSy", 1), v("#cSz", 1)], uv: [v("#cU", 0), v("#cV", 0)] };
      if (v("#cI", 0)) cube.inflate = v("#cI", 0);
      commit((bones) => {
        const b = bones.find((x) => x.name === sel);
        if (b) {
          b.cubes = b.cubes || [];
          b.cubes.push(cube);
        }
      }, "Cube added.");
    };
    q("#mbDelCube").onclick = () => {
      if (!sel) return ctx.toast(T("Select a bone first."));
      commit((bones) => {
        const b = bones.find((x) => x.name === sel);
        if (b && b.cubes && b.cubes.length) b.cubes.pop();
      }, "Cube removed.");
    };
    q("#mbDelBone").onclick = () => {
      if (!sel) return ctx.toast(T("Select a bone first."));
      commit((bones) => {
        const i = bones.findIndex((x) => x.name === sel);
        if (i < 0) return;
        const par = bones[i].parent;
        bones.forEach((b) => {
          if (b.parent === sel) {
            if (par) b.parent = par;
            else delete b.parent;
          }
        });
        bones.splice(i, 1);
      }, "Bone deleted.");
      sel = null;
      M.selBone = null;
    };
    q("#mbAddBone").onclick = () => {
      const n = q("#mbNewBone").value.trim().replace(/[^A-Za-z0-9_]/g, "");
      if (!n) return ctx.toast(T("Type a bone name."));
      commit((bones) => {
        if (bones.some((b) => b.name.toLowerCase() === n.toLowerCase())) throw new Error("dup");
        const nb = { name: n, pivot: [0, 12, 0], cubes: [] };
        if (sel) nb.parent = sel;
        bones.push(nb);
      }, "Bone added.");
      q("#mbNewBone").value = "";
    };
    q("#mbScaleGo").onclick = () => {
      const k = numv(q("#mbScale"), 1);
      if (!(k > 0) || k === 1) return;
      try {
        M.b.geo[choice.fi].text = Mech.scaleModelText(geoText(), k);
        if (q("#mbScaleBox").checked && M.b.bp) {
          const j = C.parse(M.b.bp.text), cb = Mech.comps(j) && Mech.comps(j)["minecraft:collision_box"];
          if (cb) {
            cb.width = Math.round(cb.width * k * 100) / 100;
            cb.height = Math.round(cb.height * k * 100) / 100;
            M.b.bp.text = C.J(j);
          }
        }
        q("#mbGeoTxt").value = geoText();
        ctx.touch();
        reload();
        ctx.toast(T("Model resized."));
      } catch (e) {
        ctx.toast(T("Could not edit the geometry."));
      }
    };
    let timer = 0;
    q("#mbGeoTxt").oninput = (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          C.parse(e.target.value);
          q("#mbGeoErr").textContent = "";
          M.b.geo[choice.fi].text = e.target.value;
          ctx.touch();
          reload();
        } catch (err) {
          q("#mbGeoErr").textContent = String(err.message || err);
        }
      }, 450);
    };
  }
  async function texture(ctx) {
    const { M, el } = ctx;
    ctx.cleanup();
    ensureTexture(M);
    if (!M.b.tex.length) {
      el.innerHTML = `<div class="mb-empty">This mob does not reference a texture. Add a client entity with a texture first.</div>`;
      return;
    }
    let ti = M.texSel != null && M.b.tex[M.texSel] ? M.texSel : texIndexFor(M);
    if (ti < 0) ti = 0;
    M.texSel = ti;
    const choice = wantedGeo(M);
    const mdl = choice ? VW.parseModel(M.b.geo[choice.fi].text, choice.id) : null;
    el.innerHTML = `<div class="mb-tex">
<div class="mb-texbar">
<div class="mb-field"><label>Texture</label><select id="mbTexSel">${M.b.tex.map((t, i) => `<option value="${i}" data-i18n-skip${i === ti ? " selected" : ""}>${esc(t.path)}</option>`).join("")}</select></div>
<div class="mb-field"><label>Highlight bone</label><select id="mbTexBone"><option value="">All bones</option>${mdl ? mdl.bones.map((b) => `<option value="${esc(b.name)}" data-i18n-skip${M.selBone === b.name ? " selected" : ""}>${esc(b.name)}</option>`).join("") : ""}</select></div>
<div class="mb-texinfo" id="mbTexInfo"></div>
</div>
<div class="mb-texwrap"><div class="mb-paint" id="mbPaint"></div><div class="mb-prev"><canvas id="mbPv"></canvas><div class="mb-hint">Alt-click a face on the texture to select its bone.</div></div></div>
</div>`;
    const q = (s) => el.querySelector(s);
    const paint = PAINT.create(q("#mbPaint"), {
      texW: mdl ? mdl.texW : 64,
      texH: mdl ? mdl.texH : 64,
      name: () => (M.b.tex[ti].path.split("/").pop() || "texture").replace(/\.png$/i, ""),
      onChange(cvs, soft) {
        pv.setTexture(cvs);
        pv.invalidate();
        if (!soft) {
          M.b.tex[ti].data = paint.toDataURL();
          ctx.touch();
        }
      },
      onPickUv(b) {
        q("#mbTexBone").value = b;
        paint.select(b);
        pv.select(b);
        M.selBone = b;
      }
    });
    const pv = VW.create(q("#mbPv"));
    ctx.onClean(() => {
      paint.destroy();
      pv.destroy();
    });
    if (choice) pv.setModel(M.b.geo[choice.fi].text, choice.id);
    await paint.setImage(M.b.tex[ti].data);
    pv.setTexture(paint.canvas);
    if (mdl) paint.setRects(VW.uvRects(mdl), mdl.texW, mdl.texH);
    if (M.selBone) {
      paint.select(M.selBone);
      pv.select(M.selBone);
    }
    const info = () => {
      const [w, h] = paint.size;
      const bad = mdl && w / mdl.texW !== h / mdl.texH;
      q("#mbTexInfo").innerHTML = mdl ? `<span>${esc(T("Texture"))}: ${w}\xD7${h}</span><span>${esc(T("Model expects"))}: ${mdl.texW}\xD7${mdl.texH}</span>${bad ? `<span class="warn">${esc(T("The proportions do not match the model."))}</span>` : ""}` : `<span>${w}\xD7${h}</span>`;
    };
    info();
    q("#mbTexSel").onchange = (e) => {
      M.texSel = +e.target.value;
      ctx.rerender();
    };
    q("#mbTexBone").onchange = (e) => {
      paint.select(e.target.value);
      pv.select(e.target.value || null);
      M.selBone = e.target.value || null;
    };
    q("#mbPaint").addEventListener("pointerup", () => setTimeout(info, 60));
  }
  window.FD_MOBS_TABS = { model, texture, geoChoices, wantedGeo, editGeo, texIndexFor };
})();
