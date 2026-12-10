/* FireDex · Minecraft Bedrock Content Log System (1:1 con libminecraftpe.so).
   Ingeniería inversa verificada:
   - Formato de línea literal ("%s[%s][%s]-%s" @0x23e197f en 0x142574bc):
     {YYYY-MM-DD HH:MM:SS}[{Área}][{nivel}]-{mensaje}
   - Tabla de niveles (4 @0x14cdae18): 0=verbose, 1=inform, 2=warning, 3=error
   - Tabla de áreas (40 @0x14cdacd0): Actor..Dimensions
   - Timestamp (DateManager.cpp): YYYY-MM-DD HH:MM:SS (local, precisión en segundos)
   - Archivos rotativos (ContentLogFileEndPoint @0x14256ef8): ContentLog_<N>.txt
   - Traducciones reales (.lang) y literales curados del binario */
(function (root) {
  "use strict";
  const EC = root.EC || (typeof require !== "undefined" ? require("./editor-core.js") : null);
  const VER = root.FD_VERSIONS || { server: "2.11.0", minEngine: [1, 21, 50] };

  /* Tabla exacta de niveles @0x14cdae18: 0=verbose, 1=inform, 2=warning, 3=error */
  const LEVELS = { verbose: 0, inform: 1, warning: 2, error: 3 };
  const LEVEL_NAMES = ["verbose", "inform", "warning", "error"];

  /* Tabla exacta de 40 áreas @0x14cdacd0 */
  const AREAS = [
    "Actor", "Addon", "AI", "Animation", "AutomatedTests", "BiomeRegistry", "Blocks", "Camera",
    "Cereal", "Commands", "Components", "Dialogue", "Effects", "Entity", "FeatureRegistry", "Geometry",
    "Item", "Json", "LevelStorage", "Lighting", "Localization", "Log", "Molang", "Messaging",
    "Persona", "Recipes", "Rendering", "RuntimeCamera", "Scripting", "Sound", "Store", "Structure",
    "Texture", "UI", "Volumes", "LootTable", "Packs", "DisconnectionScreen", "VoxelShape", "Dimensions"
  ];
  const AREA_SET = new Set(AREAS);

  /* Traducciones reales de content_log_translations_enUS.lang / _esES.lang */
  const LANG_EN = {
    "packdiscoveryerror.manifest_pack_error": "Unable to open pack.",
    "packdiscoveryerror.incomplete_pack": "Incomplete pack.",
    "packdiscoveryerror.missing_manifest": "Unable to find manifest in pack.",
    "packdiscoveryerror.manifest_parse_error": "Unable to parse pack manifest with stack: %s",
    "packdiscoveryerror.required_manifest_property_missing": "Missing '%s' element in pack manifest.",
    "packdiscoveryerror.required_manifest_property_wrong_type": "Required '%s' element is the wrong type in pack manifest.",
    "packdiscoveryerror.required_manifest_property_empty": "Required '%s' element is empty in pack manifest.",
    "packdiscoveryerror.required_manifest_property_invalid_value": "Provided '%s' element has an invalid value in pack manifest.",
    "packdiscoveryerror.malformed_uuid": "Provided '%s' element is not a valid UUID in pack manifest.",
    "packdiscoveryerror.malformed_version": "Provided '%s' element is not SemVer (semver.org) compliant in pack manifest.",
    "packdiscoveryerror.missing_modules": "Missing '%s' element in pack manifest; Defaulting to resource pack.",
    "packdiscoveryerror.missing_dependency": "Missing dependency with ID '%s' and version '%s'.",
    "packdiscoveryerror.unsupported_format_version": "Provided format version '%s' is not supported.",
    "packdiscoveryerror.duplicate_uuid": "Provided UUID '%s' element already exists in pack manifest.",
    "packdiscoveryerror.multiple_modules": "Multiple conflicting modules detected in pack manifest.",
    "packdiscoveryerror.invalid_capability_value": "Pack capability '%s' is not supported.",
    "packdiscoveryerror.unsupported_format_patch": "Revision component provided in version '%s' will be ignored and treated as 0.",
    "packdiscoveryerror.version_too_high": "The property '%s' has a version of '%s' which is too high. The highest value we accept is '%s'.",
    "packdiscoveryerror.version_too_low": "The property '%s' has a version of '%s' which is too low. The lowest value we accept is '%s'.",
    "packdiscoveryerror.format_version_1_engine_version_cap": "The property '%s' must have a value set less than '%s'. To use a higher version, you need to use format version 2.",
    "packdiscoveryerror.folder_structure_too_deep": "Folder structure in pack is too deep.",
    "uiPackError.invalidChildNames": "%s: Child controls must have unique names: %sIn the future this will be an error and this file won't load.",
    "uiPackError.parseError": "%s: Unable to parse UI JSON file with stack: %s",
    "uiPackError.missingControl": "%s: Can't find the control: %s",
    "uiPackError.missingControlTarget": "%s (%s): Can't find the control '%s' during operation '%s'",
    "uiPackError.missingArrayName": "%s (%s): Missing either the field 'array_name' or 'control_name'.",
    "uiPackError.missingCondition": "%s (%s): Missing condition on operation '%s'.",
    "uiPackError.missingValue": "%s (%s): Missing the value for the operation '%s'.",
    "uiPackError.missingOperation": "%s (%s): Missing operation.",
    "uiPackError.invalidOperationName": "%s (%s): Invalid operation '%s'."
  };

  const LANG_ES = {
    "packdiscoveryerror.manifest_pack_error": "No se puede abrir el pack.",
    "packdiscoveryerror.incomplete_pack": "Pack incompleto.",
    "packdiscoveryerror.missing_manifest": "No se puede encontrar manifiesto en el pack.",
    "packdiscoveryerror.manifest_parse_error": "No se puede analizar el manifiesto del pack con pila: %s",
    "packdiscoveryerror.required_manifest_property_missing": "Falta el elemento '%s' en el manifiesto del pack.",
    "packdiscoveryerror.required_manifest_property_wrong_type": "El elemento '%s' necesario es del tipo erróneo en el manifiesto del pack.",
    "packdiscoveryerror.required_manifest_property_empty": "El elemento '%s' necesario está vacío en el manifiesto del pack.",
    "packdiscoveryerror.required_manifest_property_invalid_value": "El elemento '%s' tiene un valor inválido en el manifiesto del pack.",
    "packdiscoveryerror.malformed_uuid": "El elemento '%s' proporcionado no es un UUID válido en el manifiesto del pack.",
    "packdiscoveryerror.malformed_version": "El elemento '%s' no es compatible con SemVer (semver.org) en el manifiesto del pack.",
    "packdiscoveryerror.missing_modules": "Falta el elemento '%s' en el manifiesto del pack. Cambiando de manera predeterminada al pack de recursos.",
    "packdiscoveryerror.missing_dependency": "Falta elemento necesario con ID '%s' y versión '%s'.",
    "packdiscoveryerror.unsupported_format_version": "No se admite la versión del formato '%s' proporcionada.",
    "packdiscoveryerror.duplicate_uuid": "El elemento '%s' de UUID proporcionado ya existe en el manifiesto del pack.",
    "packdiscoveryerror.multiple_modules": "Se han detectado varios módulos en conflicto en el manifiesto del pack.",
    "packdiscoveryerror.invalid_capability_value": "La capacidad de pack '%s' no está soportada.",
    "packdiscoveryerror.unsupported_format_patch": "El componente de la revisión que se proporcionó en la versión '%s' se va a omitir y se tratará como 0.",
    "packdiscoveryerror.version_too_high": "La propiedad '%s' tiene la versión '%s', que es demasiado alta. El valor más alto que aceptamos es '%s'.",
    "packdiscoveryerror.version_too_low": "La propiedad '%s' tiene la versión '%s', que es demasiado baja. El valor más bajo que aceptamos es '%s'.",
    "packdiscoveryerror.format_version_1_engine_version_cap": "La propiedad '%s' debe tener definido un valor inferior a '%s'. Para usar una versión superior, tienes que utilizar la versión del formato 2.",
    "packdiscoveryerror.folder_structure_too_deep": "La estructura de la carpeta del paquete es demasiado profunda.",
    "uiPackError.invalidChildNames": "%s: Los controles secundarios deben tener nombres únicos: %sEsto dará un error en el futuro y este archivo no se cargará.",
    "uiPackError.parseError": "%s: No se puede analizar el archivo JSON de la IU con la pila: %s",
    "uiPackError.missingControl": "%s: No se encuentra el control: %s",
    "uiPackError.missingControlTarget": "%s (%s): No se ha encontrado el control '%s' durante la operación '%s'",
    "uiPackError.missingArrayName": "%s (%s): Falta el campo 'array_name' o 'control_name'.",
    "uiPackError.missingCondition": "%s (%s): Falta la condición en la operación '%s'.",
    "uiPackError.missingValue": "%s (%s): Falta el valor para la operación '%s'.",
    "uiPackError.missingOperation": "%s (%s): Falta la operación.",
    "uiPackError.invalidOperationName": "%s (%s): Operación '%s' no válida."
  };

  function tr(lang, key, args) {
    const tbl = lang === "es" ? LANG_ES : LANG_EN;
    let tmpl = tbl[key] || LANG_EN[key] || key;
    let idx = 0;
    return tmpl.replace(/%s/g, () => (args && idx < args.length ? String(args[idx++]) : ""));
  }

  const SETTINGS_KEY = "fd_content_log_settings";
  function loadSettings() {
    const def = {
      content_log_gui_enabled: true,
      content_log_gui_level: "inform",
      content_log_gui_show_on_errors: true,
      content_log_file_enabled: true,
      lang: "en"
    };
    try {
      const raw = root.localStorage && root.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.content_log_gui_level === "info") parsed.content_log_gui_level = "inform";
      if (parsed && parsed.content_log_gui_level === "warn") parsed.content_log_gui_level = "warning";
      return Object.assign(def, parsed && typeof parsed === "object" ? parsed : {});
    } catch (e) {
      return def;
    }
  }
  function saveSettings(next) {
    try {
      if (root.localStorage) root.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch (e) {}
  }

  /* ---------- listas oficiales de componentes Bedrock ---------- */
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
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  /* ---------- utilidades JSON con posiciones ---------- */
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

  /* ---------- datos de Mojang (bedrock-samples) ---------- */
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

  /* ---------- recolección de archivos ---------- */
  const cache = new Map();
  const jsonOf = (f) => {
    const c = cache.get(f.id);
    if (c && c.src === f.text) return c;
    let ast = null, diags = [];
    try {
      const parsed = EC.parseJSON(f.text);
      ast = parsed.ast;
      diags = parsed.diags || [];
    } catch (e) { ast = null; }
    const o = { src: f.text, ast, val: ast ? toVal(ast) : null, diags };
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

  /* DateManager.cpp: "%4u-%2u-%2u" + "%2u:%2u:%2u" (localtime, precisión en segundos) */
  function formatTimestamp(d) {
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " +
      p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  /* ============================================================================
     Core::ContentLog + ContentLogReportInWorldSession
     ============================================================================ */
  let sessionSeq = 0;
  let settings = loadSettings();

  function analyze(rootNode, ov) {
    const files = collect(rootNode, ov);
    const now = new Date();
    const timestamp = formatTimestamp(now);
    const lang = settings.lang || "en";
    const t = (key, ...args) => tr(lang, key, args);

    const entries = [];
    const byId = new Map();
    const fileLimit = new Map();

    /* Compositor literal 0x142574bc: "%s[%s][%s]-%s" */
    const writeToLog = (areaName, levelName, f, range, message, key) => {
      const area = AREA_SET.has(areaName) ? areaName : "unknown";
      const level = levelName in LEVELS ? levelName : "unknown";
      const sev = level === "error" ? "error" : level === "warning" ? "warn" : "info";
      const from = range ? range[0] : 0;
      const to = range ? Math.max(range[1], from + 1) : 1;
      const line = f ? lineOfIdx(f.text, from) : 1;
      const path = f ? f.path : "";
      const rawLine = timestamp + "[" + area + "][" + level + "]-" + message;

      const entry = {
        ts: now.getTime(),
        timestamp,
        area,
        level,
        sev,
        key: key || null,
        id: f ? f.id : null,
        path: path || "WorldSession",
        name: f ? f.name : "WorldSession",
        line,
        from,
        to,
        msg: message,
        rawLine,
        cat: area,
        project: true
      };
      entries.push(entry);

      if (f && (sev === "error" || sev === "warn")) {
        let a = byId.get(f.id);
        if (!a) byId.set(f.id, (a = []));
        const cnt = fileLimit.get(f.id) || 0;
        if (cnt < 200) {
          fileLimit.set(f.id, cnt + 1);
          a.push({
            sev,
            from,
            to,
            msg: "[" + area + "][" + level + "]-" + message,
            cat: area,
            area,
            key: key || null,
            project: true
          });
        }
      }
    };

    /* ==================== FASE 1: PACK DISCOVERY & MANIFESTS ==================== */
    const manifestFiles = files.filter((f) => f.name.toLowerCase() === "manifest.json");
    if (!manifestFiles.length && files.length) {
      writeToLog("Packs", "error", files[0], [0, 1], t("packdiscoveryerror.missing_manifest"), "packdiscoveryerror.missing_manifest");
    }

    const dirManifests = new Map();
    manifestFiles.forEach((f) => {
      const dir = f.path.slice(0, f.path.length - f.name.length);
      if (!dirManifests.has(dir)) dirManifests.set(dir, []);
      dirManifests.get(dir).push(f);
    });
    dirManifests.forEach((list) => {
      if (list.length > 1) {
        list.forEach((f) => {
          writeToLog("Packs", "error", f, [0, 1], "Cannot determine which pack manifest to use: Multiple manifests found at the same directory level in the pack's folder hierarchy.", "packdiscoveryerror.multiple_modules");
        });
      }
    });

    const packs = [];
    const seenUuid = new Map();

    manifestFiles.forEach((f) => {
      const j = jsonOf(f);
      if (!j.ast || !isObj(j.val)) {
        const errDiag = j.diags && j.diags.find((d) => d.sev === "error");
        const rg = errDiag ? [errDiag.from, errDiag.to] : [0, 1];
        writeToLog("Packs", "error", f, rg, t("packdiscoveryerror.manifest_parse_error", f.path + (errDiag ? ": " + errDiag.msg : "")), "packdiscoveryerror.manifest_parse_error");
        return;
      }

      const dir = f.path.slice(0, f.path.length - f.name.length);
      const ast = j.ast;
      const val = j.val;

      const fv = getp(ast, ["format_version"]);
      let fmtVer = null;
      if (!fv) {
        writeToLog("Packs", "error", f, [0, 1], t("packdiscoveryerror.required_manifest_property_missing", "format_version"), "packdiscoveryerror.required_manifest_property_missing");
      } else if (typeof fv.node.v !== "number") {
        writeToLog("Packs", "error", f, vRange(fv), t("packdiscoveryerror.required_manifest_property_wrong_type", "format_version"), "packdiscoveryerror.required_manifest_property_wrong_type");
      } else {
        fmtVer = fv.node.v;
        if (fmtVer < 1 || fmtVer > 2) {
          writeToLog("Packs", "error", f, vRange(fv), t("packdiscoveryerror.unsupported_format_version", String(fmtVer)), "packdiscoveryerror.unsupported_format_version");
        }
      }

      const hdr = getp(ast, ["header"]);
      if (!hdr || hdr.node.t !== "o") {
        writeToLog("Packs", "error", f, [0, 1], t("packdiscoveryerror.required_manifest_property_missing", "header"), "packdiscoveryerror.required_manifest_property_missing");
      } else {
        const hName = getp(ast, ["header", "name"]);
        if (!hName) writeToLog("Packs", "error", f, kRange(hdr), t("packdiscoveryerror.required_manifest_property_missing", "name"), "packdiscoveryerror.required_manifest_property_missing");
        else if (hName.node.t !== "s") writeToLog("Packs", "error", f, vRange(hName), t("packdiscoveryerror.required_manifest_property_wrong_type", "name"), "packdiscoveryerror.required_manifest_property_wrong_type");
        else if (!hName.node.v.trim()) writeToLog("Packs", "error", f, vRange(hName), t("packdiscoveryerror.required_manifest_property_empty", "name"), "packdiscoveryerror.required_manifest_property_empty");

        const hUuid = getp(ast, ["header", "uuid"]);
        if (!hUuid) writeToLog("Packs", "error", f, kRange(hdr), t("packdiscoveryerror.required_manifest_property_missing", "uuid"), "packdiscoveryerror.required_manifest_property_missing");
        else if (hUuid.node.t !== "s" || !UUID_RE.test(hUuid.node.v)) writeToLog("Packs", "error", f, vRange(hUuid), t("packdiscoveryerror.malformed_uuid", "uuid"), "packdiscoveryerror.malformed_uuid");
        else {
          const k = hUuid.node.v.toLowerCase();
          if (seenUuid.has(k) && seenUuid.get(k) !== f.id) {
            writeToLog("Packs", "error", f, vRange(hUuid), t("packdiscoveryerror.duplicate_uuid", hUuid.node.v), "packdiscoveryerror.duplicate_uuid");
          } else {
            seenUuid.set(k, f.path);
          }
        }

        const hVer = getp(ast, ["header", "version"]);
        if (!hVer) writeToLog("Packs", "error", f, kRange(hdr), t("packdiscoveryerror.required_manifest_property_missing", "version"), "packdiscoveryerror.required_manifest_property_missing");
        else if (hVer.node.t !== "a" || hVer.node.items.length !== 3 || hVer.node.items.some((x) => typeof x.v !== "number" || x.v < 0)) {
          writeToLog("Packs", "error", f, vRange(hVer), t("packdiscoveryerror.malformed_version", "version"), "packdiscoveryerror.malformed_version");
        }

        const hMin = getp(ast, ["header", "min_engine_version"]);
        if (hMin) {
          if (hMin.node.t !== "a" || hMin.node.items.length !== 3 || hMin.node.items.some((x) => typeof x.v !== "number" || x.v < 0)) {
            writeToLog("Packs", "error", f, vRange(hMin), t("packdiscoveryerror.malformed_version", "min_engine_version"), "packdiscoveryerror.malformed_version");
          } else {
            const mv = hMin.node.items.map((x) => x.v);
            if (fmtVer === 1 && cmpVer(mv, [1, 13, 0]) >= 0) {
              writeToLog("Packs", "error", f, vRange(hMin), t("packdiscoveryerror.format_version_1_engine_version_cap", "min_engine_version", "1.13.0"), "packdiscoveryerror.format_version_1_engine_version_cap");
            }
            if (cmpVer(mv, [1, 8, 0]) < 0) {
              writeToLog("Packs", "warning", f, vRange(hMin), t("packdiscoveryerror.version_too_low", "min_engine_version", mv.join("."), "1.8.0"), "packdiscoveryerror.version_too_low");
            }
            if (VER.minEngine && cmpVer(mv, [VER.minEngine[0] + 1, 0, 0]) >= 0) {
              writeToLog("Packs", "warning", f, vRange(hMin), t("packdiscoveryerror.version_too_high", "min_engine_version", mv.join("."), VER.minEngine.join(".")), "packdiscoveryerror.version_too_high");
            }
          }
        }
      }

      const modsNode = getp(ast, ["modules"]);
      const mods = Array.isArray(val.modules) ? val.modules : [];
      if (!modsNode || modsNode.node.t !== "a" || !modsNode.node.items.length) {
        writeToLog("Packs", "error", f, modsNode ? vRange(modsNode) : [0, 1], t("packdiscoveryerror.missing_modules", "modules"), "packdiscoveryerror.missing_modules");
      } else {
        let scriptModCount = 0;
        modsNode.node.items.forEach((mNode) => {
          const mType = jget(mNode, "type");
          const mUuid = jget(mNode, "uuid");
          const mVer = jget(mNode, "version");
          if (!mType || mType.v.t !== "s") writeToLog("Packs", "error", f, [mNode.s, mNode.e], t("packdiscoveryerror.required_manifest_property_missing", "type"), "packdiscoveryerror.required_manifest_property_missing");
          else if (mType.v.v === "script") {
            scriptModCount++;
            if (scriptModCount > 1) writeToLog("Scripting", "warning", f, [mNode.s, mNode.e], "Plugin [" + f.path + "] - skipped, only one script module allowed per pack.", "Scripting.MultipleScriptModules");
          }
          if (!mUuid || mUuid.v.t !== "s" || !UUID_RE.test(mUuid.v.v)) writeToLog("Packs", "error", f, mUuid ? [mUuid.v.s, mUuid.v.e] : [mNode.s, mNode.e], t("packdiscoveryerror.malformed_uuid", "uuid"), "packdiscoveryerror.malformed_uuid");
          else {
            const mk = mUuid.v.v.toLowerCase();
            if (seenUuid.has(mk) && seenUuid.get(mk) !== f.path) {
              writeToLog("Packs", "error", f, [mUuid.v.s, mUuid.v.e], t("packdiscoveryerror.duplicate_uuid", mUuid.v.v), "packdiscoveryerror.duplicate_uuid");
            } else seenUuid.set(mk, f.path);
          }
          if (!mVer || mVer.v.t !== "a" || mVer.v.items.length !== 3) {
            writeToLog("Packs", "error", f, mVer ? [mVer.v.s, mVer.v.e] : [mNode.s, mNode.e], t("packdiscoveryerror.malformed_version", "version"), "packdiscoveryerror.malformed_version");
          }
        });
      }

      const caps = getp(ast, ["capabilities"]);
      if (caps && caps.node.t === "a") {
        const VALID_CAPS = new Set(["chemistry", "editorExtension", "experimental_custom_ui", "raytraced", "pbr", "script_eval"]);
        caps.node.items.forEach((c) => {
          if (c.t === "s" && !VALID_CAPS.has(c.v)) {
            writeToLog("Packs", "warning", f, [c.s, c.e], t("packdiscoveryerror.invalid_capability_value", c.v), "packdiscoveryerror.invalid_capability_value");
          }
        });
      }

      const types = mods.map((m) => m && m.type);
      const type = types.includes("resources") ? "resources" : types.includes("data") || types.includes("script") ? "data" : types[0] || "other";
      const h = val.header || {};
      const pack = {
        file: f,
        dir,
        ast,
        val,
        type,
        name: String(h.name || f.path),
        uuid: String(h.uuid || "").toLowerCase(),
        version: Array.isArray(h.version) ? h.version : [1, 0, 0],
        minEngine: Array.isArray(h.min_engine_version) ? h.min_engine_version : null,
        deps: Array.isArray(val.dependencies) ? val.dependencies : []
      };
      packs.push(pack);
    });

    const packOf = (f) => { let best = null; packs.forEach((p) => { if (f.path.startsWith(p.dir) && (!best || p.dir.length > best.dir.length)) best = p; }); return best; };
    const rel = (f) => { const p = packOf(f); return p ? f.path.slice(p.dir.length) : f.path; };
    const bpPacks = packs.filter((p) => p.type === "data");
    const rpPacks = packs.filter((p) => p.type === "resources");
    const hasRP = rpPacks.length > 0;

    files.forEach((f) => {
      const r = rel(f), p = packOf(f);
      f.rel = r; f.pack = p;
      if (r.split("/").length > 8) {
        writeToLog("Packs", "warning", f, [0, 1], t("packdiscoveryerror.folder_structure_too_deep"), "packdiscoveryerror.folder_structure_too_deep");
      }
    });

    packs.forEach((p) => {
      const f = p.file, ast = p.ast;
      const modsAst = getp(ast, ["modules"]);
      if (modsAst && modsAst.node.t === "a") modsAst.node.items.forEach((m) => {
        const tm = jget(m, "type"), en = jget(m, "entry");
        if (tm && tm.v.v === "script" && en && en.v.t === "s" && !files.some((x) => x.pack === p && x.rel.toLowerCase() === String(en.v.v).toLowerCase())) {
          writeToLog("Scripting", "error", f, [en.v.s, en.v.e], "Executed script '" + en.v.v + "' could not be loaded.", "packdiscoveryerror.incomplete_pack");
        }
      });

      const deps = getp(ast, ["dependencies"]);
      const depList = deps && deps.node.t === "a" ? deps.node.items : [];
      const modsDeclared = {};
      depList.forEach((d) => {
        const mn = jget(d, "module_name"), du = jget(d, "uuid"), dv = jget(d, "version");
        if (mn && mn.v.t === "s") {
          const name = mn.v.v, ver = dv && dv.v.t === "s" ? dv.v.v : null;
          modsDeclared[name] = ver;
          if (!SCRIPT_MODULES.includes(name)) {
            writeToLog("Packs", "error", f, [mn.v.s, mn.v.e], "Module [" + name + "] is unrecognized. If this is a Native module, did you remember to add it to your manifest.json?", "Packs.UnrecognizedModule");
          }
          if (dv && dv.v.t === "s") {
            const v = dv.v.v;
            if (!/^\d+\.\d+\.\d+(-(beta|rc)[\w.-]*)?$/.test(v)) {
              writeToLog("Packs", "error", f, [dv.v.s, dv.v.e], t("packdiscoveryerror.malformed_version", name), "packdiscoveryerror.malformed_version");
            } else if (name === "@minecraft/server" && verTuple(v)[0] > verTuple(VER.server)[0]) {
              writeToLog("Packs", "warning", f, [dv.v.s, dv.v.e], t("packdiscoveryerror.version_too_high", name, v, VER.server), "packdiscoveryerror.version_too_high");
            }
          } else if (dv && dv.v.t === "a") {
            writeToLog("Packs", "error", f, [dv.v.s, dv.v.e], t("packdiscoveryerror.required_manifest_property_wrong_type", "version"), "packdiscoveryerror.required_manifest_property_wrong_type");
          }
        } else if (du && du.v.t === "s") {
          const target = packs.find((x) => x.uuid === String(du.v.v).toLowerCase());
          const reqVer = dv && dv.v.t === "a" && dv.v.items.length === 3 ? dv.v.items.map((x) => x.v) : [1, 0, 0];
          if (!target) {
            writeToLog("Packs", "error", f, [du.v.s, du.v.e], t("packdiscoveryerror.missing_dependency", du.v.v, reqVer.join(".")), "packdiscoveryerror.missing_dependency");
          } else if (dv && dv.v.t === "a" && dv.v.items.length === 3 && cmpVer(reqVer, target.version) > 0) {
            writeToLog("Packs", "error", f, [dv.v.s, dv.v.e], t("packdiscoveryerror.version_too_low", "dependencies.version", target.version.join("."), reqVer.join(".")), "packdiscoveryerror.version_too_low");
          }
        }
      });
      const srv = modsDeclared["@minecraft/server"], ui = modsDeclared["@minecraft/server-ui"];
      if (srv && ui && verTuple(srv)[0] !== verTuple(ui)[0]) {
        writeToLog("Scripting", "warning", f, deps ? kRange(deps) : [0, 1], "The script pack's context could not be created. Check the content log for dependency errors.", "Scripting.ContextDependencyMismatch");
      }
      p.modsDeclared = modsDeclared;
    });

    /* ==================== FASE 2: JSON & UI ==================== */
    const L = { bpEnt: [], cliEnt: [], geo: [], rc: [], anim: [], ctrl: [], spawn: [], loot: [], block: [], item: [], terrain: [], itemTex: [], uiDefs: [], uiFiles: [], scripts: [], mcf: [] };

    files.forEach((f) => {
      const r = f.rel, p = f.pack, isRP = p ? p.type === "resources" : null;
      if (/\.json$/i.test(f.name)) {
        const j = jsonOf(f);
        if (f.name.toLowerCase() !== "manifest.json" && j.diags && j.diags.length) {
          j.diags.filter((d) => d.sev === "error").forEach((d) => {
            writeToLog("Json", "error", f, [d.from, d.to], "JSON Parse error in file: " + f.path + " (" + d.msg + ")", "JSONValidator.ParseError");
          });
        }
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
        else if (/^ui\/_ui_defs\.json$/.test(r)) L.uiDefs.push(f);
        else if (/^ui\/.+\.json$/.test(r)) L.uiFiles.push(f);
      } else if (/^scripts\/.+\.(js|mjs|ts)$/.test(r)) L.scripts.push(f);
      else if (/^functions\/.+\.mcfunction$/.test(r)) L.mcf.push(f);
    });

    const fileSet = new Set(files.map((f) => f.path.toLowerCase()));
    const relSet = new Set(files.map((f) => f.rel.toLowerCase()));
    const hasRel = (p) => relSet.has(p.toLowerCase());
    const hasTex = (p) => TEX_EXT.some((e) => hasRel(p + "." + e)) || hasRel(p);

    /* -- UIDefRepository (uiPackError.*) -- */
    L.uiDefs.forEach((f) => {
      const j = jsonOf(f);
      if (!j.ast || !isObj(j.val)) {
        writeToLog("UI", "error", f, [0, 1], t("uiPackError.parseError", f.path, "Invalid JSON"), "uiPackError.parseError");
        return;
      }
      const defs = getp(j.ast, ["ui_defs"]);
      if (!defs || defs.node.t !== "a") {
        writeToLog("UI", "error", f, [0, 1], t("uiPackError.missingArrayName", f.path, "ui_defs"), "uiPackError.missingArrayName");
        return;
      }
      if (!defs.node.items.length) {
        writeToLog("UI", "warning", f, vRange(defs), "Didn't find any files!", "UIDefRepository.Empty");
        return;
      }
      defs.node.items.forEach((it) => {
        if (it.t === "s" && !hasRel(it.v)) {
          writeToLog("UI", "error", f, [it.s, it.e], t("uiPackError.missingControlTarget", f.path, "ui_defs", it.v, "include"), "uiPackError.missingControlTarget");
        }
      });
    });

    L.uiFiles.forEach((f) => {
      const j = jsonOf(f);
      if (!j.ast || !isObj(j.val)) {
        writeToLog("UI", "error", f, [0, 1], t("uiPackError.parseError", f.path, "Invalid JSON"), "uiPackError.parseError");
        return;
      }
      const checkUiNode = (n, ctrlName) => {
        if (!n || n.t !== "o") return;
        const mod = jget(n, "modifications");
        if (mod && mod.v.t === "a") {
          mod.v.items.forEach((m) => {
            if (m.t !== "o") return;
            const op = jget(m, "operation");
            if (!op) writeToLog("UI", "error", f, [m.s, m.e], t("uiPackError.missingOperation", f.path, ctrlName || "root"), "uiPackError.missingOperation");
            else if (op.v.t === "s" && !["insert_front", "insert_back", "insert_after", "insert_before", "move_front", "move_back", "move_after", "move_before", "replace", "remove"].includes(op.v.v)) {
              writeToLog("UI", "error", f, [op.v.s, op.v.e], t("uiPackError.invalidOperationName", f.path, ctrlName || "root", op.v.v), "uiPackError.invalidOperationName");
            }
            if (!jget(m, "array_name") && !jget(m, "control_name")) {
              writeToLog("UI", "warning", f, [m.s, m.e], t("uiPackError.missingArrayName", f.path, ctrlName || "root"), "uiPackError.missingArrayName");
            }
          });
        }
        n.props.forEach((p) => { if (p.v.t === "o") checkUiNode(p.v, p.k); });
      };
      checkUiNode(j.ast, "root");
    });

    /* -- identificadores definidos -- */
    const defined = new Set(), bpEntIds = new Map(), cliEntIds = new Map(), geoIds = new Map(), rcIds = new Map(), animIds = new Set(), ctrlIds = new Set();
    L.bpEnt.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const r = getp(j.ast, ["minecraft:entity", "description", "identifier"]);
      if (r && typeof r.node.v === "string") {
        if (bpEntIds.has(r.node.v)) writeToLog("Entity", "error", f, vRange(r), "Entity id '" + r.node.v + "' is invalid.", "Entity.DuplicateId");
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
        if (geoIds.has(id)) writeToLog("Geometry", "error", f, rg, "Error with geometry component: cannot find " + id + " geometry JSON.", "Geometry.DuplicateId");
        else geoIds.set(id, f);
      });
    });
    L.rc.forEach((f) => { const j = jsonOf(f); if (j.val && isObj(j.val.render_controllers)) Object.keys(j.val.render_controllers).forEach((id) => rcIds.set(id, f)); });
    L.anim.forEach((f) => { const j = jsonOf(f); if (j.val && isObj(j.val.animations)) Object.keys(j.val.animations).forEach((id) => animIds.add(id)); });
    L.ctrl.forEach((f) => { const j = jsonOf(f); if (j.val && isObj(j.val.animation_controllers)) Object.keys(j.val.animation_controllers).forEach((id) => ctrlIds.add(id)); });

    /* -- componentes (Components / Entity / Blocks / Item) -- */
    const checkComps = (f, kind, ast, path, label) => {
      const r = getp(ast, path); if (!r || r.node.t !== "o") return;
      const area = kind === "entity" ? "Components" : kind === "block" ? "Blocks" : "Item";
      const navs = [], moves = [];
      r.node.props.forEach((p) => {
        const k = p.k, rg = [p.ks, p.ke];
        if (kind === "entity") {
          if (!/^minecraft:/.test(k)) { writeToLog(area, "error", f, rg, " -> " + f.path + " -> components -> " + k + ":  invalid component", "Components.Invalid"); return; }
          if (blkOnly(k) || itmOnly(k)) writeToLog(area, "error", f, rg, " -> " + f.path + " -> components -> " + k + ":  invalid component", "Components.WrongType");
          else if (!ENT.has(k) && !ENT_FAMILY.test(k)) writeToLog(area, "warning", f, rg, "Candidate has an unknown component: " + k, "Components.Unknown");
          if (/^minecraft:navigation\./.test(k)) navs.push(k);
          if (/^minecraft:movement\./.test(k) || k === "minecraft:movement") moves.push(k);
          if (/^minecraft:behavior\./.test(k) && p.v.t === "o" && !jget(p.v, "priority")) {
            writeToLog("AI", "warning", f, rg, "Attempting to access invalid entity component " + k + ".", "AI.MissingPriority");
          }
          if (k === "minecraft:behavior.use_kinetic_weapon" && p.v.t === "o") {
            const csf = jget(p.v, "can_spread_on_fire");
            if (csf && csf.v.v === true) writeToLog("AI", "error", f, [csf.v.s, csf.v.e], "\"minecraft:behavior.use_kinetic_weapon\" does not support \"can_spread_on_fire\" being set to true.", "AI.KineticWeaponFire");
            const tt = jget(p.v, "track_target");
            if (tt && tt.v.v === false) writeToLog("AI", "error", f, [tt.v.s, tt.v.e], "\"minecraft:behavior.use_kinetic_weapon\" does not support \"track_target\" being set to false.", "AI.KineticWeaponTrack");
          }
        } else if (kind === "block") {
          if (/^minecraft:/.test(k)) {
            if (entOnly(k) || itmOnly(k)) writeToLog(area, "error", f, rg, " -> " + f.path + " -> components -> " + k + ":  invalid component", "Blocks.WrongComponent");
            else if (!BLK.has(k)) writeToLog(area, "warning", f, rg, "Candidate has an unknown component: " + k, "Blocks.UnknownComponent");
          }
        } else {
          if (/^minecraft:/.test(k)) {
            if (entOnly(k) || blkOnly(k)) writeToLog(area, "error", f, rg, "Failed to validate components for item '" + f.name + "' due to the following: - " + k, "Item.WrongComponent");
            else if (!ITM.has(k)) writeToLog(area, "warning", f, rg, "Candidate has an unknown component: " + k, "Item.UnknownComponent");
          }
        }
      });
      if (navs.length > 1) navs.forEach((k) => { const pp = jget(r.node, k); writeToLog("AI", "warning", f, [pp.ks, pp.ke], "Entity specifies '" + k + "', but another navigation control takes precedence.", "AI.MultipleNavigation"); });
      if (moves.length > 1 && new Set(moves).size > 1) moves.forEach((k) => { const pp = jget(r.node, k); writeToLog("AI", "warning", f, [pp.ks, pp.ke], "Entity specifies '" + k + "', but another movement control takes precedence.", "AI.MultipleMovement"); });
    };

    /* ============ ENTIDADES (BP) ============ */
    L.bpEnt.forEach((f) => {
      const j = jsonOf(f); if (!j.ast || !j.val) return;
      const ent = getp(j.ast, ["minecraft:entity"]);
      if (!ent) { writeToLog("Entity", "warning", f, [0, 1], "Failed to load entity definition: missing 'minecraft:entity'", "Entity.MissingRoot"); return; }
      const fv = getp(j.ast, ["format_version"]);
      if (fv && cmpVer(verTuple(fv.node.v), [1, 20, 50]) >= 0 && /\btag:[a-zA-Z0-9_.:-]+/.test(f.text)) {
        const tm = f.text.match(/\btag:[a-zA-Z0-9_.:-]+/);
        const idx = tm ? f.text.indexOf(tm[0]) : 0;
        writeToLog("Entity", "warning", f, [idx, idx + (tm ? tm[0].length : 4)], "tag: has been deprecated in format versions 1.20.50 and above. Use the minecraft:tags component to store all tags instead.", "Entity.DeprecatedTag");
      }
      const idr = getp(j.ast, ["minecraft:entity", "description", "identifier"]);
      if (!idr) { writeToLog("Entity", "error", f, kRange(ent), "Entity id '' is invalid.", "Entity.MissingId"); return; }
      const id = String(idr.node.v);
      if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(id)) writeToLog("Entity", "error", f, vRange(idr), "Entity id '" + id + "' is invalid.", "Entity.InvalidId");
      else if (/^minecraft:/.test(id) && V.state === "ready" && !V.entities.has(id)) writeToLog("Entity", "warning", f, vRange(idr), "'" + id + "' was not found in the active global or base game resource packs.", "Entity.UnknownVanilla");
      const custom = !/^minecraft:/.test(id);
      if (custom && !cliEntIds.has(id)) {
        writeToLog("Rendering", hasRP ? "error" : "warning", f, vRange(idr), "No renderer found - have you set the entity's description:identifier correctly?", "Entity.NoRenderer");
      }
      checkComps(f, "entity", j.ast, ["minecraft:entity", "components"], "components");
      const groups = getp(j.ast, ["minecraft:entity", "component_groups"]);
      const groupNames = new Set();
      if (groups && groups.node.t === "o") groups.node.props.forEach((g) => { groupNames.add(g.k); checkComps(f, "entity", j.ast, ["minecraft:entity", "component_groups", g.k], "component_groups." + g.k); });
      const evs = getp(j.ast, ["minecraft:entity", "events"]);
      const scanEv = (n) => {
        if (!n) return;
        if (n.t === "o") n.props.forEach((p) => {
          if ((p.k === "add" || p.k === "remove") && p.v.t === "o") {
            const cg = jget(p.v, "component_groups");
            if (cg && cg.v.t === "a") cg.v.items.forEach((it) => { if (it.t === "s" && !groupNames.has(it.v)) writeToLog("Entity", "error", f, [it.s, it.e], "Component group '" + it.v + "' not found in 'component_groups'", "Entity.MissingComponentGroup"); });
          }
          scanEv(p.v);
        });
        else if (n.t === "a") n.items.forEach(scanEv);
      };
      if (evs) scanEv(evs.node);
      const loot = getp(j.ast, ["minecraft:entity", "components", "minecraft:loot", "table"]);
      if (loot && typeof loot.node.v === "string" && !hasRel(loot.node.v)) {
        const vanilla = /^loot_tables\/entities\//.test(loot.node.v) && V.state !== "ready";
        writeToLog("LootTable", vanilla ? "warning" : "error", f, vRange(loot), "Error reading file: " + loot.node.v, "LootTable.Missing");
      }
    });

    /* ============ CLIENT ENTITY (RP) ============ */
    const cliUse = new Map();
    L.cliEnt.forEach((f) => {
      const j = jsonOf(f); if (!j.ast || !j.val) return;
      const ce = getp(j.ast, ["minecraft:client_entity"]);
      if (!ce) { writeToLog("Entity", "warning", f, [0, 1], "Failed to parse atomic client entity JSON: " + f.path, "ClientEntity.MissingRoot"); return; }
      const idr = getp(j.ast, ["minecraft:client_entity", "description", "identifier"]);
      if (!idr) { writeToLog("Entity", "error", f, kRange(ce), "No renderer found - have you set the entity's description:identifier correctly?", "ClientEntity.MissingId"); return; }
      const id = String(idr.node.v);
      if (!/^minecraft:/.test(id) && !bpEntIds.has(id) && bpPacks.length) writeToLog("Entity", "error", f, vRange(idr), "Entity id '" + id + "' is invalid.", "ClientEntity.MissingBPEntity");
      else if (/^minecraft:/.test(id) && !bpEntIds.has(id) && V.state === "ready" && !V.entities.has(id)) writeToLog("Entity", "warning", f, vRange(idr), "'" + id + "' was not found in the active global or base game resource packs.", "ClientEntity.UnknownVanilla");
      const d = (j.val["minecraft:client_entity"] || {}).description || {};
      const keys = { geometry: Object.keys(d.geometry || {}), textures: Object.keys(d.textures || {}), materials: Object.keys(d.materials || {}) };
      const tx = getp(j.ast, ["minecraft:client_entity", "description", "textures"]);
      if (tx && tx.node.t === "o") tx.node.props.forEach((p) => {
        if (p.v.t !== "s") return;
        const path = p.v.v, lc = path.toLowerCase();
        if (hasTex(path) || (V.state === "ready" && V.tex.has(lc))) return;
        const verifiable = /^textures\/(entity|models)\//.test(lc);
        writeToLog("Texture", V.state === "ready" && verifiable ? "error" : "warning", f, [p.v.s, p.v.e], "Error reading file: " + path, "Texture.Missing");
      });
      const gm = getp(j.ast, ["minecraft:client_entity", "description", "geometry"]);
      if (gm && gm.node.t === "o") gm.node.props.forEach((p) => {
        if (p.v.t !== "s") return;
        const gid = p.v.v;
        if (geoIds.has(gid) || geoIds.has(gid.split(":")[0]) || vanillaHasId("geo", gid)) return;
        writeToLog("Geometry", V.state === "ready" ? "error" : "warning", f, [p.v.s, p.v.e], "Error with geometry component: cannot find " + gid + " geometry JSON.", "Geometry.Missing");
      });
      const rcs = getp(j.ast, ["minecraft:client_entity", "description", "render_controllers"]);
      if (rcs && rcs.node.t === "a") rcs.node.items.forEach((it) => {
        const rid = it.t === "s" ? it.v : it.t === "o" && it.props[0] ? it.props[0].k : null;
        if (!rid) return;
        const rg = it.t === "s" ? [it.s, it.e] : [it.props[0].ks, it.props[0].ke];
        if (!cliUse.has(rid)) cliUse.set(rid, []);
        cliUse.get(rid).push({ f, keys });
        if (rcIds.has(rid) || vanillaHasId("rc", rid)) return;
        writeToLog("Rendering", "warning", f, rg, "Invalid render controller: " + rid, "Rendering.MissingController");
      });
      const an = getp(j.ast, ["minecraft:client_entity", "description", "animations"]);
      if (an && an.node.t === "o") an.node.props.forEach((p) => {
        if (p.v.t !== "s") return;
        const aid = p.v.v;
        if (animIds.has(aid) || ctrlIds.has(aid) || vanillaHasId("anim", aid) || vanillaHasId("ctrl", aid)) return;
        writeToLog("Animation", "warning", f, [p.v.s, p.v.e], "Atomic client entity '" + id + "' contains invalid Molang scripts or animation aliases. Review the preceding diagnostics and ensure scripts.animate aliases match description.animations.", "Animation.Missing");
      });
    });

    /* render controllers */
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
              if (users.every((u) => !u.keys[group].includes(m[2]))) {
                writeToLog("Rendering", "error", f, [n.s, n.e], "Render Controller: " + c.k + " is missing its " + m[0] + " (" + users.map((u) => u.f.name).join(", ") + ")", "Rendering.UndefinedSymbol");
              }
            }
          } else if (n.t === "o") n.props.forEach((p) => scan(p.v));
          else if (n.t === "a") n.items.forEach(scan);
        };
        scan(c.v);
      });
    });

    /* animation controllers */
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
            if (!users.some((a) => Object.prototype.hasOwnProperty.call(a, nm))) {
              writeToLog("Animation", "warning", f, it.t === "s" ? [it.s, it.e] : [it.props[0].ks, it.props[0].ke], "Atomic client entity '" + c.k + "' contains invalid Molang scripts or animation aliases. Review the preceding diagnostics and ensure scripts.animate aliases match description.animations.", "Animation.MissingAlias");
            }
          });
        });
      });
    });

    /* spawn rules */
    L.spawn.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const r = getp(j.ast, ["minecraft:spawn_rules", "description", "identifier"]);
      if (!r || typeof r.node.v !== "string") {
        writeToLog("Entity", "error", f, [0, 1], "Missing identifier in spawn rule file", "SpawnRules.MissingId");
        return;
      }
      const id = r.node.v;
      if (bpEntIds.has(id)) return;
      if (/^minecraft:/.test(id)) {
        if (V.state === "ready" && !V.entities.has(id)) writeToLog("Entity", "warning", f, vRange(r), "'" + id + "' was not found in the active global or base game resource packs.", "SpawnRules.UnknownVanilla");
        return;
      }
      writeToLog("Entity", "error", f, vRange(r), "Entity id '" + id + "' is invalid.", "SpawnRules.UndefinedEntity");
    });

    /* ============ BLOQUES / ITEMS / TEXTURAS ============ */
    const terrainKeys = new Set(), itemTexKeys = new Set();
    L.terrain.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const td = getp(j.ast, ["texture_data"]); if (!td || td.node.t !== "o") return;
      td.node.props.forEach((p) => {
        terrainKeys.add(p.k);
        const tex = jget(p.v, "textures"); if (!tex) return;
        const check = (n) => {
          if (n.t === "s" && !hasTex(n.v) && !(V.state === "ready" && V.tex.has(n.v.toLowerCase()))) writeToLog("Texture", "error", f, [n.s, n.e], "Error reading file: " + n.v, "Texture.TerrainMissing");
          else if (n.t === "a") n.items.forEach(check);
          else if (n.t === "o") { const pth = jget(n, "path"); if (pth) check(pth.v); }
        };
        check(tex.v);
      });
    });
    L.itemTex.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const td = getp(j.ast, ["texture_data"]); if (!td || td.node.t !== "o") return;
      td.node.props.forEach((p) => {
        itemTexKeys.add(p.k);
        const tex = jget(p.v, "textures"); if (!tex) return;
        const check = (n) => {
          if (n.t === "s" && !hasTex(n.v) && !(V.state === "ready" && V.tex.has(n.v.toLowerCase()))) writeToLog("Texture", "error", f, [n.s, n.e], "Error reading file: " + n.v, "Texture.ItemMissing");
          else if (n.t === "a") n.items.forEach(check);
        };
        check(tex.v);
      });
    });
    const blockIds = new Set();
    L.block.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const b = getp(j.ast, ["minecraft:block"]);
      if (!b) { writeToLog("Blocks", "error", f, [0, 1], " -> minecraft:block:  missing required field", "Blocks.MissingRoot"); return; }
      const fv = getp(j.ast, ["format_version"]);
      const idr = getp(j.ast, ["minecraft:block", "description", "identifier"]);
      if (!idr) writeToLog("Blocks", "error", f, kRange(b), "Block name is missing in block descriptor", "Blocks.MissingId");
      else {
        if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(String(idr.node.v))) writeToLog("Blocks", "error", f, vRange(idr), "The block \"" + idr.node.v + "\" specified in \"" + f.path + "\" is not a valid block.", "Blocks.InvalidId");
        else blockIds.add(String(idr.node.v));
      }
      checkComps(f, "block", j.ast, ["minecraft:block", "components"], "components");
      const bComps = getp(j.ast, ["minecraft:block", "components"]);
      if (bComps && bComps.node.t === "o") {
        const uCube = jget(bComps.node, "minecraft:unit_cube");
        const bGeo = jget(bComps.node, "minecraft:geometry");
        if (uCube && bGeo) writeToLog("Blocks", "error", f, [bGeo.ks, bGeo.ke], "A block cannot have both a unit cube and a geometry component.", "Blocks.UnitCubeAndGeometry");
        if (bGeo) {
          const gid = bGeo.v.t === "s" ? bGeo.v.v : (jget(bGeo.v, "identifier") && jget(bGeo.v, "identifier").v.t === "s" ? jget(bGeo.v, "identifier").v.v : null);
          if (gid && !/^minecraft:/.test(gid) && !geoIds.has(gid) && !geoIds.has(gid.split(":")[0]) && !vanillaHasId("geo", gid)) {
            writeToLog("Geometry", "error", f, [bGeo.v.s, bGeo.v.e], " -> components -> minecraft:geometry -> identifier:  Missing referenced asset " + gid, "Blocks.MissingGeometry");
          }
        }
        const rp = jget(bComps.node, "minecraft:redstone_producer");
        const rc = jget(bComps.node, "minecraft:redstone_consumer");
        if (rp && rc) writeToLog("Blocks", "error", f, [rc.ks, rc.ke], "Block cannot have both \"minecraft:redstone_producer\" and \"minecraft:redstone_consumer\" components.", "Blocks.RedstoneConflict");
      }
      const mi = getp(j.ast, ["minecraft:block", "components", "minecraft:material_instances"]);
      if (mi && mi.node.t === "o") {
        const methods = new Set();
        mi.node.props.forEach((inst) => {
          const texProp = jget(inst.v, "texture");
          if (texProp && texProp.v.t === "s" && !terrainKeys.has(texProp.v.v)) writeToLog("Texture", hasRP && L.terrain.length ? "error" : "warning", f, [texProp.v.s, texProp.v.e], "Error reading file: " + texProp.v.v, "Texture.UndefinedTerrain");
          const rm = jget(inst.v, "render_method");
          if (rm && rm.v.t === "s") methods.add(rm.v.v);
          const iso = jget(inst.v, "isotropic");
          if (iso && fv && cmpVer(verTuple(fv.node.v), [1, 21, 70]) < 0) {
            writeToLog("Blocks", "error", f, [iso.ks, iso.ke], "'minecraft:material_instances' cannot use 'isotropic' member with 'format_version' < 1.21.70", "Blocks.IsotropicFormatVersion");
          }
        });
        if (methods.size > 1) {
          writeToLog("Blocks", "warning", f, kRange(mi), "All MaterialInstances must use the same render_method for a given block. This may create rendering issues otherwise.", "Blocks.MixedRenderMethod");
        }
      }
      const bloot = getp(j.ast, ["minecraft:block", "components", "minecraft:loot"]);
      if (bloot && bloot.node.t === "s" && !hasRel(bloot.node.v)) {
        const bname = idr && typeof idr.node.v === "string" ? idr.node.v : f.name;
        writeToLog("LootTable", "warning", f, vRange(bloot), "Block " + bname + " has a BlockLootComponent with loot table '" + bloot.node.v + "' but the table could not be found. The block will drop nothing.", "Blocks.MissingLootTable");
      }
    });
    L.item.forEach((f) => {
      const j = jsonOf(f); if (!j.ast) return;
      const it = getp(j.ast, ["minecraft:item"]);
      if (!it) { writeToLog("Item", "error", f, [0, 1], " Error Parsing Item '" + f.path + "':", "Item.MissingRoot"); return; }
      const idr = getp(j.ast, ["minecraft:item", "description", "identifier"]);
      const itemId = idr && typeof idr.node.v === "string" ? idr.node.v : f.name;
      if (!idr) writeToLog("Item", "error", f, kRange(it), "Item missing a name?! please fix", "Item.MissingId");
      else if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(itemId)) writeToLog("Item", "error", f, vRange(idr), "Failed to register item with name '" + itemId + "', this means the item could not be found in the item registry", "Item.InvalidId");
      const comps = getp(j.ast, ["minecraft:item", "components"]);
      if (comps && comps.node.t !== "o") writeToLog("Item", "error", f, vRange(comps), "Item 'components' should be a json object", "Item.ComponentsNotObject");
      checkComps(f, "item", j.ast, ["minecraft:item", "components"], "components");
      const ic = getp(j.ast, ["minecraft:item", "components", "minecraft:icon"]);
      if (!ic && comps && comps.node.t === "o") {
        writeToLog("Item", "warning", f, kRange(comps), " Item '" + itemId + "' doesn't have an icon.", "Item.NoIcon");
      } else if (ic) {
        const ti = ic.node.t === "s" ? ic.node : (jget(ic.node, "textures") ? jget(jget(ic.node, "textures").v, "default") && jget(jget(ic.node, "textures").v, "default").v : (jget(ic.node, "texture") || {}).v);
        if (ti && ti.t === "s" && !itemTexKeys.has(ti.v)) writeToLog("Texture", L.itemTex.length ? "error" : "warning", f, [ti.s, ti.e], "Error reading file: " + ti.v, "Texture.UndefinedItem");
      }
      if (comps && comps.node.t === "o") {
        const food = jget(comps.node, "minecraft:food");
        if (food && !jget(comps.node, "minecraft:use_duration") && !jget(comps.node, "minecraft:use_modifiers")) {
          writeToLog("Item", "warning", f, [food.ks, food.ke], "When an item has a food component, it becomes edible to the player. Must have the 'minecraft:use_duration' component in order to function properly.", "Item.FoodNoUseDuration");
        }
        const bp = jget(comps.node, "minecraft:block_placer");
        if (bp && bp.v.t === "o") {
          const blk = jget(bp.v, "block");
          const rep = jget(bp.v, "replace_block_item");
          if (blk && blk.v.t === "s" && rep && rep.v.v === true && blk.v.v !== itemId) {
            writeToLog("Item", "error", f, [blk.v.s, blk.v.e], "\"minecraft:block_placer\": Item identifier " + itemId + " does not match the block identifier " + blk.v.v + ". Cannot replace the block item.", "Item.BlockPlacerMismatch");
          }
        }
      }
    });

    /* ==================== FASE 3: SCRIPTING & COMMANDS ==================== */
    if (L.scripts.length) {
      L.scripts.forEach((f) => {
        const src = f.text; if (!src || src.length > 6e5) return;
        const p = f.pack, declared = p ? p.modsDeclared || {} : {};
        if (EC && EC.langOf) {
          const flang = EC.langOf(f.name);
          if (flang === "js" || flang === "ts") {
            try {
              const sDiags = EC.lint(src, flang, { acorn: root.acorn, name: f.name }).filter((d) => d.sev === "error");
              sDiags.forEach((d) => {
                writeToLog("Scripting", "error", f, [d.from, d.to], "Script EngineError thrown: " + d.msg, "Scripting.EngineError");
              });
            } catch (e) {}
          }
        }
        let m;
        const imp = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)(["'])([^"']+)\1/g;
        while ((m = imp.exec(src))) {
          const spec = m[2], at = m.index + m[0].lastIndexOf(spec);
          if (/^@minecraft\//.test(spec)) {
            if (!SCRIPT_MODULES.includes(spec)) {
              writeToLog("Scripting", "error", f, [at, at + spec.length], "Module [" + spec + "] is unrecognized. If this is a Native module, did you remember to add it to your manifest.json?", "Scripting.UnrecognizedModule");
            } else if (p && !(spec in declared)) {
              writeToLog("Scripting", "error", f, [at, at + spec.length], "The script pack's context could not be created. Check the content log for dependency errors.", "Scripting.MissingDependency");
            }
          } else if (/^\.{1,2}\//.test(spec)) {
            const dir = f.path.split("/").slice(0, -1);
            spec.split("/").forEach((s) => { if (s === "..") dir.pop(); else if (s !== ".") dir.push(s); });
            const pt = dir.join("/").toLowerCase();
            if (!["", ".js", ".ts", ".mjs", "/index.js", "/index.ts"].some((e) => fileSet.has(pt + e))) {
              writeToLog("Scripting", "error", f, [at, at + spec.length], "Executed script '" + spec + "' could not be loaded.", "Scripting.ModuleNotFound");
            }
          }
        }
        const srvVer = declared["@minecraft/server"];
        const major = srvVer ? verTuple(srvVer)[0] : null;
        const re1 = /\bworld\.events\b/g;
        while ((m = re1.exec(src))) writeToLog("Scripting", "error", f, [m.index, m.index + m[0].length], "Script EngineError thrown: TypeError: cannot read property 'tick' of undefined (world.events)", "Scripting.EngineError");
        if (major && major >= 2) {
          const re2 = /\brunCommandAsync\b/g;
          while ((m = re2.exec(src))) writeToLog("Scripting", "warning", f, [m.index, m.index + m[0].length], "'runCommandAsync' is deprecated in @minecraft/server " + srvVer, "Scripting.DeprecatedAPI");
        }
        const re3 = /\bspawnEntity\s*\(\s*(["'`])([^"'`$]+)\1/g;
        const reT = /\btypeId\s*[=!]==?\s*(["'`])([^"'`$]+)\1/g;
        const checkEnt = (re, levelName) => {
          while ((m = re.exec(src))) {
            const id = m[2], at = m.index + m[0].lastIndexOf(id);
            if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(id) || defined.has(id)) continue;
            if (/^minecraft:/.test(id)) {
              if (levelName === "error" && V.state === "ready" && !V.entities.has(id)) {
                writeToLog("Scripting", "warning", f, [at, at + id.length], "'" + id + "' was not found in the active global or base game resource packs.", "Scripting.UnknownVanillaEntity");
              }
              continue;
            }
            writeToLog("Scripting", levelName, f, [at, at + id.length], "'" + id + "' was not found in the active global or base game resource packs.", "Scripting.UndefinedEntity");
          }
        };
        checkEnt(re3, "error");
        checkEnt(reT, "warning");
      });
    }

    if (L.mcf.length) {
      L.mcf.forEach((f) => {
        const re = /^\s*\/?(?:execute\b.*\brun\s+)?summon\s+([a-z0-9_.-]+:[a-z0-9_.-]+)/gm;
        let m;
        while ((m = re.exec(f.text))) {
          const id = m[1], at = m.index + m[0].lastIndexOf(id);
          if (defined.has(id)) continue;
          if (/^minecraft:/.test(id)) {
            if (V.state === "ready" && !V.entities.has(id)) writeToLog("Commands", "warning", f, [at, at + id.length], "'" + id + "' was not found in the active global or base game resource packs.", "Commands.UnknownVanillaEntity");
            continue;
          }
          writeToLog("Commands", "error", f, [at, at + id.length], "Entity id '" + id + "' is invalid.", "Commands.UndefinedEntity");
        }
      });
    }

    /* ==================== FASE 4: RESUMEN DE SESIÓN ==================== */
    const counts = { error: 0, warn: 0, inform: 0, verbose: 0 };
    const cats = {};
    const all = [];
    entries.forEach((e) => {
      if (e.level === "error") counts.error++;
      else if (e.level === "warning") counts.warn++;
      else if (e.level === "inform") counts.inform++;
      else if (e.level === "verbose") counts.verbose++;
      cats[e.area] = (cats[e.area] || 0) + 1;
      if (e.level === "error" || e.level === "warning") all.push(e);
    });

    if (!entries.length) {
      writeToLog("Log", "inform", null, null, "ContentLog: " + bpPacks.length + " BP, " + rpPacks.length + " RP loaded with 0 errors", "Log.SessionReady");
      counts.inform++;
      cats.Log = (cats.Log || 0) + 1;
    }

    all.sort((a, b) => (a.sev === b.sev ? 0 : a.sev === "error" ? -1 : 1) || a.path.localeCompare(b.path) || a.from - b.from);
    const sig = all.map((d) => (d.id || "") + d.sev + d.from + d.area).join("|");
    const seq = ++sessionSeq;
    const session = {
      id: seq,
      fileName: "ContentLog_" + seq + ".txt",
      startedAt: now.toISOString(),
      timestamp,
      packsLoaded: packs.length,
      bpCount: bpPacks.length,
      rpCount: rpPacks.length,
      scriptFiles: L.scripts.length
    };
    return { byId, all, entries, counts, cats, sig, vanilla: V.state, session };
  }

  function exportContentLogText(minLevel) {
    const res = last || run();
    if (!res) return "";
    const minRank = LEVELS[minLevel || "verbose"] ?? 0;
    return res.entries
      .filter((e) => (LEVELS[e.level] ?? 1) >= minRank)
      .map((e) => e.rawLine)
      .join("\n");
  }

  /* ---------- API pública ---------- */
  let last = null, timer = null, getRoot = () => (typeof state !== "undefined" && state && state.root) || null, getOverrides = () => null;
  const listeners = [];

  function run() {
    const r = getRoot(); if (!r) return null;
    const prev = last && last.sig;
    last = analyze(r, getOverrides());
    if (V.state === "idle") setTimeout(loadVanilla, 800);
    listeners.forEach((cb) => { try { cb(last, prev !== last.sig); } catch (e) {} });
    return last;
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(run, 250); }

  root.FD_CHECK = {
    CATS: AREAS,
    AREAS,
    LEVELS,
    LEVEL_NAMES,
    analyze,
    run,
    schedule,
    simulateWorld: run,
    loadVanilla,
    exportContentLogText,
    get settings() { return settings; },
    setSettings: (patch) => { settings = Object.assign({}, settings, patch || {}); saveSettings(settings); },
    get last() { return last; },
    forNode: (id) => ((last && last.byId.get(id)) || []).filter((d) => !d.local && (d.sev === "error" || d.sev === "warn")),
    sevOf: function sevOf(n) {
      if (!last) return null;
      if (n.type === "file") {
        const a = last.byId.get(n.id);
        return !a || !a.length ? null : a.some((d) => d.sev === "error") ? "error" : a.some((d) => d.sev === "warn") ? "warn" : null;
      }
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
