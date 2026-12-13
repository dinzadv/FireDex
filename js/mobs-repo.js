(function() {
  "use strict";
  const C = window.FD_MOBS_CORE, D = window.FD_MOBS_DATA;
  const LOCAL = FD_URL("mc/mobs/");
  const CDN = ["https://cdn.jsdelivr.net/gh/Mojang/bedrock-samples@main/", "https://raw.githubusercontent.com/Mojang/bedrock-samples/main/"];
  const LIST_URL = "https://data.jsdelivr.com/v1/packages/gh/Mojang/bedrock-samples@main?structure=flat";
  const KEEP = /^(behavior_pack\/(entities|spawn_rules|loot_tables|trading)\/|resource_pack\/(entity|models|animations|animation_controllers|render_controllers|textures\/entity|textures\/models)\/)/;
  const SKIP = /^(arrow|boat|chest_boat|minecart|chest_minecart|hopper_minecart|tnt_minecart|furnace_minecart|command_block_minecart|snowball|egg|ender_pearl|thrown_trident|fireball|small_fireball|dragon_fireball|wither_skull|wither_skull_dangerous|shulker_bullet|llama_spit|fishing_hook|lightning_bolt|tnt|falling_block|item|xp_orb|xp_bottle|painting|armor_stand|ender_crystal|eye_of_ender_signal|evocation_fang|area_effect_cloud|leash_knot|tripod_camera|fireworks_rocket|splash_potion|lingering_potion|thrown_potion|player|agent|balloon|ice_bomb|breeze_wind_charge_projectile|wind_charge_projectile|ominous_item_spawner|bogged_arrow|npc|moving_block|lightning|eye_of_ender|glow_item_frame|item_frame|trident|potion|firework|boat_chest)$/;
  const texts = new Map();
  let state = { origin: "none", files: null, index: null, mobs: null };
  let readyP = null;
  const fetchOk = (u) => fetch(u).then((r) => {
    if (!r.ok) throw new Error(u + " " + r.status);
    return r;
  });
  async function init() {
    if (readyP) return readyP;
    readyP = (async () => {
      try {
        const idx = C.parse(await (await fetchOk(LOCAL + "index.json")).text());
        if (idx && idx.v === 1 && Array.isArray(idx.files)) {
          state = { origin: "local", files: new Set(idx.files), index: idx, mobs: idx.mobs || null };
          return state;
        }
      } catch (e) {
      }
      try {
        const r = await fetchOk(LIST_URL);
        const j = await r.json();
        const set = new Set();
        (j.files || []).forEach((f) => {
          const n = String(f.name || "").replace(/^\//, "");
          if (KEEP.test(n)) set.add(n);
        });
        if (set.size) state = { origin: "cdn", files: set, index: null, mobs: null };
      } catch (e) {
      }
      return state;
    })();
    return readyP;
  }
  async function getRaw(rel) {
    const urls = [];
    if (state.origin === "local") urls.push(LOCAL + rel);
    CDN.forEach((c) => urls.push(c + rel));
    let err = null;
    for (const u of urls) {
      try {
        return await fetchOk(u);
      } catch (e) {
        err = e;
      }
    }
    throw err || new Error("not found " + rel);
  }
  const provider = {
    get index() {
      return state.index;
    },
    has: (rel) => state.files ? state.files.has(rel) : true,
    text: async (rel) => {
      if (texts.has(rel)) return texts.get(rel);
      const t = await (await getRaw(rel)).text();
      texts.set(rel, t);
      return t;
    },
    bin: async (rel) => {
      const blob = await (await getRaw(rel)).blob();
      return await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = () => rej(fr.error);
        fr.readAsDataURL(blob);
      });
    },
    list: (dirs) => state.files ? [...state.files].filter((f) => dirs.some((d) => f.startsWith(d))) : []
  };
  async function list() {
    await init();
    const known = D.MOBS.map((m) => ({ id: m.id, cat: m.cat, en: m.en, es: m.es, vanilla: true }));
    const seen = new Set(known.map((m) => m.id));
    const extra = [];
    const ids = state.mobs || (state.files ? [...state.files].filter((f) => /^behavior_pack\/entities\/[^/]+\.json$/.test(f)).map((f) => f.split("/").pop().replace(/\.json$/, "")) : []);
    ids.forEach((id) => {
      if (seen.has(id) || SKIP.test(id)) return;
      if (state.files && !state.files.has("resource_pack/entity/" + id + ".entity.json")) return;
      const i = D.mobInfo(id);
      extra.push({ id, cat: "other", en: i.en, es: i.es, vanilla: true });
    });
    return known.concat(extra.sort((a, b) => a.id.localeCompare(b.id)));
  }
  async function load(id) {
    await init();
    return C.resolveBundle(provider, id, { source: "vanilla" });
  }
  window.FD_MOBS_REPO = { init, list, load, provider, get origin() {
    return state.origin;
  } };
})();
