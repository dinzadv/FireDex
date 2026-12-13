window.FD_TOOLBOX_META = {
  textures: {
    banner: "img/toolbox/textures.svg",
    es: {
      name: "Texturas",
      sum: "Editor pixel-art para texturas de bloques de Minecraft.",
      what: ["Edita texturas vanilla del repositorio oficial de Mojang o pinta una nueva desde cero.", "Paleta de Minecraft, rotar 90\xB0, vista en mosaico 3\xD73 y herramientas de pixel-art.", "Guarda la textura en tu resource pack y la registra en terrain_texture.json."],
      steps: ["Pulsa Abrir y elige \xABVanilla blocks\xBB (o crea una textura nueva).", "Pinta con la paleta; usa la vista en mosaico para comprobar que repite bien.", "Pulsa \xABGuardar en el proyecto\xBB, elige la carpeta del resource pack y el nombre.", "Si quieres usarla en un bloque propio, deja marcado \xABRegistrar tambi\xE9n en terrain_texture.json\xBB."],
      tips: ["Las texturas vanilla se descargan al abrirlas: necesitas conexi\xF3n la primera vez.", "Las im\xE1genes pueden medir hasta 512 px."]
    },
    en: {
      name: "Textures",
      sum: "Pixel-art editor for Minecraft block textures.",
      what: ["Edit vanilla textures from Mojang's official repository or paint a new one from scratch.", "Minecraft palette, rotate 90\xB0, 3\xD73 tiled preview and pixel-art tools.", "Saves the texture into your resource pack and registers it in terrain_texture.json."],
      steps: ["Press Open and pick \u201CVanilla blocks\u201D (or create a new texture).", "Paint with the palette; use the tiled preview to check it repeats well.", "Press \u201CSave to project\u201D, choose the resource pack folder and a name.", "To use it on your own block, keep \u201CAlso register in terrain_texture.json\u201D checked."],
      tips: ["Vanilla textures are downloaded when opened, so you need a connection the first time.", "Images can be up to 512 px."]
    }
  },
  blocks: {
    banner: "img/toolbox/blocks.svg",
    es: {
      name: "Bloques personalizados",
      sum: "Crea bloques con texturas, luz, dureza y m\xE1s; agrega todos los archivos al addon.",
      what: ["Define identificador, nombre visible y pesta\xF1a del inventario creativo.", "Texturas iguales en todas las caras o distintas arriba, abajo y lados (propias o vanilla).", "Luz emitida, atenuaci\xF3n, tiempo de destrucci\xF3n, resistencia a explosiones, fricci\xF3n y tabla de bot\xEDn.", "Vista previa 3D que puedes girar antes de crear."],
      steps: ["Pulsa Abrir y escribe el identificador (namespace:nombre, en min\xFAsculas).", "Elige la textura de las caras y ajusta propiedades como luz o dureza.", "Selecciona las carpetas del behavior pack y del resource pack.", "Pulsa \xABCrear bloque\xBB: se generan el JSON del bloque, la textura y sus registros.", "Activa ambos packs en el mundo; el bloque aparece en el inventario creativo."],
      tips: ["Si un archivo ya existente tiene JSON inv\xE1lido, la herramienta avisa y no lo pisa.", "Usa \xABCrear otro\xBB para encadenar varios bloques."]
    },
    en: {
      name: "Custom blocks",
      sum: "Create blocks with textures, light, hardness and more; adds every file to your addon.",
      what: ["Set the identifier, display name and creative inventory tab.", "Same texture on all faces or different top, bottom and sides (your own or vanilla).", "Light emission, light dampening, destroy time, explosion resistance, friction and loot table.", "A 3D preview you can rotate before creating."],
      steps: ["Press Open and type the identifier (namespace:name, lowercase).", "Pick the face textures and tune properties such as light or hardness.", "Select the behavior pack and resource pack folders.", "Press \u201CCreate block\u201D: the block JSON, texture and registrations are generated.", "Activate both packs in the world; the block shows up in the creative inventory."],
      tips: ["If an existing file has invalid JSON the tool warns you instead of overwriting it.", "Use \u201CCreate another\u201D to chain several blocks."]
    }
  },
  hud: {
    banner: "img/toolbox/hud.svg",
    es: {
      name: "Dise\xF1ador de HUD / UI",
      sum: "Dise\xF1a HUD sobre una pantalla simulada de Minecraft y exporta JSON UI.",
      what: ["Escenario con preajustes (escritorio, tablet, tel\xE9fono) y escala de GUI.", "Elementos de imagen, texto y panel con capas, opacidad, animaci\xF3n por fotogramas y alineaci\xF3n a la cuadr\xEDcula.", "Genera los archivos del resource pack y puede fusionar los cambios en ui/hud_screen.json."],
      steps: ["Pulsa Abrir y elige el preajuste de pantalla.", "A\xF1ade im\xE1genes, texto o paneles y col\xF3calos en el escenario; ord\xE9nalos en Capas.", "Ajusta nombre del control, textura, opacidad y visibilidad en el panel de propiedades.", "Elige la carpeta del resource pack y pulsa \xABGenerar archivos\xBB.", "Sigue las instrucciones finales para mostrar el HUD en el juego."],
      tips: ["Arriba de la lista de capas = dibujado delante.", "Algunas funciones est\xE1n marcadas como \xABno verificadas\xBB en las notas finales."]
    },
    en: {
      name: "HUD / UI Designer",
      sum: "Design HUD overlays on a simulated Minecraft screen and export JSON UI.",
      what: ["Stage with presets (desktop, tablet, phone) and GUI scale.", "Image, text and panel elements with layers, opacity, frame animation and snap to grid.", "Generates the resource pack files and can merge into ui/hud_screen.json."],
      steps: ["Press Open and choose the screen preset.", "Add images, text or panels and place them on the stage; order them in Layers.", "Tune control name, texture, opacity and visibility in the properties panel.", "Choose the resource pack folder and press \u201CGenerate files\u201D.", "Follow the final instructions to show the HUD in game."],
      tips: ["Top of the layer list = drawn in front.", "Some features are flagged \u201Cunverified\u201D in the closing notes."]
    }
  },
  mobs: {
    banner: "img/toolbox/mobs.svg",
    es: {
      name: "Mob Studio",
      sum: "Edita cualquier mob de Minecraft o crea uno nuevo: modelo 3D, textura, comportamiento, bot\xEDn y aparici\xF3n.",
      what: ["Parte de un mob vanilla o de uno vac\xEDo.", "Modelo 3D y textura editables.", "Comportamiento, bot\xEDn y reglas de aparici\xF3n listos para exportar al addon."],
      steps: ["Pulsa Abrir: se abre Mob Studio a pantalla completa.", "Elige el mob base o crea uno nuevo y ponle identificador.", "Edita modelo, textura, comportamiento, bot\xEDn y aparici\xF3n en sus pesta\xF1as.", "Exporta al proyecto; el estudio vuelve al editor con los archivos a\xF1adidos."],
      tips: ["Tu proyecto se guarda antes de abrir el estudio.", "Para ver las texturas vanilla necesitas conexi\xF3n la primera vez."]
    },
    en: {
      name: "Mob Studio",
      sum: "Edit any Minecraft mob or create new ones: 3D model, texture, behavior, loot and spawning.",
      what: ["Start from a vanilla mob or an empty one.", "Editable 3D model and texture.", "Behavior, loot and spawn rules ready to export into your addon."],
      steps: ["Press Open: Mob Studio opens full screen.", "Pick the base mob or create a new one and give it an identifier.", "Edit model, texture, behavior, loot and spawning in their tabs.", "Export to the project; the studio returns to the editor with the files added."],
      tips: ["Your project is saved before the studio opens.", "You need a connection the first time to see vanilla textures."]
    }
  },
  structures: {
    banner: "img/toolbox/structures.svg",
    es: {
      name: "Estructuras",
      sum: "Construye estructuras de cualquier tama\xF1o y agr\xE9galas al addon como .mcstructure.",
      what: ["Constructor por capas con todos los bloques de Minecraft y sus propiedades.", "Seleccionar, copiar, rellenar, rotar 90\xB0, espejar en X/Z, recortar y redimensionar.", "Cofres con bot\xEDn configurable. Las estructuras enormes se exportan en piezas autom\xE1ticamente."],
      steps: ["Pulsa Abrir y define el nombre y el tama\xF1o (1 a 256 por eje, seg\xFAn el l\xEDmite).", "Elige bloques en el buscador y col\xF3calos capa por capa.", "Usa selecci\xF3n, rellenar y rotar para acelerar; a\xF1ade cofres y su bot\xEDn si hace falta.", "Exporta: el archivo .mcstructure se guarda en tu behavior pack."],
      tips: ["Se guarda un borrador autom\xE1ticamente y se restaura al volver.", "Mira la estimaci\xF3n de memoria antes de crear estructuras colosales."]
    },
    en: {
      name: "Structures",
      sum: "Build structures of any size and add them to your addon as .mcstructure files.",
      what: ["Layer-by-layer builder with every Minecraft block and its properties.", "Select, copy, fill, rotate 90\xB0, mirror X/Z, trim and resize.", "Chests with configurable loot. Huge structures are exported in pieces automatically."],
      steps: ["Press Open and set the name and size (1 to 256 per axis, within the limit).", "Pick blocks from the search and place them layer by layer.", "Use select, fill and rotate to speed up; add chests and loot if needed.", "Export: the .mcstructure file is saved in your behavior pack."],
      tips: ["A draft is saved automatically and restored when you return.", "Check the memory estimate before making colossal structures."]
    }
  },
  models: {
    banner: "img/toolbox/models.svg",
    es: {
      name: "Modelos",
      sum: "Inspecciona los archivos de geometr\xEDa Bedrock (.geo.json) del proyecto.",
      beta: true,
      what: ["Lista todos los .geo.json del proyecto.", "Muestra por modelo: identificador, tama\xF1o de textura, n\xFAmero de huesos y de cubos."],
      steps: ["Pulsa Abrir.", "Elige un archivo de la lista.", "Revisa el resumen. Si el archivo no se puede interpretar se muestra su contenido en bruto."],
      tips: ["Para ver el modelo en 3D abre el archivo en el editor y usa \u22EE \u2192 \xABAbrir en visor 3D\xBB."]
    },
    en: {
      name: "Models",
      sum: "Inspect the Bedrock geometry files (.geo.json) in your project.",
      beta: true,
      what: ["Lists every .geo.json in the project.", "Shows per model: identifier, texture size, bone count and cube count."],
      steps: ["Press Open.", "Pick a file from the list.", "Read the summary. If the file can't be parsed its raw content is shown."],
      tips: ["To see the model in 3D open the file in the editor and use \u22EE \u2192 \u201COpen in 3D viewer\u201D."]
    }
  },
  uuid: {
    banner: "img/toolbox/uuid.svg",
    es: {
      name: "Generador de UUID",
      sum: "Crea identificadores \xFAnicos para el header y los m\xF3dulos del manifest.json.",
      what: ["Genera UUID v4 v\xE1lidos.", "Copiar al portapapeles o insertar directamente en el archivo abierto."],
      steps: ["Abre un manifest.json en el editor y coloca el cursor donde va el UUID.", "Pulsa Abrir y, si quieres otro, el bot\xF3n de regenerar.", "Pulsa \xABInsertar en el archivo\xBB o \xABCopiar\xBB."],
      tips: ["El header y cada m\xF3dulo necesitan UUID distintos."]
    },
    en: {
      name: "UUID generator",
      sum: "Create unique identifiers for the header and modules of your manifest.json.",
      what: ["Generates valid v4 UUIDs.", "Copy to the clipboard or insert straight into the open file."],
      steps: ["Open a manifest.json in the editor and place the cursor where the UUID goes.", "Press Open and, if you want another one, the regenerate button.", "Press \u201CInsert into file\u201D or \u201CCopy\u201D."],
      tips: ["The header and every module need different UUIDs."]
    }
  },
  jsonfmt: {
    banner: "img/toolbox/jsonfmt.svg",
    es: {
      name: "Formato JSON",
      sum: "Formatea o minifica el archivo JSON activo.",
      what: ["Embellece con 2 espacios.", "Minifica para reducir el tama\xF1o.", "Avisa si el JSON no es v\xE1lido."],
      steps: ["Abre un archivo .json en el editor.", "Pulsa Abrir en esta herramienta.", "Elige \xABFormatear\xBB o \xABMinificar\xBB."],
      tips: ["Tambi\xE9n puedes usar \u22EE \u2192 \xABFormatear documento\xBB dentro del editor."]
    },
    en: {
      name: "JSON format",
      sum: "Format or minify the active JSON file.",
      what: ["Beautify with 2 spaces.", "Minify to reduce size.", "Warns you if the JSON is invalid."],
      steps: ["Open a .json file in the editor.", "Press Open in this tool.", "Choose \u201CFormat\u201D or \u201CMinify\u201D."],
      tips: ["You can also use \u22EE \u2192 \u201CFormat document\u201D inside the editor."]
    }
  },
  colors: {
    banner: "img/toolbox/colors.svg",
    es: {
      name: "Colores de Minecraft",
      sum: "Paleta de c\xF3digos de color y formato (\xA7) con copia r\xE1pida.",
      what: ["Todos los c\xF3digos de color y de formato (negrita, cursiva\u2026).", "Un toque inserta el c\xF3digo en el archivo abierto o lo copia si no hay ninguno."],
      steps: ["Abre el archivo donde quieres el texto (opcional).", "Pulsa Abrir y toca un color o formato.", "Se inserta en el cursor o se copia al portapapeles."],
      tips: ["En .lang y en JSON de Bedrock el s\xEDmbolo es \xA7."]
    },
    en: {
      name: "Minecraft colors",
      sum: "Palette of color and formatting codes (\xA7) with quick copy.",
      what: ["Every color and formatting code (bold, italic\u2026).", "One tap inserts the code into the open file or copies it if none is open."],
      steps: ["Open the file where you want the text (optional).", "Press Open and tap a color or format.", "It is inserted at the cursor or copied to the clipboard."],
      tips: ["In .lang and Bedrock JSON the symbol is \xA7."]
    }
  },
  snippets: {
    banner: "img/toolbox/snippets.svg",
    es: {
      name: "Fragmentos Bedrock",
      sum: "Inserta fragmentos comunes de la Script API en el archivo activo.",
      what: ["Lista de fragmentos listos de la Script API de Bedrock.", "Cada uno se puede copiar o insertar en el cursor."],
      steps: ["Abre un archivo .js o .ts.", "Pulsa Abrir y elige un fragmento.", "Pulsa \xABInsertar\xBB (o \xABCopiar\xBB para pegarlo donde quieras)."],
      tips: ["Si no hay archivo abierto, el fragmento se copia al portapapeles."]
    },
    en: {
      name: "Bedrock snippets",
      sum: "Insert common Script API snippets into the active file.",
      what: ["A list of ready-made Bedrock Script API snippets.", "Each can be copied or inserted at the cursor."],
      steps: ["Open a .js or .ts file.", "Press Open and pick a snippet.", "Press \u201CInsert\u201D (or \u201CCopy\u201D to paste it elsewhere)."],
      tips: ["If no file is open the snippet is copied to the clipboard."]
    }
  },
  manifest: {
    banner: "img/toolbox/manifest.svg",
    es: {
      name: "Validador de manifest",
      sum: "Comprueba que tu manifest.json cumple la estructura que espera Bedrock.",
      what: ["Encuentra todos los manifest.json del proyecto.", "Lista cada comprobaci\xF3n como correcta (\u2713) o con error (\u2717)."],
      steps: ["Pulsa Abrir.", "Elige el manifest.json en el selector.", "Pulsa Validar y corrige lo marcado con \u2717."],
      tips: ["La consola tambi\xE9n avisa de manifests incompletos mientras escribes."]
    },
    en: {
      name: "Manifest validator",
      sum: "Check that your manifest.json matches the structure Bedrock expects.",
      what: ["Finds every manifest.json in the project.", "Lists each check as passed (\u2713) or failed (\u2717)."],
      steps: ["Press Open.", "Pick the manifest.json in the selector.", "Press Validate and fix what is marked \u2717."],
      tips: ["The console also warns about incomplete manifests while you type."]
    }
  },
  imgjson: {
    banner: "img/toolbox/imgjson.svg",
    es: {
      name: "Animator (Img.Json)",
      sum: "Convierte spritesheets, GIF e im\xE1genes en animaciones con JSON + JS listos para usar.",
      what: ["Divide un spritesheet en fotogramas y define su velocidad.", "Genera el JSON y el script para reproducirlo en pantalla completa en el juego."],
      steps: ["Pulsa Abrir y sube la imagen o el spritesheet.", "Ajusta los fotogramas y los FPS; revisa la vista previa.", "Pulsa \xABGenerar archivos en el proyecto\xBB.", "Se a\xF1aden al proyecto listos para usar."],
      tips: ["Mant\xE9n los fotogramas del mismo tama\xF1o para evitar saltos."]
    },
    en: {
      name: "Animator (Img.Json)",
      sum: "Turn spritesheets, GIFs and images into animations with ready-to-use JSON + JS.",
      what: ["Splits a spritesheet into frames and sets their speed.", "Generates the JSON and the script to play it full screen in game."],
      steps: ["Press Open and upload the image or spritesheet.", "Adjust the frames and FPS; check the preview.", "Press \u201CGenerate files in the project\u201D.", "They are added to the project, ready to use."],
      tips: ["Keep frames the same size to avoid jumps."]
    }
  }
};
