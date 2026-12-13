(function() {
  var ROOT = (function() {
    try {
      return new URL("../", document.currentScript.src).href;
    } catch (e) {
      return "";
    }
  })();
  var DIR = ROOT + "img/file-icons/";
  var EXT = {
    js: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    jsx: "react",
    ts: "typescript",
    mts: "typescript",
    cts: "typescript",
    tsx: "react_ts",
    json: "json",
    jsonc: "json",
    mcmeta: "json",
    html: "html",
    htm: "html",
    xml: "xml",
    css: "css",
    scss: "sass",
    sass: "sass",
    md: "markdown",
    py: "python",
    yml: "yaml",
    yaml: "yaml",
    sh: "console",
    bat: "console",
    txt: "document",
    log: "document",
    mcfunction: "mcfunction",
    lang: "lang",
    material: "material",
    mcworld: "mcworld",
    mcpack: "mcpack",
    mcaddon: "mcaddon",
    mctemplate: "mctemplate",
    mcstructure: "mcstructure",
    nbt: "nbt",
    dat: "database",
    ldb: "database",
    db: "database",
    fsb: "audio",
    bbmodel: "3d",
    obj: "3d",
    fbx: "3d",
    glb: "3d",
    gltf: "3d",
    png: "image",
    jpg: "image",
    jpeg: "image",
    gif: "image",
    webp: "image",
    bmp: "image",
    ico: "image",
    svg: "svg",
    tga: "texture",
    ogg: "audio",
    wav: "audio",
    mp3: "audio",
    mp4: "video",
    webm: "video",
    mov: "video",
    zip: "zip",
    rar: "zip",
    "7z": "zip",
    ttf: "font",
    otf: "font",
    woff: "font",
    woff2: "font",
    pdf: "pdf",
    bin: "file"
  };
  var FOLDER = {
    scripts: "scripts",
    script: "scripts",
    src: "scripts",
    js: "js",
    javascript: "js",
    ts: "ts",
    typescript: "ts",
    json: "json",
    models: "models",
    model: "models",
    geometry: "models",
    textures: "textures",
    texture: "textures",
    sounds: "sounds",
    sound: "sounds",
    audio: "sounds",
    music: "sounds",
    animations: "animations",
    animation: "animations",
    animation_controllers: "controllers",
    controllers: "controllers",
    render_controllers: "render",
    entities: "entities",
    entity: "entities",
    mobs: "entities",
    items: "items",
    item: "items",
    blocks: "blocks",
    block: "blocks",
    recipes: "recipes",
    loot_tables: "loot",
    loot: "loot",
    particles: "particles",
    texts: "texts",
    lang: "texts",
    functions: "functions",
    ui: "ui",
    hud: "ui",
    attachables: "attachables",
    spawn_rules: "spawn",
    biomes: "biomes",
    features: "features",
    feature_rules: "features",
    materials: "materials",
    behavior_packs: "bp",
    bp: "bp",
    behavior_pack: "bp",
    resource_packs: "rp",
    rp: "rp",
    resource_pack: "rp",
    components: "components",
    docs: "docs",
    doc: "docs",
    structures: "structures",
    worlds: "world",
    world: "world",
    db: "world",
    config: "config",
    settings: "config",
    css: "css",
    styles: "css",
    html: "html",
    public: "html",
    assets: "assets",
    img: "assets",
    images: "assets",
    icons: "assets",
    fonts: "fonts",
    font: "fonts",
    utils: "utils",
    util: "utils",
    tools: "utils",
    helpers: "utils",
    data: "data",
    tests: "tests",
    test: "tests",
    __tests__: "tests",
    ".git": "git",
    ".github": "git",
    node_modules: "modules",
    vendor: "modules",
    lib: "lib",
    libs: "lib",
    ".vscode": "vscode",
    mc: "mc",
    minecraft: "mc"
  };
  var BY_CONTENT = {
    javascript: "js",
    typescript: "ts",
    react: "js",
    react_ts: "ts",
    json: "json",
    image: "textures",
    texture: "textures",
    audio: "sounds",
    "3d": "models",
    mcfunction: "functions",
    lang: "texts",
    css: "css",
    html: "html",
    sass: "css",
    font: "fonts",
    database: "data"
  };
  function extOf(n) {
    var i = n.lastIndexOf(".");
    return i > 0 || i === 0 && n.length > 1 ? n.slice(i + 1).toLowerCase() : "";
  }
  function detect(content) {
    if (typeof content !== "string" || content.length < 8 || content.charAt(0) === "d" && content.indexOf("data:") === 0) return null;
    var h = content.slice(0, 6e3);
    if (/"minecraft:(client_)?entity"/.test(h)) return "entity";
    if (/"minecraft:block"/.test(h)) return "block";
    if (/"minecraft:item"/.test(h)) return "item";
    if (/"minecraft:recipe_/.test(h)) return "recipe";
    if (/"minecraft:geometry"/.test(h)) return "3d";
    if (/"animation_controllers"/.test(h)) return "animation";
    if (/"animations"\s*:/.test(h) && /"format_version"/.test(h)) return "animation";
    if (/"pools"\s*:/.test(h)) return "loot";
    if (/"minecraft:spawn_rules"/.test(h)) return "spawn";
    if (/"minecraft:feature|"minecraft:[a-z_]+_feature"/.test(h)) return "feature";
    return null;
  }
  var KIND_ICON = { entity: "entity", block: "minecraft", item: "minecraft", recipe: "minecraft", "3d": "3d", animation: "animation", loot: "loot", spawn: "entity", feature: "json" };
  var KIND_FOLDER = { entity: "entities", block: "blocks", item: "items", recipe: "recipes", "3d": "models", animation: "animations", loot: "loot", spawn: "spawn", feature: "features" };
  function fileName(name, path, isModel, content) {
    var l = String(name || "").toLowerCase(), p = String(path || name || "").toLowerCase();
    if (l !== "manifest.json" && /\.json$/.test(l) && content) {
      var dk = detect(content);
      if (dk) return KIND_ICON[dk];
    }
    if (l === "manifest.json") return "manifest";
    if (l === "level.dat" || l === "level.dat_old" || l === "levelname.txt") return "level";
    if (isModel || /\.(geo|model)\.json$/.test(l)) return "3d";
    if (/\.(animation|anim)\.json$/.test(l) || /\.animation_controllers?\.json$/.test(l)) return "animation";
    if (/\.(entity|e|ac)\.json$/.test(l) || /(^|\/)entities\/[^/]+\.json$/.test(p)) return "entity";
    if (/\.(block|item|recipe)\.json$/.test(l)) return "minecraft";
    if (l === "package.json" || l === "tsconfig.json" || l === ".env" || l === ".gitignore") return "settings";
    var e = extOf(l);
    if ((e === "png" || e === "jpg" || e === "jpeg") && /(^|\/)textures\//.test(p)) return "texture";
    return EXT[e] || "file";
  }
  function folderVariant(node) {
    var l = String(node && node.name || "").toLowerCase();
    var kids = node && node.children || [];
    if (FOLDER[l]) {
      var v = FOLDER[l];
      if (v === "scripts" && kids.length) {
        var c = fromContent(kids);
        if (c === "ts" || c === "js") return c;
      }
      return v;
    }
    return fromContent(kids) || "base";
  }
  function fromContent(kids) {
    var cnt = {}, best = null, n = 0;
    kids.forEach(function(k) {
      if (k.type === "folder") return;
      var dk = /\.json$/.test(String(k.name).toLowerCase()) && k.content ? detect(k.content) : null;
      var t = dk ? KIND_FOLDER[dk] : BY_CONTENT[fileName(k.name, k.name, false)];
      if (!t) return;
      cnt[t] = (cnt[t] || 0) + 1;
      n++;
    });
    Object.keys(cnt).forEach(function(t) {
      if (!best || cnt[t] > cnt[best]) best = cnt[t] === void 0 ? best : t;
    });
    return best && cnt[best] >= Math.max(1, Math.ceil(n * 0.6)) ? best : null;
  }
  function folderName(node, open) {
    var v = folderVariant(node);
    return (v === "base" ? "folder" : "folder-" + v) + (open ? "-open" : "");
  }
  window.FD_FI = {
    ROOT,
    DIR,
    extOf,
    fileName,
    folderName,
    folderVariant,
    url: function(name) {
      return name === "minecraft" ? ROOT + "img/icons/ic1.jpg" : DIR + name + ".svg";
    },
    fileUrl: function(n, p, m) {
      return FD_FI.url(fileName(n, p, m));
    },
    folderUrl: function(node, open) {
      return DIR + folderName(node, open) + ".svg";
    },
    asset: function(rel) {
      return ROOT + String(rel).replace(/^\/+/, "");
    }
  };
})();
