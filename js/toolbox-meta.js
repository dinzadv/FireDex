/* FireDex · ficha de cada herramienta del ToolBox (nombre, resumen, documentacion en ES/EN, banner) */
window.FD_TOOLBOX_META = {
  textures: {
    banner: "img/toolbox/textures.svg",
    es: { name: "Texturas", sum: "Editor pixel-art para texturas de bloques de Minecraft.",
      what: ["Edita texturas vanilla del repositorio oficial de Mojang o pinta una nueva desde cero.", "Paleta de Minecraft, rotar 90°, vista en mosaico 3×3 y herramientas de pixel-art.", "Guarda la textura en tu resource pack y la registra en terrain_texture.json."],
      steps: ["Pulsa Abrir y elige «Vanilla blocks» (o crea una textura nueva).", "Pinta con la paleta; usa la vista en mosaico para comprobar que repite bien.", "Pulsa «Guardar en el proyecto», elige la carpeta del resource pack y el nombre.", "Si quieres usarla en un bloque propio, deja marcado «Registrar también en terrain_texture.json»."],
      tips: ["Las texturas vanilla se descargan al abrirlas: necesitas conexión la primera vez.", "Las imágenes pueden medir hasta 512 px."] },
    en: { name: "Textures", sum: "Pixel-art editor for Minecraft block textures.",
      what: ["Edit vanilla textures from Mojang's official repository or paint a new one from scratch.", "Minecraft palette, rotate 90°, 3×3 tiled preview and pixel-art tools.", "Saves the texture into your resource pack and registers it in terrain_texture.json."],
      steps: ["Press Open and pick “Vanilla blocks” (or create a new texture).", "Paint with the palette; use the tiled preview to check it repeats well.", "Press “Save to project”, choose the resource pack folder and a name.", "To use it on your own block, keep “Also register in terrain_texture.json” checked."],
      tips: ["Vanilla textures are downloaded when opened, so you need a connection the first time.", "Images can be up to 512 px."] }
  },
  blocks: {
    banner: "img/toolbox/blocks.svg",
    es: { name: "Bloques personalizados", sum: "Crea bloques con texturas, luz, dureza y más; agrega todos los archivos al addon.",
      what: ["Define identificador, nombre visible y pestaña del inventario creativo.", "Texturas iguales en todas las caras o distintas arriba, abajo y lados (propias o vanilla).", "Luz emitida, atenuación, tiempo de destrucción, resistencia a explosiones, fricción y tabla de botín.", "Vista previa 3D que puedes girar antes de crear."],
      steps: ["Pulsa Abrir y escribe el identificador (namespace:nombre, en minúsculas).", "Elige la textura de las caras y ajusta propiedades como luz o dureza.", "Selecciona las carpetas del behavior pack y del resource pack.", "Pulsa «Crear bloque»: se generan el JSON del bloque, la textura y sus registros.", "Activa ambos packs en el mundo; el bloque aparece en el inventario creativo."],
      tips: ["Si un archivo ya existente tiene JSON inválido, la herramienta avisa y no lo pisa.", "Usa «Crear otro» para encadenar varios bloques."] },
    en: { name: "Custom blocks", sum: "Create blocks with textures, light, hardness and more; adds every file to your addon.",
      what: ["Set the identifier, display name and creative inventory tab.", "Same texture on all faces or different top, bottom and sides (your own or vanilla).", "Light emission, light dampening, destroy time, explosion resistance, friction and loot table.", "A 3D preview you can rotate before creating."],
      steps: ["Press Open and type the identifier (namespace:name, lowercase).", "Pick the face textures and tune properties such as light or hardness.", "Select the behavior pack and resource pack folders.", "Press “Create block”: the block JSON, texture and registrations are generated.", "Activate both packs in the world; the block shows up in the creative inventory."],
      tips: ["If an existing file has invalid JSON the tool warns you instead of overwriting it.", "Use “Create another” to chain several blocks."] }
  },
  hud: {
    banner: "img/toolbox/hud.svg",
    es: { name: "Diseñador de HUD / UI", sum: "Diseña HUD sobre una pantalla simulada de Minecraft y exporta JSON UI.",
      what: ["Escenario con preajustes (escritorio, tablet, teléfono) y escala de GUI.", "Elementos de imagen, texto y panel con capas, opacidad, animación por fotogramas y alineación a la cuadrícula.", "Genera los archivos del resource pack y puede fusionar los cambios en ui/hud_screen.json."],
      steps: ["Pulsa Abrir y elige el preajuste de pantalla.", "Añade imágenes, texto o paneles y colócalos en el escenario; ordénalos en Capas.", "Ajusta nombre del control, textura, opacidad y visibilidad en el panel de propiedades.", "Elige la carpeta del resource pack y pulsa «Generar archivos».", "Sigue las instrucciones finales para mostrar el HUD en el juego."],
      tips: ["Arriba de la lista de capas = dibujado delante.", "Algunas funciones están marcadas como «no verificadas» en las notas finales."] },
    en: { name: "HUD / UI Designer", sum: "Design HUD overlays on a simulated Minecraft screen and export JSON UI.",
      what: ["Stage with presets (desktop, tablet, phone) and GUI scale.", "Image, text and panel elements with layers, opacity, frame animation and snap to grid.", "Generates the resource pack files and can merge into ui/hud_screen.json."],
      steps: ["Press Open and choose the screen preset.", "Add images, text or panels and place them on the stage; order them in Layers.", "Tune control name, texture, opacity and visibility in the properties panel.", "Choose the resource pack folder and press “Generate files”.", "Follow the final instructions to show the HUD in game."],
      tips: ["Top of the layer list = drawn in front.", "Some features are flagged “unverified” in the closing notes."] }
  },
  mobs: {
    banner: "img/toolbox/mobs.svg",
    es: { name: "Mob Studio", sum: "Edita cualquier mob de Minecraft o crea uno nuevo: modelo 3D, textura, comportamiento, botín y aparición.",
      what: ["Parte de un mob vanilla o de uno vacío.", "Modelo 3D y textura editables.", "Comportamiento, botín y reglas de aparición listos para exportar al addon."],
      steps: ["Pulsa Abrir: se abre Mob Studio a pantalla completa.", "Elige el mob base o crea uno nuevo y ponle identificador.", "Edita modelo, textura, comportamiento, botín y aparición en sus pestañas.", "Exporta al proyecto; el estudio vuelve al editor con los archivos añadidos."],
      tips: ["Tu proyecto se guarda antes de abrir el estudio.", "Para ver las texturas vanilla necesitas conexión la primera vez."] },
    en: { name: "Mob Studio", sum: "Edit any Minecraft mob or create new ones: 3D model, texture, behavior, loot and spawning.",
      what: ["Start from a vanilla mob or an empty one.", "Editable 3D model and texture.", "Behavior, loot and spawn rules ready to export into your addon."],
      steps: ["Press Open: Mob Studio opens full screen.", "Pick the base mob or create a new one and give it an identifier.", "Edit model, texture, behavior, loot and spawning in their tabs.", "Export to the project; the studio returns to the editor with the files added."],
      tips: ["Your project is saved before the studio opens.", "You need a connection the first time to see vanilla textures."] }
  },
  structures: {
    banner: "img/toolbox/structures.svg",
    es: { name: "Estructuras", sum: "Construye estructuras de cualquier tamaño y agrégalas al addon como .mcstructure.",
      what: ["Constructor por capas con todos los bloques de Minecraft y sus propiedades.", "Seleccionar, copiar, rellenar, rotar 90°, espejar en X/Z, recortar y redimensionar.", "Cofres con botín configurable. Las estructuras enormes se exportan en piezas automáticamente."],
      steps: ["Pulsa Abrir y define el nombre y el tamaño (1 a 256 por eje, según el límite).", "Elige bloques en el buscador y colócalos capa por capa.", "Usa selección, rellenar y rotar para acelerar; añade cofres y su botín si hace falta.", "Exporta: el archivo .mcstructure se guarda en tu behavior pack."],
      tips: ["Se guarda un borrador automáticamente y se restaura al volver.", "Mira la estimación de memoria antes de crear estructuras colosales."] },
    en: { name: "Structures", sum: "Build structures of any size and add them to your addon as .mcstructure files.",
      what: ["Layer-by-layer builder with every Minecraft block and its properties.", "Select, copy, fill, rotate 90°, mirror X/Z, trim and resize.", "Chests with configurable loot. Huge structures are exported in pieces automatically."],
      steps: ["Press Open and set the name and size (1 to 256 per axis, within the limit).", "Pick blocks from the search and place them layer by layer.", "Use select, fill and rotate to speed up; add chests and loot if needed.", "Export: the .mcstructure file is saved in your behavior pack."],
      tips: ["A draft is saved automatically and restored when you return.", "Check the memory estimate before making colossal structures."] }
  },
  models: {
    banner: "img/toolbox/models.svg",
    es: { name: "Modelos", sum: "Inspecciona los archivos de geometría Bedrock (.geo.json) del proyecto.", beta: true,
      what: ["Lista todos los .geo.json del proyecto.", "Muestra por modelo: identificador, tamaño de textura, número de huesos y de cubos."],
      steps: ["Pulsa Abrir.", "Elige un archivo de la lista.", "Revisa el resumen. Si el archivo no se puede interpretar se muestra su contenido en bruto."],
      tips: ["Para ver el modelo en 3D abre el archivo en el editor y usa ⋮ → «Abrir en visor 3D»."] },
    en: { name: "Models", sum: "Inspect the Bedrock geometry files (.geo.json) in your project.", beta: true,
      what: ["Lists every .geo.json in the project.", "Shows per model: identifier, texture size, bone count and cube count."],
      steps: ["Press Open.", "Pick a file from the list.", "Read the summary. If the file can't be parsed its raw content is shown."],
      tips: ["To see the model in 3D open the file in the editor and use ⋮ → “Open in 3D viewer”."] }
  },
  uuid: {
    banner: "img/toolbox/uuid.svg",
    es: { name: "Generador de UUID", sum: "Crea identificadores únicos para el header y los módulos del manifest.json.",
      what: ["Genera UUID v4 válidos.", "Copiar al portapapeles o insertar directamente en el archivo abierto."],
      steps: ["Abre un manifest.json en el editor y coloca el cursor donde va el UUID.", "Pulsa Abrir y, si quieres otro, el botón de regenerar.", "Pulsa «Insertar en el archivo» o «Copiar»."],
      tips: ["El header y cada módulo necesitan UUID distintos."] },
    en: { name: "UUID generator", sum: "Create unique identifiers for the header and modules of your manifest.json.",
      what: ["Generates valid v4 UUIDs.", "Copy to the clipboard or insert straight into the open file."],
      steps: ["Open a manifest.json in the editor and place the cursor where the UUID goes.", "Press Open and, if you want another one, the regenerate button.", "Press “Insert into file” or “Copy”."],
      tips: ["The header and every module need different UUIDs."] }
  },
  jsonfmt: {
    banner: "img/toolbox/jsonfmt.svg",
    es: { name: "Formato JSON", sum: "Formatea o minifica el archivo JSON activo.",
      what: ["Embellece con 2 espacios.", "Minifica para reducir el tamaño.", "Avisa si el JSON no es válido."],
      steps: ["Abre un archivo .json en el editor.", "Pulsa Abrir en esta herramienta.", "Elige «Formatear» o «Minificar»."],
      tips: ["También puedes usar ⋮ → «Formatear documento» dentro del editor."] },
    en: { name: "JSON format", sum: "Format or minify the active JSON file.",
      what: ["Beautify with 2 spaces.", "Minify to reduce size.", "Warns you if the JSON is invalid."],
      steps: ["Open a .json file in the editor.", "Press Open in this tool.", "Choose “Format” or “Minify”."],
      tips: ["You can also use ⋮ → “Format document” inside the editor."] }
  },
  colors: {
    banner: "img/toolbox/colors.svg",
    es: { name: "Colores de Minecraft", sum: "Paleta de códigos de color y formato (§) con copia rápida.",
      what: ["Todos los códigos de color y de formato (negrita, cursiva…).", "Un toque inserta el código en el archivo abierto o lo copia si no hay ninguno."],
      steps: ["Abre el archivo donde quieres el texto (opcional).", "Pulsa Abrir y toca un color o formato.", "Se inserta en el cursor o se copia al portapapeles."],
      tips: ["En .lang y en JSON de Bedrock el símbolo es §."] },
    en: { name: "Minecraft colors", sum: "Palette of color and formatting codes (§) with quick copy.",
      what: ["Every color and formatting code (bold, italic…).", "One tap inserts the code into the open file or copies it if none is open."],
      steps: ["Open the file where you want the text (optional).", "Press Open and tap a color or format.", "It is inserted at the cursor or copied to the clipboard."],
      tips: ["In .lang and Bedrock JSON the symbol is §."] }
  },
  snippets: {
    banner: "img/toolbox/snippets.svg",
    es: { name: "Fragmentos Bedrock", sum: "Inserta fragmentos comunes de la Script API en el archivo activo.",
      what: ["Lista de fragmentos listos de la Script API de Bedrock.", "Cada uno se puede copiar o insertar en el cursor."],
      steps: ["Abre un archivo .js o .ts.", "Pulsa Abrir y elige un fragmento.", "Pulsa «Insertar» (o «Copiar» para pegarlo donde quieras)."],
      tips: ["Si no hay archivo abierto, el fragmento se copia al portapapeles."] },
    en: { name: "Bedrock snippets", sum: "Insert common Script API snippets into the active file.",
      what: ["A list of ready-made Bedrock Script API snippets.", "Each can be copied or inserted at the cursor."],
      steps: ["Open a .js or .ts file.", "Press Open and pick a snippet.", "Press “Insert” (or “Copy” to paste it elsewhere)."],
      tips: ["If no file is open the snippet is copied to the clipboard."] }
  },
  manifest: {
    banner: "img/toolbox/manifest.svg",
    es: { name: "Validador de manifest", sum: "Comprueba que tu manifest.json cumple la estructura que espera Bedrock.",
      what: ["Encuentra todos los manifest.json del proyecto.", "Lista cada comprobación como correcta (✓) o con error (✗)."],
      steps: ["Pulsa Abrir.", "Elige el manifest.json en el selector.", "Pulsa Validar y corrige lo marcado con ✗."],
      tips: ["La consola también avisa de manifests incompletos mientras escribes."] },
    en: { name: "Manifest validator", sum: "Check that your manifest.json matches the structure Bedrock expects.",
      what: ["Finds every manifest.json in the project.", "Lists each check as passed (✓) or failed (✗)."],
      steps: ["Press Open.", "Pick the manifest.json in the selector.", "Press Validate and fix what is marked ✗."],
      tips: ["The console also warns about incomplete manifests while you type."] }
  },
  imgjson: {
    banner: "img/toolbox/imgjson.svg",
    es: { name: "Animator (Img.Json)", sum: "Convierte spritesheets, GIF e imágenes en animaciones con JSON + JS listos para usar.",
      what: ["Divide un spritesheet en fotogramas y define su velocidad.", "Genera el JSON y el script para reproducirlo en pantalla completa en el juego."],
      steps: ["Pulsa Abrir y sube la imagen o el spritesheet.", "Ajusta los fotogramas y los FPS; revisa la vista previa.", "Pulsa «Generar archivos en el proyecto».", "Se añaden al proyecto listos para usar."],
      tips: ["Mantén los fotogramas del mismo tamaño para evitar saltos."] },
    en: { name: "Animator (Img.Json)", sum: "Turn spritesheets, GIFs and images into animations with ready-to-use JSON + JS.",
      what: ["Splits a spritesheet into frames and sets their speed.", "Generates the JSON and the script to play it full screen in game."],
      steps: ["Press Open and upload the image or spritesheet.", "Adjust the frames and FPS; check the preview.", "Press “Generate files in the project”.", "They are added to the project, ready to use."],
      tips: ["Keep frames the same size to avoid jumps."] }
  }
};
