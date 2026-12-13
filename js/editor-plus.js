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
  if (window.FD_I18N && FD_I18N.add) FD_I18N.add([
    ["Pinned", "Fijados"],
    ["Pin to top", "Fijar arriba"],
    ["Unpin", "Quitar fijado"],
    ["Show only pinned", "Mostrar solo fijados"],
    ["Quick open (Ctrl+P)", "Abrir archivo r\xE1pido (Ctrl+P)"],
    ["Duplicate line (Ctrl+Shift+D)", "Duplicar l\xEDnea (Ctrl+Shift+D)"],
    ["Move line up (Alt+\u2191)", "Mover l\xEDnea arriba (Alt+\u2191)"],
    ["Move line down (Alt+\u2193)", "Mover l\xEDnea abajo (Alt+\u2193)"],
    ["Replace", "Reemplazar"],
    ["Keep both", "Conservar ambos"],
    ["Apply to all the following", "Aplicar a todos los siguientes"],
    ["Search files or type a name\u2026", "Buscar archivo por nombre\u2026"],
    ["No matches", "Sin coincidencias"],
    ["There is already a file with that name", "Ya existe un archivo con ese nombre"],
    ["There is already a folder with that name", "Ya existe un carpeta con ese nombre"],
    ["Whole word", "Palabra completa"],
    ["Match case", "Distinguir may\xFAsculas"],
    ["Regular expression", "Expresi\xF3n regular"],
    ["Search files\u2026", "Buscar archivos\u2026"]
  ]);
  function mountPinBtn() {
    var box = $(".ed-search");
    if (!box || $("#pinFilterBtn")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.id = "pinFilterBtn";
    b.className = "ed-pinbtn";
    b.title = "Mostrar solo fijados";
    b.setAttribute("aria-label", "Mostrar solo fijados");
    b.innerHTML = PIN_SVG;
    b.addEventListener("click", function() {
      pinOnly = !pinOnly;
      b.classList.toggle("on", pinOnly);
      renderTree();
    });
    box.appendChild(b);
  }
  var qo = null;
  function allNodes() {
    var out = [];
    (function walk(n, path) {
      (n.children || []).forEach(function(c) {
        var p = path ? path + "/" + c.name : c.name;
        out.push({ n: c, path: p, pin: isPinned(c.id) });
        if (c.type === "folder") walk(c, p);
      });
    })(state.root, "");
    return out;
  }
  function score(it, q) {
    if (!q) return it.pin ? 0 : 1;
    var nm = it.n.name.toLowerCase(), p = it.path.toLowerCase();
    var i = nm.indexOf(q);
    if (i === 0) return 0.1 + (it.pin ? -0.05 : 0);
    if (i > 0) return 0.3 + i / 100 + (it.pin ? -0.05 : 0);
    if (p.indexOf(q) >= 0) return 0.6;
    var k = 0;
    for (var j = 0; j < p.length && k < q.length; j++) if (p[j] === q[k]) k++;
    return k === q.length ? 0.9 : 9;
  }
  function openQuick() {
    if (!state || qo) return;
    var back = document.createElement("div");
    back.className = "qo-back";
    back.innerHTML = '<div class="qo" role="dialog" aria-label="Abrir archivo"><div class="qo-s"><input id="qoQ" type="search" placeholder="Buscar archivo por nombre\u2026" autocomplete="off" spellcheck="false" autocapitalize="off"></div><div class="qo-l" id="qoL"></div></div>';
    document.body.appendChild(back);
    qo = back;
    var inp = $("#qoQ", back), list = $("#qoL", back), idx = 0, cur = [];
    var data = allNodes();
    function draw() {
      var q = inp.value.trim().toLowerCase();
      cur = data.map(function(d) {
        return [score(d, q), d];
      }).filter(function(x) {
        return x[0] < 9;
      }).sort(function(a, b) {
        return a[0] - b[0] || a[1].path.localeCompare(b[1].path);
      }).slice(0, 60).map(function(x) {
        return x[1];
      });
      if (idx >= cur.length) idx = Math.max(0, cur.length - 1);
      list.innerHTML = cur.length ? cur.map(function(d, i) {
        var f = d.n.type === "folder";
        var dir = d.path.split("/").slice(0, -1).join("/");
        return '<div class="qo-i' + (i === idx ? " on" : "") + '" data-i="' + i + '">' + (f ? folderIconHtml(Object.assign({}, d.n, { open: false })) : fileIconHtml(d.n)) + '<span class="qo-n">' + esc(d.n.name) + '</span><span class="qo-p">' + esc(dir) + "</span>" + (d.pin ? '<span class="qo-pin">' + PIN_SVG + "</span>" : "") + "</div>";
      }).join("") : '<div class="qo-none">Sin coincidencias</div>';
      var on = $(".on", list);
      on && on.scrollIntoView({ block: "nearest" });
    }
    function close() {
      if (qo) {
        qo.remove();
        qo = null;
      }
      if (typeof ta !== "undefined" && ta) ta.focus({ preventScroll: true });
    }
    function go(i) {
      var d = cur[i];
      if (!d) return;
      close();
      if (d.n.type === "folder") {
        revealNode(d.n.id);
      } else {
        openFile(d.n.id);
      }
    }
    inp.addEventListener("input", function() {
      idx = 0;
      draw();
    });
    inp.addEventListener("keydown", function(e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        idx = Math.min(cur.length - 1, idx + 1);
        draw();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        idx = Math.max(0, idx - 1);
        draw();
      } else if (e.key === "Enter") {
        e.preventDefault();
        go(idx);
      } else if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    });
    list.addEventListener("click", function(e) {
      var r = e.target.closest(".qo-i");
      r && go(+r.getAttribute("data-i"));
    });
    back.addEventListener("mousedown", function(e) {
      if (e.target === back) close();
    });
    draw();
    inp.focus();
  }
  window.FD_QUICK = { open: openQuick };
  document.addEventListener("keydown", function(e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "p") {
      e.preventDefault();
      openQuick();
    }
  });
  var t = setInterval(function() {
    if (typeof state !== "undefined" && state && state.root && $(".ed-search")) {
      clearInterval(t);
      mountPinBtn();
    }
  }, 200);
})();
