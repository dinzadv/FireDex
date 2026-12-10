/* FireDex · raiz del sitio calculada desde la ubicacion de este script (permite rutas relativas en cualquier hosting) */
(function () {
  var r = "";
  try { r = new URL("../", document.currentScript.src).href; } catch (e) { }
  window.FD_ROOT = r;
  window.FD_URL = function (p) { return r + String(p).replace(/^\/+/, ""); };
})();
