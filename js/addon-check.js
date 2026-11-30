

(function (root) {
  "use strict";
  const EC = root.EC || (typeof require !== "undefined" ? require("./editor-core.js") : null);
  const VER = root.FD_VERSIONS || { server: "2.11.0", minEngine: [1, 21, 50] };
  const CATS = ["Sintaxis", "Identificadores", "Texturas", "Entidades", "Dependencias", "Componentes", "Versiones", "Modelos", "Content Log"];

  const w = (s) => new Set(s.trim().split(/\s+/).map((x) => "minecraft:" + x));
  const ENT = w(`addrider admire_item ageable agent ambient_sound_interval anger_level angry area_attack attack attack_cooldown balloonable barter block_climber body_rotation_axis_aligned body_rotation_blocked boostable boss break_blocks breathable breedable bribeable buoyant burns_in_daylight can_climb can_fly can_join_raid can_power_jump cannot_be_attacked collision_box color color2 combat_regeneration conditional_bandwidth_optimization custom_hit_test damage_over_time damage_sensor default_look_angle despawn dimension_bound dweller economy_trade_table entity_sensor environment_sensor equip_item equippable exhaustion_values experience_reward explode fire_immune flocking floats_in_liquids flying_speed follow_range free_camera_controlled friction_modifier game_event_movement_tracking genetics giveable ground_offset group_size grows_crop healable health heartbeat hide home hurt_on_condition input_air_controlled input_ground_controlled insomnia inside_block_notifier instant_despawn interact inventory is_baby is_charged is_chested is_collidable is_dyeable is_hidden_when_invisible is_ignited is_illager_captain is_saddled is_shaking is_sheared is_stackable is_stunned is_tamed item_controller knockback_resistance lava_movement leashable leashable_to looked_at loot mark_variant mob_effect mob_effect_immunity movement movement_sound_distance_offset nameable npc on_death out_of_control peek persistent physics player.exhaustion player.experience player.level player.saturation preferred_path projectile push_through pushable raid_trigger rail_movement rail_sensor ravager_blocked reflect_projectiles rideable scale scale_by_age scheduler shareables shooter sittable skin_id sound_volume spawn_entity spell_effects strength tameable tamemount target_nearby_sensor teleport tick_world timer trade_resupply trade_table trail transformation trust trusting type_family underwater_movement variable_max_auto_step variant vibration_damper walk_animation_speed wants_jockey water_movement`);
  const ENT_FAMILY = /^minecraft:(behavior|navigation|movement|jump|annotation|rail_movement|dimension_bound|sensor)\.[a-z0-9_.]+$/;
  const BLK = w(`collision_box connection_rule crafting_table creative_category custom_components destructible_by_explosion destructible_by_mining display_name entity_fall_on flammable friction geometry item_visual light_dampening light_emission liquid_detection loot map_color material_instances movable placement_filter queued_ticking random_ticking redstone_conductivity replaceable selection_box support tick transformation unit_cube bone_visibility`);
  const ITM = w(`allow_off_hand block_placer bundle_interaction can_destroy_in_creative compostable cooldown custom_components damage digger display_name dyeable durability durability_sensor enchantable entity_placer food foil fuel hand_equipped icon interact_button liquid_clipped max_stack_size projectile record repairable shooter should_despawn stacked_by_data storage_item storage_weight_limit storage_weight_modifier swing_duration tags throwable use_animation use_modifiers wearable`);
  const entOnly = (k) => (ENT.has(k) || ENT_FAMILY.test(k)) && !BLK.has(k) && !ITM.has(k);
  const blkOnly = (k) => BLK.has(k) && !ENT.has(k) && !ITM.has(k);
  const itmOnly = (k) => ITM.has(k) && !ENT.has(k) && !BLK.has(k);
  const SCRIPT_MODULES = ["@minecraft/server", "@minecraft/server-ui", "@minecraft/server-gametest", "@minecraft/server-net", "@minecraft/server-admin", "@minecraft/server-editor", "@minecraft/debug-utilities", "@minecraft/common", "@minecraft/vanilla-data"];
  const TEX_EXT = ["png", "tga", "jpg", "jpeg"];

  const jget = (n, k) => (n && n.t === "o" ? n.props.find((p) => p.k === k) : null);
  const toVal = (n) => {
    if (!n) return undefined;
    if (n.t === "o") { const o = {}; n.props.forEach((p) => { o[p.k] = toVal(p.v); }); return o; }
    if (n.t === "a") return n.items.map(toVal);
    return n.v;
  };
  const getp = (node, path) => {
    let cur = node, prop = null;
    for (const k of path) {
      if (!cur) return null;
      if (typeof k === "number") { if (cur.t !== "a" || !cur.items[k]) return null; cur = cur.items[k]; prop = null; }
      else { prop = jget(cur, k); if (!prop) return null; cur = prop.v; }
    }
    return cur ? { prop, node: cur } : null;
  };
  const vRange = (r) => [r.node.s, r.node.e];
  const kRange = (r) => (r.prop && r.prop.ks != null ? [r.prop.ks, r.prop.ke] : [r.node.s, r.node.e]);
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  const verTuple = (s) => String(s || "").split("-")[0].split(".").map((x) => parseInt(x, 10) || 0);
  const cmpVer = (a, b) => { for (let i = 0; i < 3; i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
  const noExt = (p) => p.replace(/\.[a-z0-9]+$/i, "");
  const lineOfIdx = (src, idx) => { let n = 1; for (let i = 0; i < idx && i < src.length; i++) if (src.charCodeAt(i) === 10) n++; return n; };

  const V = { state: "idle", entities: new Set(), tex: new Set(), geo: new Set(), rc: new Set(), anim: new Set(), ctrl: new Set(), ids: { geo: new Set(), rc: new Set(), anim: new Set(), ctrl: new Set() } };
  const base1 = (f) => f.split("/").pop().split(".")[0];
  async function loadVanilla() {
    if (V.state !== "idle") return;
    V.state = "loading";
    try {
      const R = root.FD_MOBS_REPO;
      if (!R) { V.state = "none"; return; }
      await R.init();
      const files = R.provider.list(["behavior_pack/", "resource_pack/"]);
      if (!files.length) { V.state = "none"; return; }
      files.forEach((f) => {
        let m;
        if ((m = f.match(/^behavior_pack\/entities\/([^/]+)\.json$/))) V.entities.add("minecraft:" + m[1]);
        else if (/^resource_pack\/textures\//.test(f)) V.tex.add(noExt(f.slice("resource_pack/".length)).toLowerCase());
        else if (/^resource_pack\/models\//.test(f)) V.geo.add(base1(f));
        else if (/^resource_pack\/render_controllers\//.test(f)) V.rc.add(base1(f));
        else if (/^resource_pack\/animations\//.test(f)) V.anim.add(base1(f));
        else if (/^resource_pack\/animation_controllers\//.test(f)) V.ctrl.add(base1(f));
      });
      const idx = R.provider.index;
      if (idx && idx.ids) Object.keys(idx.ids).forEach((id) => {
        const f = idx.ids[id];
        if (/models\//.test(f)) V.ids.geo.add(id); else if (/render_controllers\//.test(f)) V.ids.rc.add(id);
        else if (/animation_controllers\//.test(f)) V.ids.ctrl.add(id); else if (/animations\//.test(f)) V.ids.anim.add(id);
      });
      V.state = "ready";
      schedule();
    } catch (e) { V.state = "none"; }
  }
  const vanillaHasId = (kind, id) => {
    if (V.state !== "ready") return false;
    if (V.ids[kind].size) return V.ids[kind].has(id);
    const seg = id.split(".");
    const name = kind === "geo" ? seg[1] : kind === "rc" ? seg[2] : seg[kind === "ctrl" ? 2 : 1];
    return !!name && V[kind].has(name);
  };

  const cache = new Map(), lintCache = new Map();
  const jsonOf = (f) => {
    const c = cache.get(f.id);
    if (c && c.src === f.text) return c;
    let ast = null;
    try { ast = EC.parseJSON(f.text).ast; } catch (e) { ast = null; }
    const o = { src: f.text, ast, val: ast ? toVal(ast) : null };
    cache.set(f.id, o);
    return o;
  };

  function collect(rootNode, ov) {
    const out = [];
    (rootNode.children || []).forEach((c) => {
      if (c.type === "file") out.push({ id: c.id, name: c.name, path: c.name, text: typeof c.content === "string" ? c.content : "" });
      else walkF(c, "", out);
    });
    out.forEach((f) => { if (ov && ov[f.id] != null) f.text = ov[f.id]; });
    return out;
  }
  function walkF(folder, prefix, out) {
    const p = prefix + folder.name + "/";
    (folder.children || []).forEach((c) => {
      if (c.type === "file") out.push({ id: c.id, name: c.name, path: p + c.name, text: typeof c.content === "string" ? c.content : "" });
      else walkF(c, p, out);
    });
  }

  function analyze(rootNode, ov) {
    const files = collect(rootNode, ov);
    const byId = new Map();
    const add = (f, cat, sev, range, msg) => {
      let a = byId.get(f.id);
      if (!a) byId.set(f.id, (a = []));
      if (a.length > 200) return;
      const from = range ? range[0] : 0, to = range ? Math.max(range[1], from + 1) : 1;
      a.push({ sev, from, to, msg: "[" + cat + "] " + msg, cat, project: true });
    };

    files.forEach((f) => {
      const lang = EC.langOf ? EC.langOf(f.name) : null;
      if (!lang || !["json", "js", "ts", "mcfunction", "lang"].includes(lang) || !f.text || f.text.length > 3e5) return;
      let c = lintCache.get(f.id);
      if (!c || c.src !== f.text) {
        let d = [];
        try { d = EC.lint(f.text, lang, { acorn: root.acorn, name: f.name }).filter((x) => x.sev === "error" || x.sev === "warn"); } catch (e) { d = []; }
        lintCache.set(f.id, (c = { src: f.text, d }));
      }
      c.d.forEach((x) => { let a = byId.get(f.id); if (!a) byId.set(f.id, (a = [])); a.push({ sev: x.sev, from: x.from, to: x.to, msg: x.msg, cat: "Sintaxis", local: true }); });
    });

    const packs = [];
    files.filter((f) => f.name.toLowerCase() === "manifest.json").forEach((f) => {
      const j = jsonOf(f);
      if (!j.ast || !isObj(j.val)) return;
      const dir = f.path.slice(0, f.path.length - f.name.length);
      const mods = Array.isArray(j.val.modules) ? j.val.modules : [];
      const types = mods.map((m) => m && m.type);
      const type = types.includes("resources") ? "resources" : types.includes("data") || types.includes("script") ? "data" : types[0] || "other";
      const h = j.val.header || {};
      packs.push({ file: f, dir, ast: j.ast, val: j.val, type, uuid: String(h.uuid || "").toLowerCase(), version: Array.isArray(h.version) ? h.version : [1, 0, 0], minEngine: Array.isArray(h.min_engine_version) ? h.min_engine_version : null, deps: Array.isArray(j.val.dependencies) ? j.val.dependencies : [] });
    });
    const packOf = (f) => { let best = null; packs.forEach((p) => { if (f.path.startsWith(p.dir) && (!best || p.dir.length > best.dir.length)) best = p; }); return best; };
    const rel = (f) => { const p = packOf(f); return p ? f.path.slice(p.dir.length) : f.path; };
    const bpPacks = packs.filter((p) => p.type === "data"), rpPacks = packs.filter((p) => p.type === "resources");
    const hasRP = rpPacks.length > 0;

    const L = { bpEnt: [], cliEnt: [], geo: [], rc: [], anim: [], ctrl: [], spawn: [], loot: [], block: [], item: [], terrain: [], itemTex: [], scripts: [], mcf: [] };
    files.forEach((f) => {
      const r = rel(f), p = packOf(f), isRP = p ? p.type === "resources" : null;
      f.rel = r; f.pack = p;
      if (/\.json$/i.test(f.name)) {
        if (/^entities\//.test(r) && isRP !== true) L.bpEnt.push(f);
        else if (/^entity\//.test(r)) L.cliEnt.push(f);
        else if (/^models\/.+\.json$/.test(r)) L.geo.push(f);
        else if (/^render_controllers\//.test(r)) L.rc.push(f);
        else if (/^animations\//.test(r)) L.anim.push(f);
        else if (/^animation_controllers\//.test(r)) L.ctrl.push(f);
        else if (/^spawn_rules\//.test(r)) L.spawn.push(f);
        else if (/^loot_tables\//.test(r)) L.loot.push(f);
        else if (/^blocks\//.test(r) && isRP !== true) L.block.push(f);
        else if (/^items\//.test(r) && isRP !== true) L.item.push(f);
        else if (/^textures\/terrain_texture\.json$/.test(r)) L.terrain.push(f);
        else if (/^textures\/item_texture\.json$/.test(r)) L.itemTex.push(f);
      } else if (/^scripts\/.+\.(js|mjs|ts)$/.test(r)) L.scripts.push(f);
      else if (/^functions\/.+\.mcfunction$/.test(r)) L.mcf.push(f);
    });
    const fileSet = new Set(files.map((f) => f.path.toLowerCase()));
    const relSet = new Set(files.map((f) => f.rel.toLowerCase()));
    const hasRel = (p) => relSet.has(p.toLowerCase());
    const hasTex = (p) => TEX_EXT.some((e) => hasRel(p + "." + e)) || hasRel(p);

    const defined = new Set(), bpEntIds = new Map(), cliEntIds = new Map(), geoIds = new Map(), rcIds = new Map(), animIds = new Set(), ctrlIds = new Set();
    L.bpEnt.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const r = getp(j.ast, ["minecraft:entity", "description", "identifier"]);
      if (r && typeof r.node.v === "string") {
        if (bpEntIds.has(r.node.v)) add(f, "Identificadores", "error", vRange(r), "El identificador '" + r.node.v + "' ya lo define otro archivo (" + bpEntIds.get(r.node.v).path + ").");
        else bpEntIds.set(r.node.v, f);
        defined.add(r.node.v);
      }
    });
    [...L.block, ...L.item].forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const r = getp(j.ast, [L.block.includes(f) ? "minecraft:block" : "minecraft:item", "description", "identifier"]);
      if (r && typeof r.node.v === "string") defined.add(r.node.v);
    });
    L.cliEnt.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const r = getp(j.ast, ["minecraft:client_entity", "description", "identifier"]);
      if (r && typeof r.node.v === "string") cliEntIds.set(r.node.v, f);
    });
    L.geo.forEach((f) => {
      const j = jsonOf(f); if (!j.ast || !isObj(j.val)) return;
      const geos = [];
      if (Array.isArray(j.val["minecraft:geometry"])) {
        const arr = getp(j.ast, ["minecraft:geometry"]);
        j.val["minecraft:geometry"].forEach((g, i) => { const idn = getp(arr.node, [i, "description", "identifier"]); if (idn) geos.push([idn.node.v, vRange(idn)]); });
      } else j.ast.props.forEach((p) => { if (/^geometry\./.test(p.k)) geos.push([p.k.split(":")[0], [p.ks, p.ke]]); });
      geos.forEach(([id, rg]) => {
        if (geoIds.has(id)) add(f, "Modelos", "error", rg, "La geometría '" + id + "' está duplicada (también en " + geoIds.get(id).path + ").");
        else geoIds.set(id, f);
      });
    });
    L.rc.forEach((f) => { const j = jsonOf(f); if (j.val && isObj(j.val.render_controllers)) Object.keys(j.val.render_controllers).forEach((id) => rcIds.set(id, f)); });
    L.anim.forEach((f) => { const j = jsonOf(f); if (j.val && isObj(j.val.animations)) Object.keys(j.val.animations).forEach((id) => animIds.add(id)); });
    L.ctrl.forEach((f) => { const j = jsonOf(f); if (j.val && isObj(j.val.animation_controllers)) Object.keys(j.val.animation_controllers).forEach((id) => ctrlIds.add(id)); });

    const checkComps = (f, kind, ast, path, label) => {
      const r = getp(ast, path); if (!r || r.node.t !== "o") return;
      const navs = [], moves = [];
      let behaviors = 0;
      r.node.props.forEach((p) => {
        const k = p.k, rg = [p.ks, p.ke];
        if (kind === "entity") {
          if (!/^minecraft:/.test(k)) { add(f, "Componentes", "error", rg, "'" + k + "' no es un componente válido de entidad: deben empezar por 'minecraft:'."); return; }
          if (blkOnly(k)) add(f, "Componentes", "error", rg, "'" + k + "' es un componente de BLOQUE; no funciona en una entidad.");
          else if (itmOnly(k)) add(f, "Componentes", "error", rg, "'" + k + "' es un componente de ITEM; no funciona en una entidad.");
          else if (!ENT.has(k) && !ENT_FAMILY.test(k)) add(f, "Componentes", "warn", rg, "No reconozco el componente '" + k + "'. Revisa que exista y esté bien escrito.");
          if (/^minecraft:navigation\./.test(k)) navs.push(k);
          if (/^minecraft:movement\./.test(k) || k === "minecraft:movement") moves.push(k);
          if (/^minecraft:behavior\./.test(k)) {
            behaviors++;
            if (p.v.t === "o" && !jget(p.v, "priority")) add(f, "Componentes", "warn", rg, "'" + k + "' no tiene 'priority'; el comportamiento puede no ejecutarse.");
          }
        } else if (kind === "block") {
          if (/^minecraft:/.test(k)) {
            if (entOnly(k)) add(f, "Componentes", "error", rg, "'" + k + "' es un componente de ENTIDAD; no funciona en un bloque.");
            else if (itmOnly(k)) add(f, "Componentes", "error", rg, "'" + k + "' es un componente de ITEM; no funciona en un bloque.");
            else if (!BLK.has(k)) add(f, "Componentes", "warn", rg, "No reconozco el componente de bloque '" + k + "'.");
          } else if (!/^[a-z0-9_]+:[a-z0-9_.]+$/.test(k)) add(f, "Componentes", "warn", rg, "Componente con nombre extraño: '" + k + "'.");
        } else {
          if (/^minecraft:/.test(k)) {
            if (entOnly(k)) add(f, "Componentes", "error", rg, "'" + k + "' es un componente de ENTIDAD; no funciona en un item.");
            else if (blkOnly(k)) add(f, "Componentes", "error", rg, "'" + k + "' es un componente de BLOQUE; no funciona en un item.");
            else if (!ITM.has(k)) add(f, "Componentes", "warn", rg, "No reconozco el componente de item '" + k + "'.");
          }
        }
      });
      if (navs.length > 1) navs.forEach((k) => { const pp = jget(r.node, k); add(f, "Componentes", "warn", [pp.ks, pp.ke], "Incompatible: hay más de un 'minecraft:navigation.*' en " + label + " (" + navs.join(", ") + ")."); });
      if (moves.length > 1 && new Set(moves).size > 1) moves.forEach((k) => { const pp = jget(r.node, k); add(f, "Componentes", "warn", [pp.ks, pp.ke], "Incompatible: hay más de un tipo de movimiento en " + label + " (" + moves.join(", ") + ")."); });
      if (behaviors && !navs.length && label === "components") add(f, "Componentes", "warn", kRange(r), "Hay comportamientos ('behavior.*') pero ningún 'minecraft:navigation.*': la entidad no podrá desplazarse.");
      if (behaviors && !moves.length && label === "components") add(f, "Componentes", "warn", kRange(r), "Hay comportamientos pero falta 'minecraft:movement' (o 'movement.*'): la entidad no se moverá.");
    };

    L.bpEnt.forEach((f) => {
      const j = jsonOf(f); if (!j.ast || !j.val) return;
      const ent = getp(j.ast, ["minecraft:entity"]);
      if (!ent) { add(f, "Entidades", "warn", [0, 1], "Falta el objeto 'minecraft:entity'; el juego ignorará este archivo."); return; }
      const fv = getp(j.ast, ["format_version"]);
      if (!fv) add(f, "Versiones", "warn", [0, 1], "Falta 'format_version' (ej: \"" + (VER.formats ? VER.formats.entityBP : "1.21.50") + "\").");
      else if (f.pack && f.pack.minEngine && cmpVer(verTuple(fv.node.v), f.pack.minEngine) > 0) add(f, "Versiones", "warn", vRange(fv), "format_version " + fv.node.v + " es más nuevo que el min_engine_version " + f.pack.minEngine.join(".") + " del manifest: en versiones anteriores del juego no cargará.");
      const idr = getp(j.ast, ["minecraft:entity", "description", "identifier"]);
      if (!idr) { add(f, "Identificadores", "error", kRange(ent), "Falta 'description.identifier' en la entidad."); return; }
      const id = String(idr.node.v);
      if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(id)) add(f, "Identificadores", "error", vRange(idr), "Identificador inválido '" + id + "': usa 'namespace:nombre' en minúsculas.");
      else if (/^minecraft:/.test(id) && V.state === "ready" && !V.entities.has(id)) add(f, "Identificadores", "warn", vRange(idr), "'minecraft:' está reservado para Minecraft y '" + id + "' no es una entidad oficial. Usa tu propio namespace.");
      const custom = !/^minecraft:/.test(id);
      if (custom && !cliEntIds.has(id)) {
        add(f, "Identificadores", hasRP ? "error" : "warn", vRange(idr), hasRP ? "El Resource Pack no tiene un client entity con el identificador '" + id + "': la entidad no se verá." : "No hay ningún Resource Pack en el proyecto con un client entity para '" + id + "'; la entidad no tendrá modelo.");
      }

      checkComps(f, "entity", j.ast, ["minecraft:entity", "components"], "components");
      const groups = getp(j.ast, ["minecraft:entity", "component_groups"]);
      const groupNames = new Set();
      if (groups && groups.node.t === "o") groups.node.props.forEach((g) => { groupNames.add(g.k); checkComps(f, "entity", j.ast, ["minecraft:entity", "component_groups", g.k], "el grupo '" + g.k + "'"); });
      const evs = getp(j.ast, ["minecraft:entity", "events"]);
      const scanEv = (n) => {
        if (!n) return;
        if (n.t === "o") n.props.forEach((p) => {
          if ((p.k === "add" || p.k === "remove") && p.v.t === "o") {
            const cg = jget(p.v, "component_groups");
            if (cg && cg.v.t === "a") cg.v.items.forEach((it) => { if (it.t === "s" && !groupNames.has(it.v)) add(f, "Entidades", "error", [it.s, it.e], "El evento usa el component_group '" + it.v + "', que no está definido en 'component_groups'."); });
          }
          scanEv(p.v);
        });
        else if (n.t === "a") n.items.forEach(scanEv);
      };
      if (evs) scanEv(evs.node);
      const loot = getp(j.ast, ["minecraft:entity", "components", "minecraft:loot", "table"]);
      if (loot && typeof loot.node.v === "string" && !hasRel(loot.node.v)) {
        const vanilla = /^loot_tables\/entities\//.test(loot.node.v) && V.state !== "ready";
        add(f, "Entidades", vanilla ? "warn" : "error", vRange(loot), "La loot table '" + loot.node.v + "' no existe en el Behavior Pack." + (vanilla ? " (Si es de Minecraft, ignóralo.)" : ""));
      }
    });

    const cliUse = new Map();
    L.cliEnt.forEach((f) => {
      const j = jsonOf(f); if (!j.ast || !j.val) return;
      const ce = getp(j.ast, ["minecraft:client_entity"]);
      if (!ce) { add(f, "Entidades", "warn", [0, 1], "Falta el objeto 'minecraft:client_entity'."); return; }
      const fv = getp(j.ast, ["format_version"]);
      if (fv && f.pack && f.pack.minEngine && cmpVer(verTuple(fv.node.v), f.pack.minEngine) > 0) add(f, "Versiones", "warn", vRange(fv), "format_version " + fv.node.v + " supera el min_engine_version " + f.pack.minEngine.join(".") + " del manifest.");
      const idr = getp(j.ast, ["minecraft:client_entity", "description", "identifier"]);
      if (!idr) { add(f, "Identificadores", "error", kRange(ce), "Falta 'description.identifier' en el client entity."); return; }
      const id = String(idr.node.v);
      if (!/^minecraft:/.test(id) && !bpEntIds.has(id) && bpPacks.length) add(f, "Identificadores", "error", vRange(idr), "El Behavior Pack no define la entidad '" + id + "': este client entity no se usará.");
      else if (/^minecraft:/.test(id) && !bpEntIds.has(id) && V.state === "ready" && !V.entities.has(id)) add(f, "Entidades", "warn", vRange(idr), "'" + id + "' no es una entidad oficial ni está definida en tu BP.");
      const d = (j.val["minecraft:client_entity"] || {}).description || {};
      const keys = { geometry: Object.keys(d.geometry || {}), textures: Object.keys(d.textures || {}), materials: Object.keys(d.materials || {}) };

      const tx = getp(j.ast, ["minecraft:client_entity", "description", "textures"]);
      if (tx && tx.node.t === "o") tx.node.props.forEach((p) => {
        if (p.v.t !== "s") return;
        const path = p.v.v, lc = path.toLowerCase();
        if (hasTex(path)) return;
        if (V.state === "ready" && V.tex.has(lc)) return;
        const verifiable = /^textures\/(entity|models)\//.test(lc);
        const certain = V.state === "ready" && verifiable;
        add(f, "Texturas", certain ? "error" : "warn", [p.v.s, p.v.e], "No existe la textura '" + path + "' (.png/.tga) en tu Resource Pack." + (certain ? "" : " Si es una textura de Minecraft puedes ignorarlo."));
      });

      const gm = getp(j.ast, ["minecraft:client_entity", "description", "geometry"]);
      if (gm && gm.node.t === "o") gm.node.props.forEach((p) => {
        if (p.v.t !== "s") return;
        const gid = p.v.v;
        if (geoIds.has(gid) || geoIds.has(gid.split(":")[0])) return;
        if (vanillaHasId("geo", gid)) return;
        add(f, "Modelos", V.state === "ready" ? "error" : "warn", [p.v.s, p.v.e], "La geometría '" + gid + "' no existe: no hay ningún .geo.json con ese identificador" + (V.state === "ready" ? " ni es una geometría de Minecraft." : ". (Si es de Minecraft, ignóralo.)"));
      });

      const rcs = getp(j.ast, ["minecraft:client_entity", "description", "render_controllers"]);
      if (rcs && rcs.node.t === "a") rcs.node.items.forEach((it) => {
        const rid = it.t === "s" ? it.v : it.t === "o" && it.props[0] ? it.props[0].k : null;
        if (!rid) return;
        const rg = it.t === "s" ? [it.s, it.e] : [it.props[0].ks, it.props[0].ke];
        if (!cliUse.has(rid)) cliUse.set(rid, []);
        cliUse.get(rid).push({ f, keys });
        if (rcIds.has(rid)) return;
        if (vanillaHasId("rc", rid)) return;
        add(f, "Modelos", "warn", rg, "El render controller '" + rid + "' no está en tu Resource Pack" + (V.state === "ready" ? " ni parece ser de Minecraft." : " (si es de Minecraft, ignóralo)."));
      });

      const an = getp(j.ast, ["minecraft:client_entity", "description", "animations"]);
      if (an && an.node.t === "o") an.node.props.forEach((p) => {
        if (p.v.t !== "s") return;
        const aid = p.v.v;
        if (animIds.has(aid) || ctrlIds.has(aid) || vanillaHasId("anim", aid) || vanillaHasId("ctrl", aid)) return;
        add(f, "Modelos", "warn", [p.v.s, p.v.e], "La animación '" + aid + "' no está definida en tu Resource Pack.");
      });
    });

    L.rc.forEach((f) => {
      const j = jsonOf(f); if (!j.ast || !isObj(j.val) || !isObj(j.val.render_controllers)) return;
      const rcs = getp(j.ast, ["render_controllers"]);
      rcs.node.props.forEach((c) => {
        const users = cliUse.get(c.k) || [];
        if (!users.length) return;
        const re = /\b(Geometry|Texture|Material)\.([A-Za-z0-9_]+)/g;
        const scan = (n) => {
          if (n.t === "s") {
            let m; re.lastIndex = 0;
            while ((m = re.exec(n.v))) {
              const group = m[1] === "Geometry" ? "geometry" : m[1] === "Texture" ? "textures" : "materials";
              if (users.every((u) => !u.keys[group].includes(m[2])) ) add(f, "Modelos", "error", [n.s, n.e], "'" + m[0] + "' no está definido en el client entity (" + users.map((u) => u.f.name).join(", ") + "): falta '" + m[2] + "' en '" + group + "'.");
            }
          } else if (n.t === "o") n.props.forEach((p) => scan(p.v));
          else if (n.t === "a") n.items.forEach(scan);
        };
        scan(c.v);
      });
    });

    L.ctrl.forEach((f) => {
      const j = jsonOf(f); if (!j.ast || !isObj(j.val) || !isObj(j.val.animation_controllers)) return;
      const acs = getp(j.ast, ["animation_controllers"]);
      acs.node.props.forEach((c) => {
        const users = [];
        L.cliEnt.forEach((cf) => { const cv = jsonOf(cf).val; const a = cv && cv["minecraft:client_entity"] && cv["minecraft:client_entity"].description && cv["minecraft:client_entity"].description.animations; if (a) Object.keys(a).forEach((k) => { if (a[k] === c.k) users.push(a); }); });
        if (!users.length) return;
        const st = getp(c.v, ["states"]); if (!st || st.node.t !== "o") return;
        st.node.props.forEach((s) => {
          const arr = getp(s.v, ["animations"]); if (!arr || arr.node.t !== "a") return;
          arr.node.items.forEach((it) => {
            const nm = it.t === "s" ? it.v : it.t === "o" && it.props[0] ? it.props[0].k : null; if (!nm) return;
            if (!users.some((a) => Object.prototype.hasOwnProperty.call(a, nm))) add(f, "Modelos", "warn", it.t === "s" ? [it.s, it.e] : [it.props[0].ks, it.props[0].ke], "La animación '" + nm + "' no está en el bloque 'animations' del client entity que usa este controlador.");
          });
        });
      });
    });

    L.spawn.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const r = getp(j.ast, ["minecraft:spawn_rules", "description", "identifier"]);
      if (!r || typeof r.node.v !== "string") return;
      const id = r.node.v;
      if (bpEntIds.has(id)) return;
      if (/^minecraft:/.test(id)) { if (V.state === "ready" && !V.entities.has(id)) add(f, "Entidades", "warn", vRange(r), "'" + id + "' no es una entidad oficial."); return; }
      add(f, "Entidades", "error", vRange(r), "La spawn rule usa la entidad '" + id + "', que no está definida en tu Behavior Pack.");
    });

    const terrainKeys = new Set(), itemTexKeys = new Set();
    L.terrain.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const td = getp(j.ast, ["texture_data"]); if (!td || td.node.t !== "o") return;
      td.node.props.forEach((p) => {
        terrainKeys.add(p.k);
        const tex = jget(p.v, "textures"); if (!tex) return;
        const check = (n) => { if (n.t === "s" && !hasTex(n.v) && !(V.state === "ready" && V.tex.has(n.v.toLowerCase()))) add(f, "Texturas", "error", [n.s, n.e], "El bloque '" + p.k + "' usa la textura '" + n.v + "' pero no existe el archivo en el Resource Pack."); else if (n.t === "a") n.items.forEach(check); else if (n.t === "o") { const pth = jget(n, "path"); if (pth) check(pth.v); } };
        check(tex.v);
      });
    });
    L.itemTex.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const td = getp(j.ast, ["texture_data"]); if (!td || td.node.t !== "o") return;
      td.node.props.forEach((p) => {
        itemTexKeys.add(p.k);
        const tex = jget(p.v, "textures"); if (!tex) return;
        const check = (n) => { if (n.t === "s" && !hasTex(n.v) && !(V.state === "ready" && V.tex.has(n.v.toLowerCase()))) add(f, "Texturas", "error", [n.s, n.e], "El item '" + p.k + "' usa la textura '" + n.v + "' pero no existe el archivo en el Resource Pack."); else if (n.t === "a") n.items.forEach(check); };
        check(tex.v);
      });
    });
    L.block.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const b = getp(j.ast, ["minecraft:block"]); if (!b) return;
      const idr = getp(j.ast, ["minecraft:block", "description", "identifier"]);
      if (!idr) add(f, "Identificadores", "error", kRange(b), "Falta 'description.identifier' en el bloque.");
      else if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(String(idr.node.v))) add(f, "Identificadores", "error", vRange(idr), "Identificador inválido '" + idr.node.v + "': usa 'namespace:nombre'.");
      checkComps(f, "block", j.ast, ["minecraft:block", "components"], "components");
      const mi = getp(j.ast, ["minecraft:block", "components", "minecraft:material_instances"]);
      if (mi && mi.node.t === "o") mi.node.props.forEach((inst) => {
        const t = jget(inst.v, "texture");
        if (t && t.v.t === "s" && !terrainKeys.has(t.v.v)) add(f, "Texturas", hasRP && L.terrain.length ? "error" : "warn", [t.v.s, t.v.e], "La textura '" + t.v.v + "' no está definida en textures/terrain_texture.json del Resource Pack" + (L.terrain.length ? "." : " (ese archivo no existe)."));
      });
    });
    L.item.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const it = getp(j.ast, ["minecraft:item"]); if (!it) return;
      const idr = getp(j.ast, ["minecraft:item", "description", "identifier"]);
      if (!idr) add(f, "Identificadores", "error", kRange(it), "Falta 'description.identifier' en el item.");
      else if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(String(idr.node.v))) add(f, "Identificadores", "error", vRange(idr), "Identificador inválido '" + idr.node.v + "': usa 'namespace:nombre'.");
      checkComps(f, "item", j.ast, ["minecraft:item", "components"], "components");
      const ic = getp(j.ast, ["minecraft:item", "components", "minecraft:icon"]);
      if (ic) {
        const t = ic.node.t === "s" ? ic.node : (jget(ic.node, "textures") ? jget(jget(ic.node, "textures").v, "default") && jget(jget(ic.node, "textures").v, "default").v : (jget(ic.node, "texture") || {}).v);
        if (t && t.t === "s" && !itemTexKeys.has(t.v)) add(f, "Texturas", L.itemTex.length ? "error" : "warn", [t.s, t.e], "El icono '" + t.v + "' no está definido en textures/item_texture.json del Resource Pack" + (L.itemTex.length ? "." : " (ese archivo no existe)."));
      }
    });

    const seenUuid = new Map();
    packs.forEach((p) => {
      const f = p.file, ast = p.ast;
      const hu = getp(ast, ["header", "uuid"]);
      const hdr = getp(ast, ["header"]), hdrRange = hdr ? kRange(hdr) : [0, 1];
      const note = (n, u) => { const k = String(u).toLowerCase(); if (seenUuid.has(k) && seenUuid.get(k) !== f.id) add(f, "Identificadores", "error", [n.s, n.e], "UUID repetido: ya lo usa otro manifest del proyecto. BP y RP necesitan UUID distintos."); else seenUuid.set(k, f.id); };
      if (hu && typeof hu.node.v === "string") note(hu.node, hu.node.v);
      const mu = getp(ast, ["modules"]);
      if (mu && mu.node.t === "a") mu.node.items.forEach((m) => { const u = jget(m, "uuid"); if (u && u.v.t === "s") note(u.v, u.v.v); });

      if (!files.some((x) => x.pack === p && x.rel.toLowerCase() === "pack_icon.png")) add(f, "Identificadores", "warn", hdrRange, "Este pack no tiene 'pack_icon.png'; se verá sin imagen en el juego.");

      const modsAst = getp(ast, ["modules"]);
      if (modsAst && modsAst.node.t === "a") modsAst.node.items.forEach((m) => {
        const t = jget(m, "type"), en = jget(m, "entry");
        if (t && t.v.v === "script" && en && en.v.t === "s" && !files.some((x) => x.pack === p && x.rel.toLowerCase() === String(en.v.v).toLowerCase())) add(f, "Dependencias", "error", [en.v.s, en.v.e], "El 'entry' '" + en.v.v + "' no existe en este pack: el script no se cargará.");
      });

      const deps = getp(ast, ["dependencies"]);
      const depList = deps && deps.node.t === "a" ? deps.node.items : [];
      const modsDeclared = {};
      depList.forEach((d) => {
        const mn = jget(d, "module_name"), du = jget(d, "uuid"), dv = jget(d, "version");
        if (mn && mn.v.t === "s") {
          const name = mn.v.v, ver = dv && dv.v.t === "s" ? dv.v.v : null;
          modsDeclared[name] = ver;
          if (!SCRIPT_MODULES.includes(name)) add(f, "Dependencias", "error", [mn.v.s, mn.v.e], "El módulo '" + name + "' no existe en la API de scripts de Minecraft.");
          if (dv && dv.v.t === "s") {
            const v = dv.v.v;
            if (!/^\d+\.\d+\.\d+(-(beta|rc)[\w.-]*)?$/.test(v)) add(f, "Versiones", "error", [dv.v.s, dv.v.e], "Versión de '" + name + "' inválida: '" + v + "'. Ejemplo: \"" + VER.server + "\".");
            else {
              if (/-beta|-rc/.test(v)) add(f, "Versiones", "warn", [dv.v.s, dv.v.e], "'" + name + "@" + v + "' es una versión beta: el mundo necesita activar 'Beta APIs' y puede dejar de funcionar al actualizar.");
              if (name === "@minecraft/server" && verTuple(v)[0] > verTuple(VER.server)[0]) add(f, "Versiones", "warn", [dv.v.s, dv.v.e], "La versión " + v + " de @minecraft/server es más nueva que la última estable que conozco (" + VER.server + ").");
            }
          } else if (dv && dv.v.t === "a") add(f, "Versiones", "error", [dv.v.s, dv.v.e], "Para '" + name + "' la versión debe ser texto (\"" + VER.server + "\"), no una lista.");
        } else if (du && du.v.t === "s") {
          const target = packs.find((x) => x.uuid === String(du.v.v).toLowerCase());
          if (!target) add(f, "Dependencias", "error", [du.v.s, du.v.e], "El " + (p.type === "data" ? "Behavior Pack" : "pack") + " depende del UUID " + du.v.v + ", pero ningún pack de este proyecto lo tiene. ¿Cambiaste el UUID del " + (p.type === "data" ? "Resource Pack" : "otro pack") + "?");
          else if (dv && dv.v.t === "a" && dv.v.items.length === 3 && cmpVer(dv.v.items.map((x) => x.v), target.version) > 0) add(f, "Dependencias", "error", [dv.v.s, dv.v.e], "Pide la versión " + dv.v.items.map((x) => x.v).join(".") + " pero el pack dependiente es " + target.version.join(".") + ".");
        }
      });
      const srv = modsDeclared["@minecraft/server"], ui = modsDeclared["@minecraft/server-ui"];
      if (srv && ui && verTuple(srv)[0] !== verTuple(ui)[0]) add(f, "Versiones", "warn", deps ? kRange(deps) : [0, 1], "@minecraft/server " + srv + " y @minecraft/server-ui " + ui + " no son de la misma versión mayor; suelen ser incompatibles.");
      p.modsDeclared = modsDeclared;

      if (p.type === "data" && hasRP && !p.deps.some((d) => d && d.uuid && rpPacks.some((r) => r.uuid === String(d.uuid).toLowerCase())) && (L.cliEnt.length || L.terrain.length || L.itemTex.length)) add(f, "Dependencias", "warn", deps ? kRange(deps) : hdrRange, "Este Behavior Pack no declara dependencia a tu Resource Pack. Sin ella, las entidades, bloques e items pueden verse sin texturas.");
      if (p.type === "data" && !hasRP && (L.bpEnt.some((e) => e.pack === p))) add(f, "Dependencias", "warn", hdrRange, "No hay Resource Pack en el proyecto: las entidades personalizadas no tendrán modelo ni textura.");
    });

    const scriptPack = (f) => f.pack;
    L.scripts.forEach((f) => {
      const src = f.text; if (!src || src.length > 6e5) return;
      const p = scriptPack(f), declared = p ? p.modsDeclared || {} : {};
      let m;
      const imp = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)(["'])([^"']+)\1/g;
      while ((m = imp.exec(src))) {
        const spec = m[2], at = m.index + m[0].lastIndexOf(spec);
        if (/^@minecraft\//.test(spec)) {
          if (!SCRIPT_MODULES.includes(spec)) add(f, "Dependencias", "error", [at, at + spec.length], "El módulo '" + spec + "' no existe en la API de scripts de Minecraft.");
          else if (p && !(spec in declared)) add(f, "Dependencias", "error", [at, at + spec.length], "Importas '" + spec + "' pero no está en 'dependencies' del manifest (module_name). El script fallará al cargar.");
        } else if (/^\.{1,2}\//.test(spec)) {
          const dir = f.path.split("/").slice(0, -1);
          spec.split("/").forEach((s) => { if (s === "..") dir.pop(); else if (s !== ".") dir.push(s); });
          const t = dir.join("/").toLowerCase();
          if (!["", ".js", ".ts", ".mjs", "/index.js", "/index.ts"].some((e) => fileSet.has(t + e))) add(f, "Dependencias", "error", [at, at + spec.length], "No se encuentra el archivo importado '" + spec + "'.");
        }
      }
      const srvVer = declared["@minecraft/server"];
      const major = srvVer ? verTuple(srvVer)[0] : null;
      const re1 = /\bworld\.events\b/g;
      while ((m = re1.exec(src))) add(f, "Versiones", "error", [m.index, m.index + m[0].length], "'world.events' ya no existe (se eliminó en @minecraft/server 1.0). Usa 'world.afterEvents' o 'world.beforeEvents'.");
      if (major && major >= 2) {
        const re2 = /\brunCommandAsync\b/g;
        while ((m = re2.exec(src))) add(f, "Versiones", "warn", [m.index, m.index + m[0].length], "'runCommandAsync' está obsoleto y puede no existir en @minecraft/server " + srvVer + ". Usa 'runCommand'.");
      }
      const re3 = /\bspawnEntity\s*\(\s*(["'`])([^"'`$]+)\1/g;
      const reT = /\btypeId\s*[=!]==?\s*(["'`])([^"'`$]+)\1/g;
      const checkEnt = (re, sev) => { while ((m = re.exec(src))) { const id = m[2], at = m.index + m[0].lastIndexOf(id); if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(id)) continue; if (defined.has(id)) continue; if (/^minecraft:/.test(id)) { if (sev === "error" && V.state === "ready" && !V.entities.has(id)) add(f, "Entidades", "warn", [at, at + id.length], "'" + id + "' no parece una entidad oficial ni está definida en tu BP."); continue; } add(f, "Entidades", sev, [at, at + id.length], "'" + id + "' no está definida en tu Behavior Pack (no hay entidad, bloque ni item con ese identificador)."); } };
      checkEnt(re3, "error"); checkEnt(reT, "warn");
    });
    L.mcf.forEach((f) => {
      const re = /^\s*\/?(?:execute\b.*\brun\s+)?summon\s+([a-z0-9_.-]+:[a-z0-9_.-]+)/gm; let m;
      while ((m = re.exec(f.text))) {
        const id = m[1], at = m.index + m[0].lastIndexOf(id);
        if (defined.has(id)) continue;
        if (/^minecraft:/.test(id)) { if (V.state === "ready" && !V.entities.has(id)) add(f, "Entidades", "warn", [at, at + id.length], "'" + id + "' no es una entidad oficial."); continue; }
        add(f, "Entidades", "error", [at, at + id.length], "'summon " + id + "': esa entidad no está definida en tu Behavior Pack.");
      }
    });

    ext.forEach((arr, id) => { if (files.some((f) => f.id === id)) { let a = byId.get(id); if (!a) byId.set(id, (a = [])); arr.forEach((d) => a.push(d)); } });

    const all = [], cats = {}, counts = { error: 0, warn: 0 };
    files.forEach((f) => {
      const a = byId.get(f.id); if (!a) return;
      a.sort((x, y) => x.from - y.from);
      a.forEach((d) => { if (d.sev === "error") counts.error++; else counts.warn++; cats[d.cat] = (cats[d.cat] || 0) + 1; all.push(Object.assign({ id: f.id, path: f.path, name: f.name, line: lineOfIdx(f.text, d.from) }, d)); });
    });
    all.sort((a, b) => (a.sev === b.sev ? 0 : a.sev === "error" ? -1 : 1) || a.path.localeCompare(b.path) || a.from - b.from);
    const sig = all.map((d) => d.id + d.sev + d.from + d.cat).join("|");
    return { byId, all, counts, cats, sig, vanilla: V.state };
  }

  const ext = new Map();
  function importContentLog(text, rootNode) {
    ext.clear();
    const files = collect(rootNode);
    let n = 0;
    String(text || "").split(/\r?\n/).forEach((line) => {
      const m = line.match(/\[(error|warning|warn)\]/i);
      if (!m) return;
      const sev = /^err/i.test(m[1]) ? "error" : "warn";
      const msg = line.replace(/^.*?\[(?:error|warning|warn)\]\s*[-:]*\s*/i, "").trim() || line.trim();
      const low = line.toLowerCase().replace(/\\/g, "/");
      let best = null;
      files.forEach((f) => { const nm = f.name.toLowerCase(); if (nm.length < 4 || !low.includes(nm)) return; const full = f.path.toLowerCase(); const sc = low.includes(full) ? 1000 + full.length : nm.length; if (!best || sc > best.sc) best = { f, sc }; });
      if (!best) return;
      const q = msg.match(/['"“]([^'"”]{3,80})['"”]/g) || [];
      let from = 0, to = 1;
      for (const t of q) { const tok = t.slice(1, -1), i = best.f.text.indexOf(tok); if (i >= 0) { from = i; to = i + tok.length; break; } }
      let a = ext.get(best.f.id); if (!a) ext.set(best.f.id, (a = []));
      a.push({ sev, from, to, msg: "[Content Log] " + msg.slice(0, 300), cat: "Content Log", project: true });
      n++;
    });
    return n;
  }

  let last = null, timer = null, getRoot = () => (typeof state !== "undefined" && state && state.root) || null, getOverrides = () => null;
  const listeners = [];
  function run() {
    const r = getRoot(); if (!r) return null;
    const prev = last && last.sig;
    last = analyze(r, getOverrides());
    if (V.state === "idle") setTimeout(loadVanilla, 800);
    listeners.forEach((cb) => { try { cb(last, prev !== last.sig); } catch (e) { } });
    return last;
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(run, 250); }
  root.FD_CHECK = {
    CATS, analyze, run, schedule, loadVanilla, importContentLog,
    clearContentLog: () => { ext.clear(); schedule(); },
    get last() { return last; },
    forNode: (id) => ((last && last.byId.get(id)) || []).filter((d) => !d.local),
    sevOf: function sevOf(n) {
      if (!last) return null;
      if (n.type === "file") { const a = last.byId.get(n.id); return !a || !a.length ? null : a.some((d) => d.sev === "error") ? "error" : "warn"; }
      let r = null;
      for (const c of n.children || []) { const x = sevOf(c); if (x === "error") return "error"; if (x) r = x; }
      return r;
    },
    onChange: (cb) => listeners.push(cb),
    setOverrides: (fn) => { getOverrides = fn; },
    get vanilla() { return V.state; }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.FD_CHECK;
})(typeof window !== "undefined" ? window : globalThis);
