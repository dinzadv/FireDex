/* FireDex · mejoras de uso del editor: sidebar redimensionable (PC), Ctrl+B, cerrar el menu al abrir archivos en movil */
(function () {
  "use strict";
  var KEY = "fd_side_w";
  var app = document.getElementById("app"), side = document.getElementById("side");
  if (!app || !side) return;
  function setW(w) { app.style.setProperty("--side-w", w + "px"); }
  try { var saved = +localStorage.getItem(KEY); if (saved >= 220 && saved <= 560) setW(saved); } catch (e) { }
  var h = document.createElement("div");
  h.className = "ed-side-resize"; h.setAttribute("role", "separator"); h.setAttribute("aria-orientation", "vertical"); h.title = "Arrastra para cambiar el ancho";
  side.appendChild(h);
  var drag = false;
  function mv(e) {
    if (!drag) return;
    var w = Math.max(220, Math.min(560, e.clientX - side.getBoundingClientRect().left));
    setW(w);
  }
  function up() {
    if (!drag) return;
    drag = false; document.body.classList.remove("side-dragging");
    try { localStorage.setItem(KEY, String(parseInt(getComputedStyle(app).getPropertyValue("--side-w")) || 284)); } catch (e) { }
    window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up);
  }
  h.addEventListener("pointerdown", function (e) { drag = true; document.body.classList.add("side-dragging"); e.preventDefault(); window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); });
  h.addEventListener("dblclick", function () { setW(284); try { localStorage.removeItem(KEY); } catch (e) { } });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === "b" || e.key === "B")) {
      if (window.innerWidth > 860) { e.preventDefault(); app.classList.toggle("side-hidden"); }
    }
  });
})();
