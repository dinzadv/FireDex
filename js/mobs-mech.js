(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./mobs-core.js"), require("./mobs-data.js"));
  else root.FD_MOBS_MECH = factory(root.FD_MOBS_CORE, root.FD_MOBS_DATA);
})(typeof self !== "undefined" ? self : this, function(C, D) {
  "use strict";
  function entityOf(j) {
    return j && j["minecraft:entity"] ? j["minecraft:entity"] : null;
  }
  function comps(j) {
    const e = entityOf(j);
    if (!e) return null;
    e.components = e.components || {};
    return e.components;
  }
  function readStats(j) {
    const c = comps(j) || {}, out = {};
    D.STATS.forEach((s) => {
      const v = c[s.comp] ? s.get(c[s.comp]) : void 0;
      out[s.id] = typeof v === "number" ? v : null;
    });
    const cb = c["minecraft:collision_box"];
    out.boxW = cb && typeof cb.width === "number" ? cb.width : null;
    out.boxH = cb && typeof cb.height === "number" ? cb.height : null;
    return out;
  }
  function setStat(j, id, v) {
    const c = comps(j), s = D.STATS.find((x) => x.id === id);
    if (!c || !s) return;
    if (v === null || v === void 0 || Number.isNaN(v)) delete c[s.comp];
    else c[s.comp] = s.set(v);
  }
  function setBox(j, w, h) {
    const c = comps(j);
    if (!c) return;
    if (!w || !h) delete c["minecraft:collision_box"];
    else c["minecraft:collision_box"] = { width: w, height: h };
  }
  function applyPreset(j, id) {
    const p = D.PRESETS.find((x) => x.id === id);
    if (!p) return;
    Object.keys(p.v).forEach((k) => setStat(j, k, p.v[k]));
  }
  function hasToggle(j, id) {
    const c = comps(j) || {}, t = D.TOGGLES.find((x) => x.id === id);
    return !!(t && c[t.key] !== void 0 && c[t.key] !== false);
  }
  function setToggle(j, id, on) {
    const c = comps(j), t = D.TOGGLES.find((x) => x.id === id);
    if (!c || !t) return;
    if (on) {
      if (c[t.key] === void 0) c[t.key] = t.val();
    } else delete c[t.key];
  }
  function goalState(j, id) {
    const c = comps(j) || {}, g = D.GOALS.find((x) => x.id === id);
    if (!g || !c[g.key]) return { on: false, priority: g ? g.p : 0 };
    return { on: true, priority: typeof c[g.key].priority === "number" ? c[g.key].priority : g.p };
  }
  function setGoal(j, id, on, priority) {
    const c = comps(j), g = D.GOALS.find((x) => x.id === id);
    if (!c || !g) return;
    if (on) {
      if (!c[g.key]) c[g.key] = C.clone(g.def);
      if (typeof priority === "number") c[g.key].priority = priority;
      if (g.needs) Object.keys(g.needs).forEach((k) => {
        if (!c[k]) c[k] = C.clone(g.needs[k]);
      });
    } else delete c[g.key];
  }
  function setFlag(j, key, v) {
    const e = entityOf(j);
    if (!e) return;
    e.description = e.description || {};
    e.description[key] = !!v;
  }
  function getFlag(j, key) {
    const e = entityOf(j);
    return !!(e && e.description && e.description[key]);
  }
  function setFamily(j, list) {
    const c = comps(j);
    if (!c) return;
    const f = list.filter(Boolean);
    if (f.length) c["minecraft:type_family"] = { family: f };
    else delete c["minecraft:type_family"];
  }
  function getFamily(j) {
    const c = comps(j) || {};
    return c["minecraft:type_family"] && Array.isArray(c["minecraft:type_family"].family) ? c["minecraft:type_family"].family : [];
  }
  function setXp(j, n) {
    const c = comps(j);
    if (!c) return;
    if (n > 0) c["minecraft:experience_reward"] = { on_death: "query.last_hit_by_player ? " + n + " : 0" };
    else delete c["minecraft:experience_reward"];
  }
  function getXp(j) {
    const c = comps(j) || {}, r = c["minecraft:experience_reward"];
    const m = r && typeof r.on_death === "string" ? /\?\s*(\d+)\s*:/.exec(r.on_death) || /^(\d+)$/.exec(r.on_death.trim()) : null;
    return m ? +m[1] : 0;
  }
  function lootFromRows(rows, rolls) {
    const entries = rows.filter((r) => r.item).map((r) => {
      const e = { type: "item", name: r.item.includes(":") ? r.item : "minecraft:" + r.item, weight: Math.max(1, +r.weight || 1) };
      const mn = Math.max(0, +r.min || 1), mx = Math.max(mn, +r.max || mn);
      e.functions = [{ function: "set_count", count: mn === mx ? mn : { min: mn, max: mx } }];
      return e;
    });
    return { pools: [{ rolls: Math.max(1, +rolls || 1), entries }] };
  }
  function rowsFromLoot(j) {
    const rows = [];
    let rolls = 1;
    if (!j || !Array.isArray(j.pools)) return { rows, rolls };
    j.pools.forEach((p, i) => {
      if (i === 0 && typeof p.rolls === "number") rolls = p.rolls;
      (p.entries || []).forEach((e) => {
        if (e.type !== "item" || !e.name) return;
        let mn = 1, mx = 1;
        (e.functions || []).forEach((f) => {
          if (f.function === "set_count") {
            if (typeof f.count === "number") mn = mx = f.count;
            else if (f.count && typeof f.count === "object") {
              mn = f.count.min != null ? f.count.min : 1;
              mx = f.count.max != null ? f.count.max : mn;
            }
          }
        });
        rows.push({ item: e.name, min: mn, max: mx, weight: e.weight || 1 });
      });
    });
    return { rows, rolls };
  }
  function spawnFromForm(identifier, f) {
    const cond = {};
    if (f.surface !== false) cond["minecraft:spawns_on_surface"] = {};
    if (f.underground) cond["minecraft:spawns_underground"] = {};
    if (f.blocks && f.blocks.length) cond["minecraft:spawns_on_block_filter"] = f.blocks.length === 1 ? f.blocks[0] : f.blocks;
    cond["minecraft:brightness_filter"] = { min: +f.lightMin, max: +f.lightMax, adjust_for_weather: false };
    cond["minecraft:weight"] = { default: Math.max(1, +f.weight || 1) };
    cond["minecraft:herd"] = { min_size: Math.max(1, +f.minHerd || 1), max_size: Math.max(+f.minHerd || 1, +f.maxHerd || 1) };
    cond["minecraft:density_limit"] = { surface: Math.max(1, +f.density || 4) };
    if (f.biomes && f.biomes.length) {
      cond["minecraft:biome_filter"] = f.biomes.length === 1 ? { test: "has_biome_tag", operator: "==", value: f.biomes[0] } : { any_of: f.biomes.map((b) => ({ test: "has_biome_tag", operator: "==", value: b })) };
    }
    return {
      format_version: "1.8.0",
      "minecraft:spawn_rules": { description: { identifier, population_control: f.pop || "animal" }, conditions: [cond] }
    };
  }
  function formFromSpawn(j) {
    const f = { surface: true, underground: false, blocks: [], lightMin: 0, lightMax: 15, weight: 10, minHerd: 1, maxHerd: 1, density: 4, biomes: [], pop: "animal" };
    const r = j && j["minecraft:spawn_rules"];
    if (!r) return f;
    if (r.description && r.description.population_control) f.pop = r.description.population_control;
    const c = r.conditions && r.conditions[0] || {};
    f.surface = !!c["minecraft:spawns_on_surface"];
    f.underground = !!c["minecraft:spawns_underground"];
    const b = c["minecraft:spawns_on_block_filter"];
    if (b) f.blocks = Array.isArray(b) ? b.filter((x) => typeof x === "string") : [b];
    const l = c["minecraft:brightness_filter"];
    if (l) {
      f.lightMin = l.min != null ? l.min : 0;
      f.lightMax = l.max != null ? l.max : 15;
    }
    if (c["minecraft:weight"] && c["minecraft:weight"].default) f.weight = c["minecraft:weight"].default;
    if (c["minecraft:herd"]) {
      f.minHerd = c["minecraft:herd"].min_size || 1;
      f.maxHerd = c["minecraft:herd"].max_size || f.minHerd;
    }
    if (c["minecraft:density_limit"]) f.density = c["minecraft:density_limit"].surface || c["minecraft:density_limit"].underground || 4;
    const bf = c["minecraft:biome_filter"];
    if (bf) {
      const tags = [];
      const walk = (o) => {
        if (!o) return;
        if (Array.isArray(o)) o.forEach(walk);
        else if (typeof o === "object") {
          if (o.test === "has_biome_tag" && typeof o.value === "string") tags.push(o.value);
          Object.keys(o).forEach((k) => {
            if (typeof o[k] === "object") walk(o[k]);
          });
        }
      };
      walk(bf);
      f.biomes = [...new Set(tags)];
    }
    return f;
  }
  function scaleModelText(text, k) {
    const j = C.parse(text), r = (n) => Math.round(n * 1e3) / 1e3;
    const vec = (a) => Array.isArray(a) ? a.map((n) => typeof n === "number" ? r(n * k) : n) : a;
    const bones = Array.isArray(j["minecraft:geometry"]) ? j["minecraft:geometry"].flatMap((g) => g.bones || []) : Object.keys(j).filter((x) => x.startsWith("geometry.")).flatMap((x) => j[x].bones || []);
    bones.forEach((b) => {
      if (b.pivot) b.pivot = vec(b.pivot);
      if (b.bind_pose_rotation) b.bind_pose_rotation = b.bind_pose_rotation;
      (b.cubes || []).forEach((c) => {
        if (c.origin) c.origin = vec(c.origin);
        if (c.size) c.size = vec(c.size);
        if (c.pivot) c.pivot = vec(c.pivot);
        if (typeof c.inflate === "number") c.inflate = r(c.inflate * k);
      });
      (b.locators && typeof b.locators === "object" ? Object.keys(b.locators) : []).forEach((n) => {
        const l = b.locators[n];
        if (Array.isArray(l)) b.locators[n] = vec(l);
        else if (l && l.offset) l.offset = vec(l.offset);
      });
    });
    const gs = Array.isArray(j["minecraft:geometry"]) ? j["minecraft:geometry"].map((g) => g.description).filter(Boolean) : [];
    gs.forEach((d) => {
      ["visible_bounds_width", "visible_bounds_height"].forEach((n) => {
        if (typeof d[n] === "number") d[n] = r(d[n] * k);
      });
      if (d.visible_bounds_offset) d.visible_bounds_offset = vec(d.visible_bounds_offset);
    });
    return C.J(j);
  }
  return { entityOf, comps, readStats, setStat, setBox, applyPreset, hasToggle, setToggle, goalState, setGoal, setFlag, getFlag, setFamily, getFamily, setXp, getXp, lootFromRows, rowsFromLoot, spawnFromForm, formFromSpawn, scaleModelText };
});
