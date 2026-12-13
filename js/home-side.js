(function() {
  "use strict";
  var $ = function(s, r) {
    return (r || document).querySelector(s);
  };
  var esc = function(s) {
    return String(s).replace(/[&<>"]/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var list = $("#sideList");
  if (!list) return;
  var mlist = $("#mList");
  if (window.FD_I18N && FD_I18N.add) FD_I18N.add([
    ["Explorer", "Explorador"],
    ["Actions", "Acciones"],
    ["Learn", "Aprender"],
    ["Search add-on\u2026", "Buscar add-on\u2026"],
    ["Create new project", "Crear nuevo proyecto"],
    ["Upload addon", "Subir addon"],
    ["FireDex guide", "Gu\xEDa de FireDex"],
    ["AI and policies", "IA y pol\xEDticas"],
    ["Open", "Abrir"],
    ["Rename", "Renombrar"],
    ["Download", "Descargar"],
    ["Delete", "Eliminar"],
    ["Code editor", "Editor de c\xF3digo"],
    ["Content checker", "Revisor de contenido"],
    ["Highlighting, Minecraft API autocomplete and project-wide search.", "Resaltado, autocompletado de la API de Minecraft y b\xFAsqueda en todo el proyecto."],
    ["Finds errors in manifests, entities, blocks and items.", "Detecta errores en manifests, entidades, bloques e \xEDtems."],
    ["Assistant that reads your project and suggests changes you approve.", "Asistente que lee tu proyecto y propone cambios que t\xFA apruebas."],
    ["No projects yet", "A\xFAn no tienes proyectos"],
    ["Create your first add-on", "Crea tu primer add-on"]
  ]);
  var menu = null;
  function closeMenu() {
    if (menu) {
      menu.remove();
      menu = null;
    }
  }
  var cache = [];
  function rowsHtml(items) {
    return items.map(function(p) {
      return '<div class="h2-pr" data-id="' + esc(p.id) + '" tabindex="0"><img src="' + esc(p.cover || "img/logo.png") + '" alt=""><span class="n" title="' + esc(p.name) + '">' + esc(p.name) + "</span><small>" + esc(typeof fdAgo === "function" ? fdAgo(p.updatedAt).replace("hace ", "") : "") + '</small><button type="button" class="h2-pm" aria-label="Opciones" title="Opciones"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg></button></div>';
    }).join("");
  }
  function fill(box, q, input) {
    var items = cache.filter(function(p) {
      return !q || p.name.toLowerCase().indexOf(q) >= 0;
    });
    input.hidden = cache.length < 5;
    if (!cache.length) {
      box.innerHTML = '<button type="button" class="h2-empty-b">Crea tu primer add-on</button>';
      box.firstChild.onclick = function() {
        $("#createBtn").click();
      };
      return;
    }
    box.innerHTML = rowsHtml(items);
  }
  function render() {
    $("#sideCount").textContent = cache.length ? String(cache.length) : "";
    $("#mCount").textContent = cache.length ? "(" + cache.length + ")" : "";
    fill(list, ($("#sideQ").value || "").trim().toLowerCase(), $("#sideQ"));
    if (mlist) fill(mlist, ($("#mQ").value || "").trim().toLowerCase(), $("#mQ"));
  }
  async function load() {
    try {
      cache = (await getProjectsIndex()).sort(function(a, b) {
        return b.updatedAt - a.updatedAt;
      });
    } catch (e) {
      cache = [];
    }
    render();
  }
  async function open(p) {
    var d = null;
    try {
      d = await getProjectData(p.id);
    } catch (e) {
    }
    location.href = openTargetFor(p.id, d);
  }
  function showMenu(btn, p) {
    closeMenu();
    menu = document.createElement("div");
    menu.className = "h2-ctx";
    var it = [["open", "Abrir", "folderOpen"], ["ren", "Renombrar", "edit"], ["dl", "Descargar", "download"], ["del", "Eliminar", "trash"]];
    menu.innerHTML = it.map(function(x) {
      return '<button type="button" data-a="' + x[0] + '"' + (x[0] === "del" ? ' class="d"' : "") + ">" + ICONS[x[2]] + "<span>" + x[1] + "</span></button>";
    }).join("");
    document.body.appendChild(menu);
    var r = btn.getBoundingClientRect();
    menu.style.top = Math.min(r.bottom + 4, innerHeight - menu.offsetHeight - 8) + "px";
    menu.style.left = Math.min(r.left, innerWidth - menu.offsetWidth - 8) + "px";
    menu.addEventListener("click", function(e) {
      var b = e.target.closest("[data-a]");
      if (!b) return;
      var a = b.dataset.a;
      closeMenu();
      if (a === "open") open(p);
      else if (a === "ren") showRenameModal(p);
      else if (a === "dl") showDownloadModal(p);
      else if (a === "del") showDeleteModal(p);
    });
    if (window.FD_I18N && FD_I18N.apply) FD_I18N.apply(menu);
  }
  function bind(box) {
    if (!box) return;
    box.addEventListener("click", function(e) {
      var row = e.target.closest(".h2-pr");
      if (!row) return;
      var p = cache.filter(function(x) {
        return x.id === row.dataset.id;
      })[0];
      if (!p) return;
      e.stopPropagation();
      if (e.target.closest(".h2-pm")) {
        showMenu(e.target.closest(".h2-pm"), p);
        return;
      }
      open(p);
    });
    box.addEventListener("keydown", function(e) {
      if (e.key === "Enter" && e.target.classList.contains("h2-pr")) e.target.click();
    });
    box.addEventListener("contextmenu", function(e) {
      var row = e.target.closest(".h2-pr");
      if (!row) return;
      e.preventDefault();
      var p = cache.filter(function(x) {
        return x.id === row.dataset.id;
      })[0];
      if (p) showMenu(row.querySelector(".h2-pm"), p);
    });
  }
  bind(list);
  bind(mlist);
  document.addEventListener("pointerdown", function(e) {
    if (menu && !menu.contains(e.target)) closeMenu();
  });
  document.addEventListener("keydown", function(e) {
    if (e.key === "Escape") closeMenu();
  });
  window.addEventListener("resize", closeMenu);
  window.addEventListener("blur", closeMenu);
  $("#sideQ").addEventListener("input", render);
  $("#mQ").addEventListener("input", render);
  $("#sideNew").onclick = $("#sideNew2").onclick = function() {
    $("#createBtn").click();
  };
  $("#sideUp").onclick = $("#sideUp2").onclick = function() {
    $("#uploadCard").click();
  };
  Array.prototype.forEach.call(document.querySelectorAll(".h2-sec-t"), function(b) {
    b.addEventListener("click", function() {
      b.closest(".h2-sec").classList.toggle("shut");
    });
  });
  document.addEventListener("fd:projects", load);
  load();
})();
