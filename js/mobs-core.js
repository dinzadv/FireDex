(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./mcresolve.js"));
  else root.FD_MOBS_CORE = factory(root.FD_MCRESOLVE);
})(typeof self !== "undefined" ? self : this, function(R) {
  "use strict";
  const parse = (t) => R.parseLoose(t);
  const J = (o) => JSON.stringify(o, null, 2).replace(/\[\s*(-?[\d.eE+-]+(?:,\s*-?[\d.eE+-]+)*)\s*\]/g, (m, a) => "[" + a.replace(/\s+/g, " ") + "]") + "\n";
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
  const strip = (id, pre) => String(id).startsWith(pre) ? String(id).slice(pre.length) : String(id);
  const safe = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
  const DIRS = {
    geo: ["resource_pack/models/entity/", "resource_pack/models/"],
    anim: ["resource_pack/animations/"],
    ctrl: ["resource_pack/animation_controllers/"],
    render: ["resource_pack/render_controllers/"]
  };
  const BP_TOP = ["entities", "spawn_rules", "loot_tables", "trading", "items", "recipes", "scripts", "blocks", "functions", "structures", "feature_rules", "features", "biomes", "dialogue"];
  const RP_TOP = ["entity", "models", "animations", "animation_controllers", "render_controllers", "textures", "texts", "sounds", "particles", "materials", "attachables", "ui", "fogs", "items", "blocks"];
  function definesIds(kind, j) {
    if (!isObj(j)) return [];
    if (kind === "geo") {
      if (Array.isArray(j["minecraft:geometry"])) return j["minecraft:geometry"].map((g) => g && g.description && g.description.identifier).filter(Boolean);
      return Object.keys(j).filter((k) => k.startsWith("geometry.")).map((k) => k.split(":")[0]);
    }
    const map = { anim: "animations", ctrl: "animation_controllers", render: "render_controllers" };
    return isObj(j[map[kind]]) ? Object.keys(j[map[kind]]) : [];
  }
  function geoDefs(j) {
    const out = {};
    if (!isObj(j)) return out;
    if (Array.isArray(j["minecraft:geometry"])) {
      j["minecraft:geometry"].forEach((g) => {
        const id = g && g.description && g.description.identifier;
        if (id) out[id] = { fmt: "new", key: id, obj: g, parent: null };
      });
      return out;
    }
    Object.keys(j).forEach((k) => {
      if (!k.startsWith("geometry.")) return;
      const p = k.split(":");
      out[p[0]] = { fmt: "legacy", key: k, obj: j[k], parent: p[1] || null };
    });
    return out;
  }
  function clientDesc(j) {
    const c = isObj(j) && j["minecraft:client_entity"];
    return c && c.description ? c.description : null;
  }
  function renderIds(desc) {
    return (desc && Array.isArray(desc.render_controllers) ? desc.render_controllers : []).map((r) => typeof r === "string" ? r : isObj(r) ? Object.keys(r)[0] : null).filter(Boolean);
  }
  function deepStrings(o, fn) {
    if (Array.isArray(o)) o.forEach((v, i) => {
      if (typeof v === "string") {
        const r = fn(v);
        if (r !== void 0) o[i] = r;
      } else deepStrings(v, fn);
    });
    else if (isObj(o)) Object.keys(o).forEach((k) => {
      if (typeof o[k] === "string") {
        const r = fn(o[k]);
        if (r !== void 0) o[k] = r;
      } else deepStrings(o[k], fn);
    });
    return o;
  }
  function refsOfBp(j) {
    const loot = [], trade = [];
    deepStrings(clone(j), (s) => {
      if (/^loot_tables\/.+\.json$/.test(s)) loot.push(s);
      else if (/^trading\/.+\.json$/.test(s)) trade.push(s);
    });
    return { loot: [...new Set(loot)], trade: [...new Set(trade)] };
  }
  async function tryText(P, rel) {
    if (P.has && !P.has(rel)) return null;
    try {
      return await P.text(rel);
    } catch (e) {
      return null;
    }
  }
  function candidates(kind, id) {
    const pre = { geo: "geometry.", anim: "animation.", ctrl: "controller.animation.", render: "controller.render." }[kind];
    const rest = strip(id, pre), parts = rest.split(".");
    const names = [...new Set([rest, parts[0], parts.slice(0, 2).join("."), parts[0].replace(/_v\d+$/, ""), parts[0] + "_v2", rest.replace(/\./g, "_")])];
    const suffix = { geo: [".geo.json", ".json"], anim: [".animation.json", ".json"], ctrl: [".animation_controllers.json", ".animation_controller.json", ".json"], render: [".render_controllers.json", ".json"] }[kind];
    const out = [];
    DIRS[kind].forEach((d) => names.forEach((n) => suffix.forEach((s) => out.push(d + n + s))));
    if (kind === "geo") out.push("resource_pack/models/mobs.json");
    return out;
  }
  async function findDef(P, kind, id) {
    P.reg = P.reg || {};
    const key = kind + "|" + id;
    const get = async (rel) => {
      P.parsed = P.parsed || {};
      if (P.parsed[rel]) return P.parsed[rel];
      const t = await tryText(P, rel);
      if (t == null) return null;
      let j = null;
      try {
        j = parse(t);
      } catch (e) {
        j = null;
      }
      if (!j) return null;
      P.parsed[rel] = j;
      definesIds(kind, j).forEach((i) => {
        P.reg[kind + "|" + i] = P.reg[kind + "|" + i] || rel;
      });
      return j;
    };
    if (P.index && P.index.ids && P.index.ids[id]) {
      const j = await get(P.index.ids[id]);
      if (j && definesIds(kind, j).includes(id)) return { path: P.index.ids[id], json: j };
    }
    if (P.reg[key]) return { path: P.reg[key], json: P.parsed[P.reg[key]] };
    for (const rel of candidates(kind, id)) {
      const j = await get(rel);
      if (j && definesIds(kind, j).includes(id)) return { path: rel, json: j };
    }
    const all = (P.list ? P.list(DIRS[kind]) : []).filter((r) => /\.json$/.test(r) && !(P.parsed && P.parsed[r]));
    const near = strip(id, "").split(".").join(" ");
    all.sort((a, b) => (near.includes(a.split("/").pop().split(".")[0]) ? 0 : 1) - (near.includes(b.split("/").pop().split(".")[0]) ? 0 : 1));
    for (let i = 0; i < all.length; i += 8) {
      await Promise.all(all.slice(i, i + 8).map(get));
      if (P.reg[key]) return { path: P.reg[key], json: P.parsed[P.reg[key]] };
    }
    return null;
  }
  async function collectGeo(P, ids, warns) {
    const defs = {}, queue = ids.slice();
    while (queue.length) {
      const id = queue.shift();
      if (defs[id]) continue;
      const f = await findDef(P, "geo", id);
      if (!f) {
        warns.push({ kind: "geo", id });
        continue;
      }
      const all = geoDefs(f.json);
      if (!all[id]) {
        warns.push({ kind: "geo", id });
        continue;
      }
      defs[id] = all[id];
      if (all[id].parent) queue.push(all[id].parent);
    }
    return defs;
  }
  function packGeo(defs, id) {
    const files = [];
    const legacy = Object.keys(defs).filter((k) => defs[k].fmt === "legacy"), modern = Object.keys(defs).filter((k) => defs[k].fmt === "new");
    if (legacy.length) {
      const o = { format_version: "1.8.0" };
      legacy.forEach((k) => {
        o[defs[k].key] = clone(defs[k].obj);
      });
      files.push({ path: "models/entity/" + id + ".geo.json", text: J(o) });
    }
    if (modern.length) {
      files.push({ path: "models/entity/" + id + (legacy.length ? ".v12" : "") + ".geo.json", text: J({ format_version: "1.12.0", "minecraft:geometry": modern.map((k) => clone(defs[k].obj)) }) });
    }
    return files;
  }
  async function collectNamed(P, kind, ids, warns) {
    const out = {}, ver = { v: null };
    for (const id of ids) {
      const f = await findDef(P, kind, id);
      const bag = { anim: "animations", ctrl: "animation_controllers", render: "render_controllers" }[kind];
      if (!f || !isObj(f.json[bag]) || !f.json[bag][id]) {
        warns.push({ kind, id });
        continue;
      }
      out[id] = clone(f.json[bag][id]);
      if (!ver.v && f.json.format_version) ver.v = f.json.format_version;
    }
    return { out, ver: ver.v };
  }
  async function resolveBundle(P, id, opt) {
    opt = opt || {};
    const b = { id, source: opt.source || "vanilla", bp: null, client: null, geo: [], tex: [], anim: [], ctrl: [], render: [], extra: [], warnings: [] };
    const bpRel = opt.bpRel || "behavior_pack/entities/" + id + ".json", clRel = opt.clRel || "resource_pack/entity/" + id + ".entity.json";
    const bpT = await tryText(P, bpRel), clT = await tryText(P, clRel);
    if (bpT == null && clT == null) throw new Error("missing:" + id);
    if (bpT != null) b.bp = { path: bpRel.replace(/^behavior_pack\//, ""), text: bpT };
    let desc = null, bpJ = null;
    if (clT != null) {
      b.client = { path: clRel.replace(/^resource_pack\//, ""), text: clT };
      try {
        desc = clientDesc(parse(clT));
      } catch (e) {
        b.warnings.push({ kind: "json", id: b.client.path });
      }
    }
    if (bpT != null) {
      try {
        bpJ = parse(bpT);
      } catch (e) {
        b.warnings.push({ kind: "json", id: b.bp.path });
      }
    }
    const warns = b.warnings;
    if (desc) {
      const gids = Object.values(desc.geometry || {}).filter((v) => typeof v === "string");
      const defs = await collectGeo(P, [...new Set(gids)], warns);
      b.geo = packGeo(defs, id);
      const animIds = [...new Set(Object.values(desc.animations || {}).filter((v) => typeof v === "string"))];
      const a = await collectNamed(P, "anim", animIds.filter((v) => !v.startsWith("controller.")), warns);
      if (Object.keys(a.out).length) b.anim = [{ path: "animations/" + id + ".animation.json", text: J({ format_version: a.ver || "1.8.0", animations: a.out }) }];
      const c = await collectNamed(P, "ctrl", animIds.filter((v) => v.startsWith("controller.")), warns);
      if (Object.keys(c.out).length) b.ctrl = [{ path: "animation_controllers/" + id + ".animation_controllers.json", text: J({ format_version: c.ver || "1.10.0", animation_controllers: c.out }) }];
      const r = await collectNamed(P, "render", renderIds(desc), warns);
      if (Object.keys(r.out).length) b.render = [{ path: "render_controllers/" + id + ".render_controllers.json", text: J({ format_version: r.ver || "1.8.0", render_controllers: r.out }) }];
      const seen = new Set();
      for (const p of Object.values(desc.textures || {})) {
        if (typeof p !== "string" || seen.has(p)) continue;
        seen.add(p);
        let data = null;
        try {
          data = await P.bin("resource_pack/" + p + ".png");
        } catch (e) {
          data = null;
        }
        if (data) b.tex.push({ path: p + ".png", data });
        else warns.push({ kind: "tex", id: p });
      }
    }
    if (bpJ) {
      const refs = refsOfBp(bpJ);
      for (const rel of refs.loot.concat(refs.trade)) {
        const t = await tryText(P, "behavior_pack/" + rel);
        if (t != null) b.extra.push({ pack: "bp", path: rel, text: t });
        else warns.push({ kind: "file", id: rel });
      }
      const ent = bpJ["minecraft:entity"], ident = ent && ent.description && ent.description.identifier;
      if (ident) {
        const sp = "spawn_rules/" + strip(ident, "minecraft:").replace(/^[^:]*:/, "") + ".json";
        const t = await tryText(P, "behavior_pack/" + sp);
        if (t != null) b.extra.push({ pack: "bp", path: sp, text: t });
      }
    }
    return b;
  }
  function identOf(b) {
    try {
      const j = parse(b.bp.text);
      return j["minecraft:entity"].description.identifier;
    } catch (e) {
      try {
        return clientDesc(parse(b.client.text)).identifier;
      } catch (e2) {
        return null;
      }
    }
  }
  function renameBundle(b, o) {
    const c = clone(b), full = o.ns + ":" + o.name, key = o.ns + "_" + o.name;
    const oldBase = b.id;
    const gm = {}, am = {}, rm = {}, tm = {}, pm = {};
    let desc = null, cj = null;
    if (c.client) {
      try {
        cj = parse(c.client.text);
        desc = clientDesc(cj);
      } catch (e) {
        cj = null;
      }
    }
    const gIds = [];
    c.geo.forEach((f) => {
      try {
        definesIds("geo", parse(f.text)).forEach((i) => gIds.push(i));
      } catch (e) {
      }
    });
    const primary = desc && desc.geometry && (desc.geometry.default || Object.values(desc.geometry)[0]);
    gIds.forEach((i) => {
      gm[i] = i === primary ? "geometry." + key : "geometry." + key + "." + strip(i, "geometry.");
    });
    const named = (kind, pre) => {
      c[kind].forEach((f) => {
        try {
          definesIds(kind, parse(f.text)).forEach((i) => {
            am[i] = pre + key + "." + strip(i, pre);
          });
        } catch (e) {
        }
      });
    };
    named("anim", "animation.");
    named("ctrl", "controller.animation.");
    c.render.forEach((f) => {
      try {
        definesIds("render", parse(f.text)).forEach((i) => {
          rm[i] = "controller.render." + key + "." + strip(i, "controller.render.");
        });
      } catch (e) {
      }
    });
    const used = new Set();
    c.tex.forEach((t) => {
      const base = t.path.split("/").pop().replace(/\.png$/i, "");
      let np = "textures/entity/" + o.name + "/" + base, n = 2;
      while (used.has(np)) np = "textures/entity/" + o.name + "/" + base + "_" + n++;
      used.add(np);
      tm[t.path.replace(/\.png$/i, "")] = np;
      t.path = np + ".png";
    });
    const renamePath = (p) => p.split("/").map((seg, i, a) => i === a.length - 1 ? seg.split(".").map((s2, k) => k === 0 && s2 === oldBase ? o.name : s2).join(".") : seg).join("/");
    c.geo.forEach((f) => {
      const j = parse(f.text);
      if (Array.isArray(j["minecraft:geometry"])) j["minecraft:geometry"].forEach((g) => {
        if (g.description && gm[g.description.identifier]) g.description.identifier = gm[g.description.identifier];
      });
      else {
        Object.keys(j).forEach((k) => {
          if (!k.startsWith("geometry.")) return;
          const p = k.split(":"), nk = (gm[p[0]] || p[0]) + (p[1] ? ":" + (gm[p[1]] || p[1]) : "");
          const v = j[k];
          delete j[k];
          j[nk] = v;
        });
      }
      f.text = J(j);
      f.path = renamePath(f.path);
    });
    const renameKeys = (arr, bag, map) => arr.forEach((f) => {
      const j = parse(f.text), src = j[bag] || {}, dst = {};
      Object.keys(src).forEach((k) => {
        dst[map[k] || k] = src[k];
      });
      j[bag] = dst;
      f.text = J(j);
      f.path = renamePath(f.path);
    });
    renameKeys(c.anim, "animations", am);
    renameKeys(c.ctrl, "animation_controllers", am);
    renameKeys(c.render, "render_controllers", rm);
    if (cj && desc) {
      desc.identifier = full;
      Object.keys(desc.geometry || {}).forEach((k) => {
        desc.geometry[k] = gm[desc.geometry[k]] || desc.geometry[k];
      });
      Object.keys(desc.animations || {}).forEach((k) => {
        desc.animations[k] = am[desc.animations[k]] || desc.animations[k];
      });
      Object.keys(desc.textures || {}).forEach((k) => {
        desc.textures[k] = tm[desc.textures[k]] || desc.textures[k];
      });
      if (Array.isArray(desc.render_controllers)) {
        desc.render_controllers = desc.render_controllers.map((r) => {
          if (typeof r === "string") return rm[r] || r;
          const k = Object.keys(r)[0];
          return { [rm[k] || k]: r[k] };
        });
      }
      if (o.egg) desc.spawn_egg = { base_color: o.egg.base, overlay_color: o.egg.overlay };
      else if (desc.spawn_egg && desc.spawn_egg.texture === void 0 && !desc.spawn_egg.base_color) delete desc.spawn_egg;
      c.client.text = J(cj);
      c.client.path = "entity/" + o.name + ".entity.json";
    }
    if (c.bp) {
      let bj = null;
      try {
        bj = parse(c.bp.text);
      } catch (e) {
        bj = null;
      }
      if (bj && bj["minecraft:entity"]) {
        const d = bj["minecraft:entity"].description = bj["minecraft:entity"].description || {};
        const prev = d.identifier;
        d.identifier = full;
        if (o.runtime && prev && /^minecraft:/.test(prev)) d.runtime_identifier = prev;
        let lootN = 0;
        c.extra.forEach((x) => {
          if (/^loot_tables\//.test(x.path)) pm[x.path] = "loot_tables/entities/" + o.name + (lootN++ ? "_" + lootN : "") + ".json";
          else if (/^trading\//.test(x.path)) pm[x.path] = "trading/" + o.name + "_" + x.path.split("/").pop();
        });
        deepStrings(bj, (s) => pm[s]);
        c.bp.text = J(bj);
      }
      c.bp.path = "entities/" + o.name + ".json";
    }
    c.extra.forEach((x) => {
      if (pm[x.path]) x.path = pm[x.path];
      else if (/^spawn_rules\//.test(x.path)) {
        try {
          const s = parse(x.text), r = s["minecraft:spawn_rules"];
          if (r && r.description) r.description.identifier = full;
          x.text = J(s);
        } catch (e) {
        }
        x.path = "spawn_rules/" + o.name + ".json";
      }
    });
    c.id = o.name;
    c.source = "new";
    return c;
  }
  function langLines(o) {
    const full = o.ns + ":" + o.name, en = o.display.en || o.name, es = o.display.es || en;
    return {
      en_US: ["entity." + full + ".name=" + en, "item.spawn_egg.entity." + full + ".name=Spawn " + en],
      es_ES: ["entity." + full + ".name=" + es, "item.spawn_egg.entity." + full + ".name=Generar " + es]
    };
  }
  function exportPlan(b, o) {
    const c = o.mode === "new" ? renameBundle(b, o) : b;
    const files = [];
    if (c.bp) files.push({ pack: "bp", path: c.bp.path, text: c.bp.text });
    if (c.client) files.push({ pack: "rp", path: c.client.path, text: c.client.text });
    ["geo", "anim", "ctrl", "render"].forEach((k) => c[k].forEach((f) => files.push({ pack: "rp", path: f.path, text: f.text })));
    c.tex.forEach((t) => files.push({ pack: "rp", path: t.path, data: t.data }));
    c.extra.forEach((x) => {
      if (/^spawn_rules\//.test(x.path) && o.mode === "new" && !o.includeSpawn) return;
      files.push({ pack: x.pack, path: x.path, text: x.text });
    });
    const lang = o.mode === "new" || o.lang ? langLines(o) : null;
    return { files, lang, bundle: c };
  }
  function validate(b) {
    const out = [];
    const bad = (m) => out.push(m);
    let bp = null, cl = null;
    if (b.bp) {
      try {
        bp = parse(b.bp.text);
      } catch (e) {
        bad({ sev: "error", msg: "Behavior JSON is not valid: " + e.message });
      }
    }
    if (b.client) {
      try {
        cl = parse(b.client.text);
      } catch (e) {
        bad({ sev: "error", msg: "Client entity JSON is not valid: " + e.message });
      }
    }
    ["geo", "anim", "ctrl", "render"].forEach((k) => b[k].forEach((f) => {
      try {
        parse(f.text);
      } catch (e) {
        bad({ sev: "error", msg: f.path + ": " + e.message });
      }
    }));
    b.extra.forEach((f) => {
      try {
        parse(f.text);
      } catch (e) {
        bad({ sev: "error", msg: f.path + ": " + e.message });
      }
    });
    const idRe = /^[a-z0-9_.-]+:[a-z0-9_.-]+$/;
    if (bp && bp["minecraft:entity"]) {
      const id = bp["minecraft:entity"].description && bp["minecraft:entity"].description.identifier;
      if (!id || !idRe.test(id)) bad({ sev: "error", msg: "Invalid behavior identifier." });
      if (cl) {
        const cd = clientDesc(cl);
        if (cd && cd.identifier !== id) bad({ sev: "warn", msg: "Behavior and client identifiers differ." });
      }
    } else if (b.bp && bp) bad({ sev: "error", msg: "Behavior file has no minecraft:entity." });
    if (cl) {
      const d = clientDesc(cl);
      if (!d) bad({ sev: "error", msg: "Client file has no minecraft:client_entity description." });
      else {
        const have = new Set();
        b.geo.forEach((f) => {
          try {
            definesIds("geo", parse(f.text)).forEach((i) => have.add(i));
          } catch (e) {
          }
        });
        Object.values(d.geometry || {}).forEach((g) => {
          if (!have.has(g)) bad({ sev: "warn", msg: "Geometry not found in the files: " + g });
        });
        const tex = new Set(b.tex.map((t) => t.path.replace(/\.png$/i, "")));
        Object.values(d.textures || {}).forEach((t) => {
          if (!tex.has(t)) bad({ sev: "warn", msg: "Texture not found: " + t });
        });
        const rcs = new Set();
        b.render.forEach((f) => {
          try {
            definesIds("render", parse(f.text)).forEach((i) => rcs.add(i));
          } catch (e) {
          }
        });
        renderIds(d).forEach((r) => {
          if (!rcs.has(r) && !/^controller\.render\.default$/.test(r)) bad({ sev: "warn", msg: "Render controller not found: " + r });
        });
      }
    }
    return out;
  }
  function relOf(name) {
    const parts = String(name).replace(/\\/g, "/").split("/");
    for (let i = 0; i < parts.length; i++) {
      if (BP_TOP.includes(parts[i]) || RP_TOP.includes(parts[i])) return parts.slice(i).join("/");
    }
    return null;
  }
  function classify(name, text) {
    const low = String(name).toLowerCase();
    if (/\.(png|tga)$/.test(low)) return { type: "tex", pack: "rp" };
    if (/\.lang$/.test(low)) return { type: "lang", pack: "rp" };
    if (!/\.json$/.test(low)) return null;
    let j = null;
    try {
      j = parse(text);
    } catch (e) {
      return null;
    }
    if (!isObj(j)) return null;
    if (j["minecraft:entity"]) return { type: "bp", pack: "bp", json: j };
    if (j["minecraft:client_entity"]) return { type: "client", pack: "rp", json: j };
    if (j["minecraft:spawn_rules"]) return { type: "spawn", pack: "bp", json: j };
    if (Array.isArray(j["minecraft:geometry"]) || Object.keys(j).some((k) => k.startsWith("geometry."))) return { type: "geo", pack: "rp", json: j };
    if (isObj(j.animation_controllers)) return { type: "ctrl", pack: "rp", json: j };
    if (isObj(j.render_controllers)) return { type: "render", pack: "rp", json: j };
    if (isObj(j.animations)) return { type: "anim", pack: "rp", json: j };
    if (Array.isArray(j.pools)) return { type: "loot", pack: "bp", json: j };
    if (Array.isArray(j.tiers)) return { type: "trade", pack: "bp", json: j };
    return null;
  }
  function importProvider(entries) {
    const files = {};
    entries.forEach((e) => {
      files[e.rel] = e;
    });
    return {
      files,
      has: (r) => !!files[r],
      text: async (r) => {
        if (!files[r] || files[r].text == null) throw new Error("x");
        return files[r].text;
      },
      bin: async (r) => {
        if (!files[r] || !files[r].data) throw new Error("x");
        return files[r].data;
      },
      list: (dirs) => Object.keys(files).filter((k) => dirs.some((d) => k.startsWith(d)))
    };
  }
  async function importEntries(entries) {
    const prepared = [];
    entries.forEach((e) => {
      const name = e.name, kind = classify(name, e.text || "");
      if (!kind) return;
      let rel = relOf(name);
      const base = String(name).split(/[\\/]/).pop();
      if (!rel) {
        const d = { bp: "entities/", client: "entity/", spawn: "spawn_rules/", geo: "models/entity/", ctrl: "animation_controllers/", render: "render_controllers/", anim: "animations/", loot: "loot_tables/entities/", trade: "trading/", tex: "textures/entity/", lang: "texts/" }[kind.type];
        rel = d + base;
      }
      prepared.push({ rel: (kind.pack === "bp" ? "behavior_pack/" : "resource_pack/") + rel, text: e.text, data: e.data, kind });
    });
    const P = importProvider(prepared);
    const bps = prepared.filter((p) => p.kind.type === "bp");
    const out = [];
    for (const p of bps) {
      let ident = null;
      try {
        ident = p.kind.json["minecraft:entity"].description.identifier;
      } catch (e) {
        ident = null;
      }
      if (!ident) continue;
      const short = ident.replace(/^[^:]*:/, "");
      const cl = prepared.find((q) => q.kind.type === "client" && clientDesc(q.kind.json) && clientDesc(q.kind.json).identifier === ident);
      const b = await resolveBundle(P, safe(short) || "mob", { source: "import", bpRel: p.rel, clRel: cl ? cl.rel : "resource_pack/entity/__none__" });
      b.ident = ident;
      b.warnings = b.warnings.filter((w) => !(w.kind === "file" && /^spawn_rules/.test(w.id)));
      const sp = prepared.find((q) => q.kind.type === "spawn" && q.kind.json["minecraft:spawn_rules"].description && q.kind.json["minecraft:spawn_rules"].description.identifier === ident);
      if (sp && !b.extra.some((x) => x.path === sp.rel.replace(/^behavior_pack\//, ""))) b.extra.push({ pack: "bp", path: sp.rel.replace(/^behavior_pack\//, ""), text: sp.text });
      out.push(b);
    }
    if (!out.length) {
      const cl = prepared.find((q) => q.kind.type === "client");
      if (cl) {
        const ident = clientDesc(cl.kind.json).identifier || "custom:mob";
        const b = await resolveBundle(P, safe(ident.replace(/^[^:]*:/, "")) || "mob", { source: "import", clRel: cl.rel, bpRel: "behavior_pack/__none__" });
        b.ident = ident;
        out.push(b);
      }
    }
    return out;
  }
  function newBundle(ns, name) {
    const full = ns + ":" + name, key = ns + "_" + name;
    const bp = { format_version: "1.21.50", "minecraft:entity": { description: { identifier: full, is_spawnable: true, is_summonable: true, is_experimental: false }, components: { "minecraft:type_family": { family: [name, "mob"] }, "minecraft:health": { value: 10, max: 10 }, "minecraft:movement": { value: 0.25 }, "minecraft:navigation.walk": { can_path_over_water: false, avoid_water: true }, "minecraft:movement.basic": {}, "minecraft:jump.static": {}, "minecraft:physics": {}, "minecraft:pushable": { is_pushable: true, is_pushable_by_piston: true }, "minecraft:collision_box": { width: 0.6, height: 1.8 }, "minecraft:behavior.float": { priority: 0 }, "minecraft:behavior.random_stroll": { priority: 6, speed_multiplier: 1 }, "minecraft:behavior.look_at_player": { priority: 7, look_distance: 6, probability: 0.02 }, "minecraft:behavior.random_look_around": { priority: 9 } } } };
    const cl = { format_version: "1.10.0", "minecraft:client_entity": { description: { identifier: full, materials: { default: "entity_alphatest" }, textures: { default: "textures/entity/" + name + "/" + name }, geometry: { default: "geometry." + key }, render_controllers: ["controller.render." + key], spawn_egg: { base_color: "#8577f8", overlay_color: "#14b8a6" } } } };
    const geo = { format_version: "1.12.0", "minecraft:geometry": [{ description: { identifier: "geometry." + key, texture_width: 64, texture_height: 64, visible_bounds_width: 2, visible_bounds_height: 3, visible_bounds_offset: [0, 1, 0] }, bones: [{ name: "body", pivot: [0, 12, 0], cubes: [{ origin: [-4, 12, -2], size: [8, 12, 4], uv: [16, 16] }] }, { name: "head", pivot: [0, 24, 0], cubes: [{ origin: [-4, 24, -4], size: [8, 8, 8], uv: [0, 0] }] }, { name: "leftArm", parent: "body", pivot: [5, 22, 0], cubes: [{ origin: [4, 12, -2], size: [4, 12, 4], uv: [40, 16] }] }, { name: "rightArm", parent: "body", pivot: [-5, 22, 0], cubes: [{ origin: [-8, 12, -2], size: [4, 12, 4], uv: [40, 16], mirror: true }] }, { name: "leftLeg", parent: "body", pivot: [1.9, 12, 0], cubes: [{ origin: [-0.1, 0, -2], size: [4, 12, 4], uv: [0, 16] }] }, { name: "rightLeg", parent: "body", pivot: [-1.9, 12, 0], cubes: [{ origin: [-3.9, 0, -2], size: [4, 12, 4], uv: [0, 16], mirror: true }] }] }] };
    const rc = { format_version: "1.8.0", render_controllers: { ["controller.render." + key]: { arrays: {}, geometry: "Geometry.default", materials: [{ "*": "Material.default" }], textures: ["Texture.default"] } } };
    return { id: name, source: "blank", bp: { path: "entities/" + name + ".json", text: J(bp) }, client: { path: "entity/" + name + ".entity.json", text: J(cl) }, geo: [{ path: "models/entity/" + name + ".geo.json", text: J(geo) }], tex: [], anim: [], ctrl: [], render: [{ path: "render_controllers/" + name + ".render_controllers.json", text: J(rc) }], extra: [], warnings: [] };
  }
  return { parse, J, clone, safe, strip, definesIds, geoDefs, clientDesc, renderIds, resolveBundle, renameBundle, exportPlan, validate, classify, importEntries, importProvider, newBundle, identOf, findDef, DIRS, relOf, langLines, isObj };
});
