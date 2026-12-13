(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FD_MOBS_DATA = factory();
})(typeof self !== "undefined" ? self : this, function() {
  "use strict";
  const CATS = [
    { id: "passive", en: "Passive", es: "Pasivos" },
    { id: "neutral", en: "Neutral", es: "Neutrales" },
    { id: "hostile", en: "Hostile", es: "Hostiles" },
    { id: "boss", en: "Bosses", es: "Jefes" },
    { id: "other", en: "Other", es: "Otros" }
  ];
  const RAW = [
    ["passive", "allay", "Allay", "Allay"],
    ["passive", "armadillo", "Armadillo", "Armadillo"],
    ["passive", "axolotl", "Axolotl", "Ajolote"],
    ["passive", "bat", "Bat", "Murci\xE9lago"],
    ["passive", "camel", "Camel", "Camello"],
    ["passive", "cat", "Cat", "Gato"],
    ["passive", "chicken", "Chicken", "Gallina"],
    ["passive", "cod", "Cod", "Bacalao"],
    ["passive", "cow", "Cow", "Vaca"],
    ["passive", "donkey", "Donkey", "Burro"],
    ["passive", "fox", "Fox", "Zorro"],
    ["passive", "frog", "Frog", "Rana"],
    ["passive", "glow_squid", "Glow Squid", "Calamar luminoso"],
    ["passive", "goat", "Goat", "Cabra"],
    ["passive", "happy_ghast", "Happy Ghast", "Ghast feliz"],
    ["passive", "horse", "Horse", "Caballo"],
    ["passive", "mooshroom", "Mooshroom", "Champi\xF1aca"],
    ["passive", "mule", "Mule", "Mula"],
    ["passive", "ocelot", "Ocelot", "Ocelote"],
    ["passive", "parrot", "Parrot", "Loro"],
    ["passive", "pig", "Pig", "Cerdo"],
    ["passive", "pufferfish", "Pufferfish", "Pez globo"],
    ["passive", "rabbit", "Rabbit", "Conejo"],
    ["passive", "salmon", "Salmon", "Salm\xF3n"],
    ["passive", "sheep", "Sheep", "Oveja"],
    ["passive", "skeleton_horse", "Skeleton Horse", "Caballo esqueleto"],
    ["passive", "sniffer", "Sniffer", "Sniffer"],
    ["passive", "snow_golem", "Snow Golem", "G\xF3lem de nieve"],
    ["passive", "squid", "Squid", "Calamar"],
    ["passive", "strider", "Strider", "Strider"],
    ["passive", "tadpole", "Tadpole", "Renacuajo"],
    ["passive", "tropicalfish", "Tropical Fish", "Pez tropical"],
    ["passive", "turtle", "Turtle", "Tortuga"],
    ["passive", "villager_v2", "Villager", "Aldeano"],
    ["passive", "wandering_trader", "Wandering Trader", "Comerciante errante"],
    ["passive", "zombie_horse", "Zombie Horse", "Caballo zombi"],
    ["neutral", "bee", "Bee", "Abeja"],
    ["neutral", "cave_spider", "Cave Spider", "Ara\xF1a de cueva"],
    ["neutral", "dolphin", "Dolphin", "Delf\xEDn"],
    ["neutral", "enderman", "Enderman", "Enderman"],
    ["neutral", "iron_golem", "Iron Golem", "G\xF3lem de hierro"],
    ["neutral", "llama", "Llama", "Llama"],
    ["neutral", "panda", "Panda", "Panda"],
    ["neutral", "piglin", "Piglin", "Piglin"],
    ["neutral", "polar_bear", "Polar Bear", "Oso polar"],
    ["neutral", "spider", "Spider", "Ara\xF1a"],
    ["neutral", "trader_llama", "Trader Llama", "Llama de comerciante"],
    ["neutral", "wolf", "Wolf", "Lobo"],
    ["neutral", "zombie_pigman", "Zombified Piglin", "Piglin zombificado"],
    ["hostile", "blaze", "Blaze", "Blaze"],
    ["hostile", "bogged", "Bogged", "Pantanoso"],
    ["hostile", "breeze", "Breeze", "Breeze"],
    ["hostile", "creaking", "Creaking", "Crujidor"],
    ["hostile", "creeper", "Creeper", "Creeper"],
    ["hostile", "drowned", "Drowned", "Ahogado"],
    ["hostile", "elder_guardian", "Elder Guardian", "Guardi\xE1n anciano"],
    ["hostile", "endermite", "Endermite", "Endermite"],
    ["hostile", "evocation_illager", "Evoker", "Evocador"],
    ["hostile", "ghast", "Ghast", "Ghast"],
    ["hostile", "guardian", "Guardian", "Guardi\xE1n"],
    ["hostile", "hoglin", "Hoglin", "Hoglin"],
    ["hostile", "husk", "Husk", "Husk"],
    ["hostile", "magma_cube", "Magma Cube", "Cubo de magma"],
    ["hostile", "phantom", "Phantom", "Phantom"],
    ["hostile", "piglin_brute", "Piglin Brute", "Piglin bruto"],
    ["hostile", "pillager", "Pillager", "Saqueador"],
    ["hostile", "ravager", "Ravager", "Devastador"],
    ["hostile", "shulker", "Shulker", "Shulker"],
    ["hostile", "silverfish", "Silverfish", "Lepisma"],
    ["hostile", "skeleton", "Skeleton", "Esqueleto"],
    ["hostile", "slime", "Slime", "Slime"],
    ["hostile", "stray", "Stray", "Vagabundo"],
    ["hostile", "vex", "Vex", "Vex"],
    ["hostile", "vindicator", "Vindicator", "Vindicador"],
    ["hostile", "warden", "Warden", "Warden"],
    ["hostile", "witch", "Witch", "Bruja"],
    ["hostile", "wither_skeleton", "Wither Skeleton", "Esqueleto wither"],
    ["hostile", "zoglin", "Zoglin", "Zoglin"],
    ["hostile", "zombie", "Zombie", "Zombi"],
    ["hostile", "zombie_villager_v2", "Zombie Villager", "Aldeano zombi"],
    ["boss", "ender_dragon", "Ender Dragon", "Drag\xF3n del End"],
    ["boss", "wither", "Wither", "Wither"]
  ];
  const MOBS = RAW.map((r) => ({ cat: r[0], id: r[1], en: r[2], es: r[3] }));
  const BY_ID = {};
  MOBS.forEach((m) => {
    BY_ID[m.id] = m;
  });
  function titleOf(id) {
    return String(id).split("_").filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  }
  function mobInfo(id) {
    return BY_ID[id] || { cat: "other", id, en: titleOf(id), es: titleOf(id) };
  }
  const GOALS = [
    { id: "float", en: "Float in water", es: "Flotar en el agua", key: "minecraft:behavior.float", def: { priority: 0 }, p: 0 },
    { id: "panic", en: "Panic when hurt", es: "Entrar en p\xE1nico al ser da\xF1ado", key: "minecraft:behavior.panic", def: { priority: 1, speed_multiplier: 1.25 }, p: 1 },
    { id: "melee", en: "Melee attack", es: "Ataque cuerpo a cuerpo", key: "minecraft:behavior.melee_attack", def: { priority: 3, speed_multiplier: 1, track_target: true }, p: 3, needs: { "minecraft:attack": { damage: 3 } } },
    { id: "leap", en: "Leap at target", es: "Saltar hacia el objetivo", key: "minecraft:behavior.leap_at_target", def: { priority: 4, yd: 0.4, must_be_on_ground: true }, p: 4 },
    {
      id: "ranged",
      en: "Ranged attack (snowballs)",
      es: "Ataque a distancia (bolas de nieve)",
      key: "minecraft:behavior.ranged_attack",
      def: { priority: 3, attack_interval_min: 1, attack_interval_max: 3, attack_radius: 15 },
      p: 3,
      needs: { "minecraft:shooter": { def: "minecraft:snowball" } }
    },
    {
      id: "avoid",
      en: "Avoid players",
      es: "Huir de los jugadores",
      key: "minecraft:behavior.avoid_mob_type",
      def: { priority: 4, entity_types: [{ filters: { test: "is_family", subject: "other", value: "player" }, max_dist: 8, walk_speed_multiplier: 1, sprint_speed_multiplier: 1.3 }] },
      p: 4
    },
    { id: "tempt", en: "Follow tempting item", es: "Seguir un objeto que lo tienta", key: "minecraft:behavior.tempt", def: { priority: 5, speed_multiplier: 1.1, items: ["minecraft:wheat"] }, p: 5 },
    { id: "hurt", en: "Retaliate when hurt", es: "Vengarse al ser da\xF1ado", key: "minecraft:behavior.hurt_by_target", def: { priority: 1 }, p: 1 },
    {
      id: "target",
      en: "Hunt nearby players",
      es: "Cazar jugadores cercanos",
      key: "minecraft:behavior.nearest_attackable_target",
      def: { priority: 2, must_see: true, entity_types: [{ filters: { test: "is_family", subject: "other", value: "player" }, max_dist: 16 }] },
      p: 2
    },
    { id: "stroll", en: "Wander randomly", es: "Caminar al azar", key: "minecraft:behavior.random_stroll", def: { priority: 6, speed_multiplier: 1 }, p: 6 },
    { id: "look", en: "Look at players", es: "Mirar a los jugadores", key: "minecraft:behavior.look_at_player", def: { priority: 7, look_distance: 6, probability: 0.02 }, p: 7 },
    { id: "around", en: "Look around", es: "Mirar alrededor", key: "minecraft:behavior.random_look_around", def: { priority: 9 }, p: 9 }
  ];
  const STATS = [
    { id: "health", en: "Health", es: "Vida", comp: "minecraft:health", min: 1, max: 1024, step: 1, def: 20, get: (c) => c.value, set: (v) => ({ value: v, max: v }) },
    { id: "speed", en: "Movement speed", es: "Velocidad de movimiento", comp: "minecraft:movement", min: 0, max: 2, step: 0.01, def: 0.25, get: (c) => c.value, set: (v) => ({ value: v }) },
    { id: "damage", en: "Attack damage", es: "Da\xF1o de ataque", comp: "minecraft:attack", min: 0, max: 200, step: 1, def: 3, get: (c) => c.damage, set: (v) => ({ damage: v }) },
    { id: "follow", en: "Follow range", es: "Rango de seguimiento", comp: "minecraft:follow_range", min: 1, max: 128, step: 1, def: 16, get: (c) => c.value, set: (v) => ({ value: v, max: Math.max(v, 16) }) },
    { id: "kb", en: "Knockback resistance", es: "Resistencia al empuje", comp: "minecraft:knockback_resistance", min: 0, max: 1, step: 0.05, def: 0, get: (c) => c.value, set: (v) => ({ value: v }) },
    { id: "scale", en: "Size scale", es: "Escala de tama\xF1o", comp: "minecraft:scale", min: 0.25, max: 8, step: 0.05, def: 1, get: (c) => c.value, set: (v) => ({ value: v }) },
    { id: "fall", en: "Fall damage multiplier", es: "Multiplicador de da\xF1o por ca\xEDda", comp: "minecraft:fall_damage", min: 0, max: 10, step: 0.1, def: 1, get: (c) => c.value, set: (v) => ({ value: v }) }
  ];
  const PRESETS = [
    { id: "tank", en: "Tank", es: "Tanque", v: { health: 80, speed: 0.2, damage: 6, kb: 0.8 } },
    { id: "glass", en: "Glass cannon", es: "Ca\xF1\xF3n de cristal", v: { health: 8, speed: 0.3, damage: 14, kb: 0 } },
    { id: "speed", en: "Speedster", es: "Velocista", v: { health: 14, speed: 0.45, damage: 4, kb: 0 } },
    { id: "boss", en: "Mini boss", es: "Mini jefe", v: { health: 200, speed: 0.28, damage: 12, kb: 1, scale: 1.8 } },
    { id: "tiny", en: "Tiny", es: "Diminuto", v: { health: 6, speed: 0.3, damage: 1, scale: 0.5 } }
  ];
  const TOGGLES = [
    { id: "fire", en: "Immune to fire", es: "Inmune al fuego", key: "minecraft:fire_immune", val: () => true },
    { id: "nameable", en: "Can be renamed with a name tag", es: "Se puede renombrar con una etiqueta", key: "minecraft:nameable", val: () => ({ allow_name_tag_renaming: true }) },
    { id: "leash", en: "Can be leashed", es: "Se puede atar con una rienda", key: "minecraft:leashable", val: () => ({ soft_distance: 4, hard_distance: 6, max_distance: 10 }) },
    { id: "persist", en: "Never despawns", es: "Nunca desaparece", key: "minecraft:persistent", val: () => ({}) },
    { id: "water", en: "Breathes underwater", es: "Respira bajo el agua", key: "minecraft:breathable", val: () => ({ total_supply: 15, suffocate_time: 0, breathes_air: true, breathes_water: true }) },
    { id: "push", en: "Can be pushed", es: "Se puede empujar", key: "minecraft:pushable", val: () => ({ is_pushable: true, is_pushable_by_piston: true }) }
  ];
  const BIOME_TAGS = ["plains", "forest", "taiga", "desert", "savanna", "jungle", "swamp", "mountain", "ocean", "river", "beach", "mesa", "extreme_hills", "cold", "frozen", "mushroom_island", "nether", "the_end", "overworld", "monster", "animal"];
  const POP = ["animal", "monster", "water_animal", "ambient", "underground_water_animal"];
  const SPAWN_BLOCKS = ["minecraft:grass_block", "minecraft:dirt", "minecraft:stone", "minecraft:sand", "minecraft:snow", "minecraft:netherrack", "minecraft:end_stone", "minecraft:water"];
  return { CATS, MOBS, BY_ID, mobInfo, titleOf, GOALS, STATS, PRESETS, TOGGLES, BIOME_TAGS, POP, SPAWN_BLOCKS };
});
