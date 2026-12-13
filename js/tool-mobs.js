(function() {
  "use strict";
  const U = window.FD_UTIL, C = window.FD_MOBS_CORE, D = window.FD_MOBS_DATA, Mech = window.FD_MOBS_MECH, REPO = window.FD_MOBS_REPO, TABS = window.FD_MOBS_TABS;
  const VER = window.FD_VERSIONS || { minEngine: [1, 21, 50] };
  const T = (s) => window.FD_I18N ? window.FD_I18N.t(s) : s;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const lang = () => window.FD_I18N && window.FD_I18N.get() || "en";
  const PAGE = () => !!window.FD_PAGE_MODE;
  const NAME_RE = /^[a-z][a-z0-9_]{0,40}$/;
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="10" rx="1.5"/><path d="M9 9h.01M15 9h.01M8 14v3M16 14v3M6 20h4M14 20h4M12 14v2"/></svg>';
  const toast = (m) => {
    if (typeof showToast === "function") showToast(m);
  };
  let root = null, L = null, M = null, cleaners = [];
  const cleanup = () => {
    cleaners.forEach((f) => {
      try {
        f();
      } catch (e) {
      }
    });
    cleaners = [];
  };
  const mobName = (m) => lang() === "es" ? m.es : m.en;
  function open() {
    if (!PAGE() && typeof state !== "undefined" && state && state.id) {
      const go = () => {
        location.href = FD_URL("mobs/?id=") + encodeURIComponent(state.id);
      };
      saveState().then(go, go);
      return;
    }
    L = L || { mobs: [], cat: "all", q: "", tab: "mobs", loading: true, imported: [], busy: "" };
    M = null;
    showModal('<div class="modal mb-app" id="mbRoot"></div>', (el) => {
      root = el.querySelector("#mbRoot");
      renderList();
      REPO.list().then((l) => {
        L.mobs = l;
        L.loading = false;
        if (!M && root && document.body.contains(root)) renderList();
      });
    });
  }
  function closeTool(back) {
    cleanup();
    M = null;
    closeModal();
    if (PAGE()) {
      window.FD_PAGE_BACK();
      return;
    }
    if (back) showToolboxModal();
  }
  function originLabel() {
    const o = REPO.origin;
    return o === "local" ? "Local repository" : o === "cdn" ? "Mojang bedrock-samples (online)" : "Offline catalog";
  }
  function renderList() {
    cleanup();
    if (!root) return;
    const cats = [{ id: "all", en: "All", es: "Todos" }].concat(D.CATS);
    root.innerHTML = `<div class="mb-top"><button class="mb-ib" id="mbBack" title="Back">${UI_ICONS.back}</button><h3>Mob Studio</h3><span class="mb-origin">${esc(T(originLabel()))}</span><span class="mb-sp"></span><button class="mb-ib" id="mbX" title="Close">&#10005;</button></div>
<div class="mb-tabs"><button class="mb-tab${L.tab === "mobs" ? " on" : ""}" data-t="mobs">Minecraft mobs</button><button class="mb-tab${L.tab === "new" ? " on" : ""}" data-t="new">New mob</button><button class="mb-tab${L.tab === "import" ? " on" : ""}" data-t="import">Import</button></div>
<div class="mb-body" id="mbBody"></div>`;
    root.querySelector("#mbBack").onclick = () => closeTool(true);
    root.querySelector("#mbX").onclick = () => closeTool(false);
    root.querySelectorAll("[data-t]").forEach((b) => {
      b.onclick = () => {
        L.tab = b.dataset.t;
        renderList();
      };
    });
    const body = root.querySelector("#mbBody");
    if (L.busy) {
      body.innerHTML = `<div class="mb-loading"><div class="mb-spin"></div><p>${esc(T(L.busy))}</p></div>`;
      return;
    }
    if (L.tab === "mobs") listMobs(body, cats);
    else if (L.tab === "new") listNew(body);
    else listImport(body);
  }
  function listMobs(body, cats) {
    body.innerHTML = `<div class="mb-search"><input type="search" id="mbQ" placeholder="Search mobs..." value="${esc(L.q)}" autocomplete="off" spellcheck="false"></div>
<div class="mb-chips" id="mbCats">${cats.map((c) => `<button class="mb-chip${L.cat === c.id ? " on" : ""}" data-c="${c.id}">${esc(c[lang()] || c.en)}</button>`).join("")}</div>
<p class="mb-lead">Pick a Minecraft mob to edit it or use it as the base of a new one. Its model, texture, animations and behavior are loaded from Mojang's official samples.</p>
<div class="mb-gridm" id="mbGrid"></div>`;
    const grid = body.querySelector("#mbGrid");
    const draw = () => {
      const f = L.q.trim().toLowerCase();
      const list = L.mobs.filter((m) => (L.cat === "all" || m.cat === L.cat) && (!f || m.id.includes(f) || m.en.toLowerCase().includes(f) || m.es.toLowerCase().includes(f)));
      grid.innerHTML = L.loading ? `<div class="mb-loading"><div class="mb-spin"></div></div>` : list.length ? list.map((m) => `<button class="mb-card" data-i18n-skip data-id="${esc(m.id)}"><span class="mb-badge c-${m.cat}" data-i18n-skip>${esc(mobName(m).charAt(0).toUpperCase())}</span><span class="mb-cn" data-i18n-skip>${esc(mobName(m))}</span><small data-i18n-skip>${esc(m.id)}</small></button>`).join("") : `<div class="mb-empty">No mobs found.</div>`;
    };
    draw();
    body.querySelector("#mbQ").oninput = (e) => {
      L.q = e.target.value;
      draw();
    };
    body.querySelector("#mbCats").onclick = (e) => {
      const b = e.target.closest("[data-c]");
      if (b) {
        L.cat = b.dataset.c;
        renderList();
      }
    };
    grid.onclick = (e) => {
      const c = e.target.closest("[data-id]");
      if (c) loadVanilla(c.dataset.id);
    };
  }
  async function loadVanilla(id) {
    L.busy = "Loading the mob files...";
    renderList();
    try {
      const b = await REPO.load(id);
      L.busy = "";
      startEditor(b);
    } catch (e) {
      L.busy = "";
      renderList();
      toast(T("Could not load this mob. Check your connection or the /mc/mobs repository."));
    }
  }
  function listNew(body) {
    body.innerHTML = `<p class="mb-lead">Create a brand-new mob. Start from a blank humanoid or copy any Minecraft mob and make it yours.</p>
<div class="mb-form">
<div class="mb-field"><label>Namespace</label><input type="text" id="nNs" value="fd" maxlength="20" spellcheck="false" autocapitalize="off"></div>
<div class="mb-field"><label>Mob ID</label><input type="text" id="nId" value="my_mob" maxlength="40" spellcheck="false" autocapitalize="off"></div>
<div class="mb-field"><label>Display name (English)</label><input type="text" id="nEn" value="My Mob"></div>
<div class="mb-field"><label>Display name (Spanish)</label><input type="text" id="nEs" value="Mi mob"></div>
<div class="mb-field"><label>Start from</label><select id="nBase"><option value="">Blank humanoid</option>${L.mobs.map((m) => `<option value="${esc(m.id)}" data-i18n-skip>${esc(mobName(m))}</option>`).join("")}</select></div>
<button class="mb-b primary" id="nGo">Create mob</button></div>`;
    body.querySelector("#nGo").onclick = async () => {
      const ns = body.querySelector("#nNs").value.trim().toLowerCase(), id = body.querySelector("#nId").value.trim().toLowerCase();
      if (!NAME_RE.test(ns) || !NAME_RE.test(id)) return toast(T("Use lowercase letters, numbers and underscores. Start with a letter."));
      if (ns === "minecraft") return toast(T("The namespace cannot be minecraft."));
      const display = { en: body.querySelector("#nEn").value.trim() || id, es: body.querySelector("#nEs").value.trim() || id };
      const base = body.querySelector("#nBase").value;
      if (!base) {
        const b = C.newBundle(ns, id);
        startEditor(b, { ns, name: id, display, mode: "keep" });
        return;
      }
      L.busy = "Loading the mob files...";
      renderList();
      try {
        const b = await REPO.load(base);
        L.busy = "";
        startEditor(b, { ns, name: id, display, mode: "new" });
      } catch (e) {
        L.busy = "";
        renderList();
        toast(T("Could not load this mob. Check your connection or the /mc/mobs repository."));
      }
    };
  }
  function listImport(body) {
    body.innerHTML = `<p class="mb-lead">Import a mob you already have: an .mcaddon, .mcpack or .zip, or loose files (behavior entity, client entity, geometry, animations, render controller, texture).</p>
<label class="mb-drop" id="mbDrop"><input type="file" id="mbFiles" multiple hidden accept=".zip,.mcaddon,.mcpack,.json,.png,.tga,.lang"><span>Choose files or drop them here</span></label>
<div class="mb-gridm" id="mbImp">${L.imported.map((b, i) => `<button class="mb-card" data-i18n-skip data-i="${i}"><span class="mb-badge c-other">+</span><span class="mb-cn" data-i18n-skip>${esc(b.ident || b.id)}</span><small data-i18n-skip>${b.geo.length + b.anim.length + b.ctrl.length + b.render.length + b.tex.length + 2}</small></button>`).join("")}</div>`;
    const take = async (files) => {
      L.busy = "Reading files...";
      renderList();
      try {
        const entries = await readFiles(files);
        const bundles = await C.importEntries(entries);
        L.imported = bundles;
        L.busy = "";
        if (!bundles.length) {
          renderList();
          toast(T("No mob found in those files."));
          return;
        }
        if (bundles.length === 1) {
          startEditor(bundles[0]);
          return;
        }
        renderList();
      } catch (e) {
        L.busy = "";
        renderList();
        toast(T("Could not read those files."));
      }
    };
    body.querySelector("#mbFiles").onchange = (e) => take([...e.target.files]);
    const drop = body.querySelector("#mbDrop");
    drop.ondragover = (e) => {
      e.preventDefault();
      drop.classList.add("over");
    };
    drop.ondragleave = () => drop.classList.remove("over");
    drop.ondrop = (e) => {
      e.preventDefault();
      drop.classList.remove("over");
      take([...e.dataTransfer.files]);
    };
    body.querySelector("#mbImp").onclick = (e) => {
      const c = e.target.closest("[data-i]");
      if (c) startEditor(L.imported[+c.dataset.i]);
    };
  }
  const readText = (f) => f.text().then((t) => t.replace(/^\uFEFF/, ""));
  async function readFiles(files) {
    const out = [];
    const walkZip = async (zip, prefix, depth) => {
      for (const name of Object.keys(zip.files)) {
        const z = zip.files[name];
        if (z.dir) continue;
        const low = name.toLowerCase();
        if (/\.(zip|mcpack|mcaddon)$/.test(low) && depth < 2) {
          await walkZip(await JSZip.loadAsync(await z.async("arraybuffer")), prefix + name + "/", depth + 1);
          continue;
        }
        if (/\.(png|tga)$/.test(low)) out.push({ name: prefix + name, data: /\.png$/.test(low) ? "data:image/png;base64," + await z.async("base64") : null });
        else if (/\.(json|lang)$/.test(low)) out.push({ name: prefix + name, text: (await z.async("string")).replace(/^\uFEFF/, "") });
      }
    };
    for (const f of files) {
      const low = f.name.toLowerCase();
      if (/\.(zip|mcpack|mcaddon)$/.test(low)) await walkZip(await JSZip.loadAsync(f), "", 0);
      else if (/\.png$/.test(low)) out.push({ name: f.webkitRelativePath || f.name, data: await new Promise((r) => {
        const fr = new FileReader();
        fr.onload = () => r(fr.result);
        fr.readAsDataURL(f);
      }) });
      else if (/\.(json|lang)$/.test(low)) out.push({ name: f.webkitRelativePath || f.name, text: await readText(f) });
    }
    return out.filter((e) => e.text != null || e.data);
  }
  function clientDescOf(b) {
    if (!b.client) return null;
    try {
      return C.clientDesc(C.parse(b.client.text));
    } catch (e) {
      return null;
    }
  }
  function startEditor(bundle, init) {
    cleanup();
    const b = C.clone(bundle);
    init = init || {};
    const info = D.mobInfo(b.id);
    let ns = init.ns, name = init.name;
    const ident = b.ident || C.identOf(b) || "";
    if (!ns) {
      if (b.source === "vanilla") {
        ns = "fd";
        name = C.safe("my_" + b.id);
      } else {
        const p = ident.split(":");
        ns = C.safe(p[0]) || "fd";
        name = C.safe(p[1] || b.id) || "mob";
      }
    }
    const cd = clientDescOf(b);
    const egg = cd && cd.spawn_egg && cd.spawn_egg.base_color ? { base: cd.spawn_egg.base_color, overlay: cd.spawn_egg.overlay_color || "#ffffff" } : { base: "#8577f8", overlay: "#14b8a6" };
    M = {
      b,
      tab: "overview",
      dirty: false,
      selBone: null,
      geoSel: null,
      texSel: null,
      loot: null,
      spawnEdited: false,
      cfg: { mode: init.mode || (b.source === "vanilla" ? "new" : "keep"), ns, name, display: init.display || { en: info.en && b.source === "vanilla" ? "My " + info.en : name, es: info.es && b.source === "vanilla" ? "Mi " + info.es.toLowerCase() : name }, runtime: false, egg, eggOn: true, includeSpawn: false, vanillaId: b.source === "vanilla" ? b.id : null },
      clientDesc: () => clientDescOf(M.b)
    };
    if (b.source === "blank") M.cfg.display = init.display || M.cfg.display;
    renderEditor();
  }
  const TAB_LIST = [["overview", "Overview"], ["model", "Model"], ["texture", "Texture"], ["behavior", "Behavior"], ["files", "Files"], ["export", "Export"]];
  function finalIdent() {
    const c = M.cfg;
    if (c.mode === "new") return c.ns + ":" + c.name;
    return C.identOf(M.b) || "";
  }
  function renderEditor() {
    cleanup();
    const probs = C.validate(M.b), errs = probs.filter((p) => p.sev === "error").length;
    root.innerHTML = `<div class="mb-top"><button class="mb-ib" id="mbBack" title="Back">${UI_ICONS.back}</button><h3 data-i18n-skip>${esc(mobName(D.mobInfo(M.cfg.vanillaId || M.b.id)) || M.b.id)}</h3><span class="mb-origin" data-i18n-skip>${esc(finalIdent())}</span><span class="mb-sp"></span>${errs ? `<span class="mb-badge-err">${errs}</span>` : ""}<button class="mb-b primary" id="mbAdd">Add to project</button><button class="mb-ib" id="mbX" title="Close">&#10005;</button></div>
<div class="mb-tabs">${TAB_LIST.map((t) => `<button class="mb-tab${M.tab === t[0] ? " on" : ""}" data-t="${t[0]}">${t[1]}</button>`).join("")}</div>
<div class="mb-body mb-edit" id="mbBody"></div>`;
    root.querySelector("#mbBack").onclick = () => {
      if (M.dirty && !confirm("Discard your changes to this mob?")) return;
      cleanup();
      M = null;
      renderList();
    };
    root.querySelector("#mbX").onclick = () => {
      if (M.dirty && !confirm("Discard your changes to this mob?")) return;
      closeTool(false);
    };
    root.querySelector("#mbAdd").onclick = () => addToProject();
    root.querySelectorAll("[data-t]").forEach((b) => {
      b.onclick = () => {
        M.tab = b.dataset.t;
        renderEditor();
      };
    });
    renderTab();
  }
  const ctx = {
    get M() {
      return M;
    },
    get el() {
      return root.querySelector("#mbBody");
    },
    cleanup,
    onClean: (f) => cleaners.push(f),
    rerender: () => renderTab(),
    touch: () => {
      M.dirty = true;
      refreshBadge();
    },
    toast: (m) => toast(m)
  };
  function refreshBadge() {
    if (!root) return;
    const n = C.validate(M.b).filter((p) => p.sev === "error").length;
    let el = root.querySelector(".mb-badge-err");
    if (n && !el) {
      el = document.createElement("span");
      el.className = "mb-badge-err";
      root.querySelector(".mb-sp").after(el);
    }
    if (el) {
      if (n) el.textContent = n;
      else el.remove();
    }
  }
  function renderTab() {
    cleanup();
    const t = M.tab;
    if (t === "overview") tabOverview();
    else if (t === "model") TABS.model(ctx);
    else if (t === "texture") TABS.texture(ctx);
    else if (t === "behavior") tabBehavior();
    else if (t === "files") tabFiles();
    else tabExport();
  }
  function warnText(w) {
    const k = { geo: "Geometry not found", tex: "Texture not found", anim: "Animation not found", ctrl: "Animation controller not found", render: "Render controller not found", file: "File not found", json: "Invalid JSON" }[w.kind] || "Problem";
    return T(k) + ": " + w.id;
  }
  function tabOverview() {
    const el = ctx.el, c = M.cfg, hasSpawn = M.b.extra.some((x) => /^spawn_rules\//.test(x.path));
    const vanilla = M.b.source === "vanilla";
    const modes = vanilla ? [["new", "Create a new mob based on it", "Copies everything with new identifiers. Vanilla stays untouched."], ["override", "Modify the vanilla mob", "Overrides the original mob in your world with your changes."]] : [["keep", "Keep identifiers as they are", "Add the mob to your project exactly as it is."], ["new", "Rename as a new mob", "Copies everything with a new namespace and ID."]];
    const probs = C.validate(M.b);
    const files = [];
    if (M.b.bp) files.push("BP/" + M.b.bp.path);
    if (M.b.client) files.push("RP/" + M.b.client.path);
    ["geo", "anim", "ctrl", "render"].forEach((k) => M.b[k].forEach((f) => files.push("RP/" + f.path)));
    M.b.tex.forEach((t) => files.push("RP/" + t.path));
    M.b.extra.forEach((x) => files.push((x.pack === "bp" ? "BP/" : "RP/") + x.path));
    el.innerHTML = `<div class="mb-cols">
<div class="mb-col">
<h4>What do you want to do?</h4>
<div class="mb-modes">${modes.map((m) => `<label class="mb-mode${c.mode === m[0] ? " on" : ""}"><input type="radio" name="mbMode" value="${m[0]}"${c.mode === m[0] ? " checked" : ""}><b>${m[1]}</b><small>${m[2]}</small></label>`).join("")}</div>
<div id="mbNew" ${c.mode === "new" ? "" : "hidden"}>
<div class="mb-grid2"><div class="mb-field"><label>Namespace</label><input type="text" id="oNs" value="${esc(c.ns)}" maxlength="20" spellcheck="false" autocapitalize="off"></div><div class="mb-field"><label>Mob ID</label><input type="text" id="oName" value="${esc(c.name)}" maxlength="40" spellcheck="false" autocapitalize="off"></div>
<div class="mb-field"><label>Display name (English)</label><input type="text" id="oEn" value="${esc(c.display.en)}"></div><div class="mb-field"><label>Display name (Spanish)</label><input type="text" id="oEs" value="${esc(c.display.es)}"></div></div>
${vanilla ? `<label class="mb-chk"><input type="checkbox" id="oRt"${c.runtime ? " checked" : ""}><span>Inherit hard-coded behavior of the original mob (runtime_identifier)</span></label>` : ""}
${hasSpawn ? `<label class="mb-chk"><input type="checkbox" id="oSp"${c.includeSpawn ? " checked" : ""}><span>Include natural spawning</span></label>` : ""}
<div class="mb-grid2"><div class="mb-field"><label>Spawn egg color</label><input type="color" id="oEg1" value="${esc(c.egg.base)}"></div><div class="mb-field"><label>Spawn egg dots</label><input type="color" id="oEg2" value="${esc(c.egg.overlay)}"></div></div>
</div>
<p class="mb-hint">Identifier: <code data-i18n-skip id="oIdent">${esc(finalIdent())}</code></p>
</div>
<div class="mb-col">
<h4>Files</h4><div class="mb-files">${files.map((f) => `<div data-i18n-skip>${esc(f)}</div>`).join("") || `<div class="mb-empty">No files.</div>`}</div>
${M.b.warnings.length ? `<h4>Not found in the repository</h4><div class="mb-probs">${M.b.warnings.map((w) => `<div class="warn" data-i18n-skip>${esc(warnText(w))}</div>`).join("")}</div>` : ""}
<h4>Checks</h4><div class="mb-probs">${probs.length ? probs.map((p) => `<div class="${p.sev === "error" ? "err" : "warn"}" data-i18n-skip>${esc(T(p.msg.split(":")[0]) + (p.msg.includes(":") ? ":" + p.msg.split(":").slice(1).join(":") : ""))}</div>`).join("") : `<div class="ok">Everything looks good.</div>`}</div>
</div></div>`;
    const q = (s) => el.querySelector(s);
    el.querySelectorAll("[name=mbMode]").forEach((r) => {
      r.onchange = () => {
        c.mode = r.value;
        M.dirty = true;
        renderEditor();
      };
    });
    const upd = () => {
      const e = q("#oIdent");
      if (e) e.textContent = finalIdent();
      const t = root.querySelector(".mb-origin");
      if (t) t.textContent = finalIdent();
    };
    const bind = (sel, fn) => {
      const e = q(sel);
      if (e) e.oninput = () => {
        fn(e);
        M.dirty = true;
        upd();
      };
    };
    bind("#oNs", (e) => {
      c.ns = e.value.trim().toLowerCase();
    });
    bind("#oName", (e) => {
      c.name = e.value.trim().toLowerCase();
    });
    bind("#oEn", (e) => {
      c.display.en = e.value;
    });
    bind("#oEs", (e) => {
      c.display.es = e.value;
    });
    bind("#oEg1", (e) => {
      c.egg.base = e.value;
    });
    bind("#oEg2", (e) => {
      c.egg.overlay = e.value;
    });
    const rt = q("#oRt");
    if (rt) rt.onchange = () => {
      c.runtime = rt.checked;
    };
    const sp = q("#oSp");
    if (sp) sp.onchange = () => {
      c.includeSpawn = sp.checked;
    };
  }
  function bpJson() {
    if (!M.b.bp) return null;
    try {
      const j = C.parse(M.b.bp.text);
      return j && j["minecraft:entity"] ? j : null;
    } catch (e) {
      return null;
    }
  }
  function saveBp(j) {
    M.b.bp.text = C.J(j);
    M.dirty = true;
    refreshBadge();
  }
  function mutate(fn, rerender) {
    const j = bpJson();
    if (!j) return;
    fn(j);
    saveBp(j);
    if (rerender) {
      const sc = ctx.el.scrollTop;
      renderTab();
      ctx.el.scrollTop = sc;
    }
  }
  function lootPath(j) {
    const c = Mech.comps(j), t = c && c["minecraft:loot"] && c["minecraft:loot"].table;
    return typeof t === "string" ? t : null;
  }
  function tabBehavior() {
    const el = ctx.el;
    const j = bpJson();
    if (!M.b.bp) {
      el.innerHTML = `<div class="mb-empty">This mob has no behavior file.</div>`;
      return;
    }
    if (!j) {
      el.innerHTML = `<div class="mb-cols"><div class="mb-col"><div class="mb-empty">The behavior JSON has errors. Fix them in the editor on the right to use the mechanics.</div></div><div class="mb-col"><textarea id="bpTxt" class="mb-code" spellcheck="false" rows="26"></textarea><div class="mb-err" id="bpErr"></div></div></div>`;
      el.querySelector("#bpTxt").value = M.b.bp.text;
      wireRaw();
      return;
    }
    const st = Mech.readStats(j), fam = Mech.getFamily(j);
    const lp = lootPath(j), lx = lp ? M.b.extra.find((x) => x.path === lp) : null;
    let lootJ = null;
    if (lx) {
      try {
        lootJ = C.parse(lx.text);
      } catch (e) {
        lootJ = null;
      }
    }
    const lootData = Mech.rowsFromLoot(lootJ);
    if (!M.loot) M.loot = { rows: lootData.rows.length ? lootData.rows : [{ item: "minecraft:iron_ingot", min: 1, max: 2, weight: 1 }], rolls: lootData.rolls };
    const spx = M.b.extra.find((x) => /^spawn_rules\//.test(x.path));
    let spJ = null;
    if (spx) {
      try {
        spJ = C.parse(spx.text);
      } catch (e) {
        spJ = null;
      }
    }
    const sp = Mech.formFromSpawn(spJ);
    el.innerHTML = `<div class="mb-cols">
<div class="mb-col">
<h4>Presets</h4><div class="mb-chips">${D.PRESETS.map((p) => `<button class="mb-b" data-preset="${p.id}">${lang() === "es" ? esc(p.es) : esc(p.en)}</button>`).join("")}</div>
<h4>Stats</h4>
<div class="mb-stats">${D.STATS.map((s) => `<div class="mb-field"><label>${esc(s.en)}</label><input type="number" data-stat="${s.id}" min="${s.min}" max="${s.max}" step="${s.step}" placeholder="${s.def}" value="${st[s.id] != null ? st[s.id] : ""}"></div>`).join("")}
<div class="mb-field"><label>Hitbox width</label><input type="number" id="boxW" step="0.1" min="0.1" placeholder="0.6" value="${st.boxW != null ? st.boxW : ""}"></div><div class="mb-field"><label>Hitbox height</label><input type="number" id="boxH" step="0.1" min="0.1" placeholder="1.8" value="${st.boxH != null ? st.boxH : ""}"></div>
<div class="mb-field"><label>XP dropped</label><input type="number" id="xpN" min="0" max="500" step="1" placeholder="0" value="${Mech.getXp(j) || ""}"></div></div>
<h4>Abilities</h4>
${D.TOGGLES.map((t) => `<label class="mb-chk"><input type="checkbox" data-tg="${t.id}"${Mech.hasToggle(j, t.id) ? " checked" : ""}><span>${esc(t.en)}</span></label>`).join("")}
<label class="mb-chk"><input type="checkbox" id="flSp"${Mech.getFlag(j, "is_spawnable") ? " checked" : ""}><span>Has a spawn egg and can be spawned</span></label>
<label class="mb-chk"><input type="checkbox" id="flSu"${Mech.getFlag(j, "is_summonable") ? " checked" : ""}><span>Can be summoned with /summon</span></label>
<div class="mb-field"><label>Families (comma separated)</label><input type="text" id="famTxt" value="${esc(fam.join(", "))}" spellcheck="false" autocapitalize="off"></div>
<h4>AI goals</h4>
<div class="mb-goals">${D.GOALS.map((g) => {
      const s = Mech.goalState(j, g.id);
      return `<div class="mb-goal"><label class="mb-chk"><input type="checkbox" data-goal="${g.id}"${s.on ? " checked" : ""}><span>${esc(g.en)}</span></label><input type="number" data-prio="${g.id}" min="0" max="20" value="${s.priority}" title="Priority"></div>`;
    }).join("")}</div>
<p class="mb-hint">Lower priority numbers run first.</p>
<h4>Loot</h4>
<div id="lootRows">${M.loot.rows.map((r, i) => `<div class="mb-lootrow"><input type="text" data-l="item" data-i="${i}" value="${esc(r.item)}" placeholder="minecraft:bone" spellcheck="false" autocapitalize="off"><input type="number" data-l="min" data-i="${i}" min="0" value="${r.min}" title="Min"><input type="number" data-l="max" data-i="${i}" min="0" value="${r.max}" title="Max"><input type="number" data-l="weight" data-i="${i}" min="1" value="${r.weight}" title="Weight"><button class="mb-ib" data-ldel="${i}">&#10005;</button></div>`).join("")}</div>
<div class="mb-chips"><button class="mb-b" id="lootAdd">Add item</button><div class="mb-field inl"><label>Rolls</label><input type="number" id="lootRolls" min="1" value="${M.loot.rolls}"></div><button class="mb-b primary" id="lootSave">Save loot table</button><button class="mb-b" id="lootClear">Remove loot</button></div>
<h4>Natural spawning</h4>
<label class="mb-chk"><input type="checkbox" id="spOn"${spx ? " checked" : ""}><span>Spawns naturally in the world</span></label>
<div id="spForm" ${spx ? "" : "hidden"}>
<div class="mb-grid2"><div class="mb-field"><label>Group</label><select id="spPop">${D.POP.map((p) => `<option value="${p}"${sp.pop === p ? " selected" : ""} data-i18n-skip>${p}</option>`).join("")}</select></div><div class="mb-field"><label>Weight</label><input type="number" id="spW" min="1" value="${sp.weight}"></div>
<div class="mb-field"><label>Min group size</label><input type="number" id="spMin" min="1" value="${sp.minHerd}"></div><div class="mb-field"><label>Max group size</label><input type="number" id="spMax" min="1" value="${sp.maxHerd}"></div>
<div class="mb-field"><label>Min light</label><input type="number" id="spLmin" min="0" max="15" value="${sp.lightMin}"></div><div class="mb-field"><label>Max light</label><input type="number" id="spLmax" min="0" max="15" value="${sp.lightMax}"></div>
<div class="mb-field"><label>Density limit</label><input type="number" id="spDen" min="1" value="${sp.density}"></div></div>
<label class="mb-chk"><input type="checkbox" id="spSurf"${sp.surface ? " checked" : ""}><span>On the surface</span></label><label class="mb-chk"><input type="checkbox" id="spUnder"${sp.underground ? " checked" : ""}><span>Underground</span></label>
<div class="mb-field"><label>Biome tags</label><div class="mb-chips" id="spBiomes">${D.BIOME_TAGS.map((b) => `<button class="mb-chip${sp.biomes.includes(b) ? " on" : ""}" data-bio="${b}" data-i18n-skip>${b}</button>`).join("")}</div></div>
<div class="mb-field"><label>Blocks it spawns on</label><div class="mb-chips" id="spBlocks">${D.SPAWN_BLOCKS.map((b) => `<button class="mb-chip${sp.blocks.includes(b) ? " on" : ""}" data-blk="${b}" data-i18n-skip>${b.replace("minecraft:", "")}</button>`).join("")}</div></div>
<button class="mb-b primary" id="spSave">Save spawn rules</button></div>
</div>
<div class="mb-col"><h4>Behavior JSON</h4><textarea id="bpTxt" class="mb-code" spellcheck="false" rows="30"></textarea><div class="mb-err" id="bpErr"></div><div class="mb-chips"><button class="mb-b" id="bpFmt">Format</button></div></div>
</div>`;
    const q = (s) => el.querySelector(s);
    q("#bpTxt").value = M.b.bp.text;
    wireRaw();
    el.querySelectorAll("[data-preset]").forEach((b) => {
      b.onclick = () => mutate((jj) => Mech.applyPreset(jj, b.dataset.preset), true);
    });
    el.querySelectorAll("[data-stat]").forEach((i) => {
      i.onchange = () => mutate((jj) => Mech.setStat(jj, i.dataset.stat, i.value === "" ? null : parseFloat(i.value)), true);
    });
    const box = () => mutate((jj) => Mech.setBox(jj, parseFloat(q("#boxW").value), parseFloat(q("#boxH").value)), true);
    q("#boxW").onchange = box;
    q("#boxH").onchange = box;
    q("#xpN").onchange = (e) => mutate((jj) => Mech.setXp(jj, parseInt(e.target.value, 10) || 0), true);
    el.querySelectorAll("[data-tg]").forEach((i) => {
      i.onchange = () => mutate((jj) => Mech.setToggle(jj, i.dataset.tg, i.checked), true);
    });
    q("#flSp").onchange = (e) => mutate((jj) => Mech.setFlag(jj, "is_spawnable", e.target.checked), true);
    q("#flSu").onchange = (e) => mutate((jj) => Mech.setFlag(jj, "is_summonable", e.target.checked), true);
    q("#famTxt").onchange = (e) => mutate((jj) => Mech.setFamily(jj, e.target.value.split(",").map((x) => x.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""))), true);
    el.querySelectorAll("[data-goal]").forEach((i) => {
      i.onchange = () => mutate((jj) => Mech.setGoal(jj, i.dataset.goal, i.checked, parseInt(q(`[data-prio="${i.dataset.goal}"]`).value, 10)), true);
    });
    el.querySelectorAll("[data-prio]").forEach((i) => {
      i.onchange = () => {
        const on = q(`[data-goal="${i.dataset.prio}"]`).checked;
        if (on) mutate((jj) => Mech.setGoal(jj, i.dataset.prio, true, parseInt(i.value, 10) || 0), true);
      };
    });
    el.querySelectorAll("[data-l]").forEach((i) => {
      i.oninput = () => {
        const r = M.loot.rows[+i.dataset.i];
        r[i.dataset.l] = i.dataset.l === "item" ? i.value.trim() : parseFloat(i.value) || 0;
      };
    });
    el.querySelectorAll("[data-ldel]").forEach((b) => {
      b.onclick = () => {
        M.loot.rows.splice(+b.dataset.ldel, 1);
        renderTab();
      };
    });
    q("#lootAdd").onclick = () => {
      M.loot.rows.push({ item: "", min: 1, max: 1, weight: 1 });
      renderTab();
    };
    q("#lootRolls").oninput = (e) => {
      M.loot.rolls = parseInt(e.target.value, 10) || 1;
    };
    q("#lootSave").onclick = () => {
      const data = Mech.lootFromRows(M.loot.rows, M.loot.rolls);
      if (!data.pools[0].entries.length) return toast(T("Add at least one item."));
      const p = "loot_tables/entities/" + M.b.id + ".json", path = lp || p;
      const ex = M.b.extra.find((x) => x.path === path);
      if (ex) ex.text = C.J(data);
      else M.b.extra.push({ pack: "bp", path, text: C.J(data) });
      mutate((jj) => {
        Mech.comps(jj)["minecraft:loot"] = { table: path };
      }, true);
      toast(T("Loot table saved."));
    };
    q("#lootClear").onclick = () => {
      M.b.extra = M.b.extra.filter((x) => x.path !== lp);
      M.loot = null;
      mutate((jj) => {
        delete Mech.comps(jj)["minecraft:loot"];
      }, true);
    };
    const spf = () => ({
      pop: q("#spPop").value,
      weight: q("#spW").value,
      minHerd: q("#spMin").value,
      maxHerd: q("#spMax").value,
      lightMin: q("#spLmin").value,
      lightMax: q("#spLmax").value,
      density: q("#spDen").value,
      surface: q("#spSurf").checked,
      underground: q("#spUnder").checked,
      biomes: [...el.querySelectorAll("[data-bio].on")].map((b) => b.dataset.bio),
      blocks: [...el.querySelectorAll("[data-blk].on")].map((b) => b.dataset.blk)
    });
    q("#spOn").onchange = (e) => {
      if (e.target.checked) {
        q("#spForm").hidden = false;
        return;
      }
      M.b.extra = M.b.extra.filter((x) => !/^spawn_rules\//.test(x.path));
      M.dirty = true;
      renderTab();
    };
    q("#spBiomes").onclick = (e) => {
      const b = e.target.closest("[data-bio]");
      if (b) b.classList.toggle("on");
    };
    q("#spBlocks").onclick = (e) => {
      const b = e.target.closest("[data-blk]");
      if (b) b.classList.toggle("on");
    };
    q("#spSave").onclick = () => {
      const jj = bpJson(), ident = jj && jj["minecraft:entity"].description.identifier;
      if (!ident) return;
      const data = Mech.spawnFromForm(ident, spf()), path = spx ? spx.path : "spawn_rules/" + M.b.id + ".json";
      if (spx) spx.text = C.J(data);
      else M.b.extra.push({ pack: "bp", path, text: C.J(data) });
      M.cfg.includeSpawn = true;
      M.dirty = true;
      toast(T("Spawn rules saved."));
      renderTab();
    };
  }
  function wireRaw() {
    const el = ctx.el;
    const tx = el.querySelector("#bpTxt"), er = el.querySelector("#bpErr");
    let timer = 0;
    tx.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          const j = C.parse(tx.value);
          er.textContent = "";
          M.b.bp.text = tx.value;
          M.dirty = true;
          refreshBadge();
          if (j && j["minecraft:entity"]) tx.dataset.ok = "1";
        } catch (e) {
          er.textContent = String(e.message || e);
        }
      }, 500);
    };
    tx.onblur = () => {
      try {
        C.parse(tx.value);
      } catch (e) {
        return;
      }
      if (M.tab === "behavior" && tx.dataset.ok === "1") {
        delete tx.dataset.ok;
        const sc = el.scrollTop;
        renderTab();
        el.scrollTop = sc;
      }
    };
    const f = el.querySelector("#bpFmt");
    if (f) f.onclick = () => {
      try {
        tx.value = C.J(C.parse(tx.value));
        M.b.bp.text = tx.value;
        er.textContent = "";
      } catch (e) {
        er.textContent = String(e.message || e);
      }
    };
  }
  function textFiles() {
    const out = [];
    if (M.b.bp) out.push({ label: "BP/" + M.b.bp.path, ref: M.b.bp });
    if (M.b.client) out.push({ label: "RP/" + M.b.client.path, ref: M.b.client });
    ["geo", "anim", "ctrl", "render"].forEach((k) => M.b[k].forEach((f) => out.push({ label: "RP/" + f.path, ref: f })));
    M.b.extra.forEach((x) => out.push({ label: (x.pack === "bp" ? "BP/" : "RP/") + x.path, ref: x }));
    return out;
  }
  function tabFiles() {
    const el = ctx.el, list = textFiles();
    if (!list.length) {
      el.innerHTML = `<div class="mb-empty">No files.</div>`;
      return;
    }
    const idx = Math.min(M.fileSel || 0, list.length - 1);
    el.innerHTML = `<div class="mb-files-tab"><div class="mb-field"><label>File</label><select id="fSel">${list.map((f, i) => `<option value="${i}"${i === idx ? " selected" : ""} data-i18n-skip>${esc(f.label)}</option>`).join("")}</select></div>
<textarea id="fTxt" class="mb-code" spellcheck="false" rows="28"></textarea><div class="mb-err" id="fErr"></div><div class="mb-chips"><button class="mb-b" id="fFmt">Format</button></div></div>`;
    const q = (s) => el.querySelector(s), tx = q("#fTxt");
    tx.value = list[idx].ref.text;
    let timer = 0;
    tx.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          C.parse(tx.value);
          q("#fErr").textContent = "";
        } catch (e) {
          q("#fErr").textContent = String(e.message || e);
        }
        list[idx].ref.text = tx.value;
        M.dirty = true;
        refreshBadge();
      }, 450);
    };
    q("#fSel").onchange = (e) => {
      M.fileSel = +e.target.value;
      renderTab();
    };
    q("#fFmt").onclick = () => {
      try {
        tx.value = C.J(C.parse(tx.value));
        list[idx].ref.text = tx.value;
        q("#fErr").textContent = "";
      } catch (e) {
        q("#fErr").textContent = String(e.message || e);
      }
    };
  }
  function planOpts() {
    const c = M.cfg;
    return { mode: c.mode, ns: c.ns, name: c.name, display: c.display, runtime: c.runtime, includeSpawn: c.includeSpawn || M.b.source === "blank" || M.spawnEdited, lang: M.b.source === "blank", egg: c.eggOn ? c.egg : null };
  }
  function validateCfg() {
    const c = M.cfg;
    if (c.mode !== "new") return true;
    if (!NAME_RE.test(c.ns) || !NAME_RE.test(c.name)) {
      toast(T("Use lowercase letters, numbers and underscores. Start with a letter."));
      return false;
    }
    if (c.ns === "minecraft") {
      toast(T("The namespace cannot be minecraft."));
      return false;
    }
    return true;
  }
  function nodeExists(folder, rel) {
    const parts = rel.split("/"), file = parts.pop();
    let cur = folder;
    for (const p of parts) {
      cur = (cur.children || []).find((x) => x.type === "folder" && x.name === p);
      if (!cur) return false;
    }
    return !!(cur.children || []).find((x) => x.type === "file" && x.name === file);
  }
  function tabExport() {
    const el = ctx.el;
    const errs = C.validate(M.b).filter((p) => p.sev === "error");
    let plan = null;
    try {
      plan = C.exportPlan(M.b, planOpts());
    } catch (e) {
      plan = null;
    }
    const packs = U.findPacks();
    const id = plan ? C.identOf(plan.bundle) || finalIdent() : finalIdent();
    el.innerHTML = `<div class="mb-cols"><div class="mb-col">
<h4>Add to your project</h4>
<p class="mb-lead">The files are written into your behavior pack and resource pack. Missing packs are created for you.</p>
${errs.length ? `<div class="mb-probs">${errs.map((p) => `<div class="err" data-i18n-skip>${esc(p.msg)}</div>`).join("")}</div>` : ""}
<div class="mb-chips"><button class="mb-b primary" id="xAdd">Add to project</button><button class="mb-b" id="xMc">Download .mcaddon</button><button class="mb-b" id="xZip">Download .zip</button></div>
<h4>Test it in game</h4>
<div class="an-cmd mb-cmd"><code data-i18n-skip>/summon ${esc(id)}</code><button class="mb-b" data-copy="/summon ${esc(id)}">Copy</button></div>
${M.cfg.mode === "new" || M.b.source !== "vanilla" ? `<div class="an-cmd mb-cmd"><code data-i18n-skip>/give @s ${esc(id)}_spawn_egg</code><button class="mb-b" data-copy="/give @s ${esc(id)}_spawn_egg">Copy</button></div>` : ""}
<p class="mb-hint">Activate both packs in the world and enable the Holiday Creator or Beta APIs only if your content needs them.</p>
</div><div class="mb-col"><h4>Files that will be written</h4><div class="mb-files">${plan ? plan.files.map((f) => `<div data-i18n-skip><span class="${packs[f.pack] && nodeExists(packs[f.pack].folder, f.path) ? "upd" : "new"}">${packs[f.pack] && nodeExists(packs[f.pack].folder, f.path) ? "~" : "+"}</span> ${f.pack.toUpperCase()}/${esc(f.path)}</div>`).join("") : ""}${plan && plan.lang ? `<div data-i18n-skip><span class="new">+</span> RP/texts/en_US.lang</div><div data-i18n-skip><span class="new">+</span> RP/texts/es_ES.lang</div>` : ""}</div></div></div>`;
    el.querySelector("#xAdd").onclick = addToProject;
    el.querySelector("#xMc").onclick = () => downloadPack("mcaddon");
    el.querySelector("#xZip").onclick = () => downloadPack("zip");
    el.querySelectorAll("[data-copy]").forEach((b) => {
      b.onclick = () => {
        copyToClipboard(b.dataset.copy);
        toast(T("Copied"));
      };
    });
  }
  function mergeLang(node, lines) {
    const have = (node.content || "").split(/\r?\n/).filter(Boolean);
    lines.forEach((line) => {
      const k = line.split("=")[0], i = have.findIndex((l) => l.startsWith(k + "="));
      if (i >= 0) have[i] = line;
      else have.push(line);
    });
    node.content = have.join("\n") + "\n";
  }
  function addToProject() {
    if (!validateCfg()) return;
    if (typeof state === "undefined" || !state || !state.root) return toast(T("Open a project first."));
    const errs = C.validate(M.b).filter((p) => p.sev === "error");
    if (errs.length && !confirm("Some files have JSON errors. Add them anyway?")) return;
    let plan;
    try {
      plan = C.exportPlan(M.b, planOpts());
    } catch (e) {
      return toast(T("Could not prepare the files. Check the JSON of every file."));
    }
    const bp = U.ensurePack("bp"), rp = U.ensurePack("rp"), written = [];
    plan.files.forEach((f) => {
      const pack = f.pack === "bp" ? bp : rp;
      const r = U.getFile(f.path, pack.folder);
      r.node.content = f.data != null ? f.data : f.text;
      written.push(f.pack.toUpperCase() + "/" + f.path);
    });
    if (plan.lang) {
      ["en_US", "es_ES"].forEach((l) => mergeLang(U.getFile("texts/" + l + ".lang", rp.folder).node, plan.lang[l]));
      const lj = U.getFile("texts/languages.json", rp.folder);
      if (lj.created) lj.node.content = C.J(["en_US", "es_ES"]);
    }
    render();
    saveState();
    M.dirty = false;
    toast(T("Added {0} files to your project.").replace("{0}", written.length));
  }
  async function downloadPack(kind) {
    if (!validateCfg()) return;
    let plan;
    try {
      plan = C.exportPlan(M.b, planOpts());
    } catch (e) {
      return toast(T("Could not prepare the files. Check the JSON of every file."));
    }
    const base = (M.cfg.mode === "new" ? M.cfg.name : C.safe(M.b.id)) || "mob";
    const zip = new JSZip();
    const mk = (type, other) => ({ format_version: 2, header: { name: base + (type === "data" ? " BP" : " RP"), description: "Made with FireDex Mob Studio", uuid: U.uuid(), version: [1, 0, 0], min_engine_version: (VER.minEngine || [1, 21, 50]).slice() }, modules: [{ type, uuid: U.uuid(), version: [1, 0, 0] }] });
    const bm = mk("data"), rm = mk("resources");
    bm.dependencies = [{ uuid: rm.header.uuid, version: [1, 0, 0] }];
    rm.dependencies = [{ uuid: bm.header.uuid, version: [1, 0, 0] }];
    const put = (pre, p, f) => {
      if (f.data != null) zip.file(pre + "/" + p, f.data.split(",")[1], { base64: true });
      else zip.file(pre + "/" + p, f.text);
    };
    zip.file(base + "_BP/manifest.json", C.J(bm));
    zip.file(base + "_RP/manifest.json", C.J(rm));
    plan.files.forEach((f) => put(base + (f.pack === "bp" ? "_BP" : "_RP"), f.path, f));
    if (plan.lang) {
      zip.file(base + "_RP/texts/en_US.lang", plan.lang.en_US.join("\n") + "\n");
      zip.file(base + "_RP/texts/es_ES.lang", plan.lang.es_ES.join("\n") + "\n");
      zip.file(base + "_RP/texts/languages.json", C.J(["en_US", "es_ES"]));
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = base + "." + kind;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
  }
  document.addEventListener("fd-lang", () => {
    if (root && document.body.contains(root) && !M && !L.busy) renderList();
  });
  TOOLBOX_TOOLS.push({
    id: "mobs",
    name: "Mob Studio",
    desc: "Edit any Minecraft mob or create new ones: 3D model, texture, behavior, loot and spawning, ready to export.",
    icon: ICON,
    onOpen: open
  });
  window.FD_MOBS_UI = { open };
})();
