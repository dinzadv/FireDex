(function() {
  try {
    if (!/[?&]embed=1/.test(location.search)) return;
    document.documentElement.classList.add("embed");
    var MAP = { "/commands/": "/#comandos", "/guide/": "/#guia", "/terms/": "/#legal-terms", "/privacy/": "/#legal-privacy", "/cookies/": "/#legal-cookies", "/legal/": "/#legal-legal", "/": "/#inicio" };
    document.addEventListener("click", function(e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      var h = a.getAttribute("href") || "";
      if (!h || h.charAt(0) === "#" || /^[a-z][a-z0-9+.-]*:/i.test(h) || h.indexOf("//") === 0) return;
      var u = new URL(h, location.href), rp = new URL(window.FD_ROOT || "/", location.href).pathname;
      if (u.origin !== location.origin || u.pathname.indexOf(rp) !== 0) return;
      e.preventDefault();
      var path = "/" + u.pathname.slice(rp.length);
      parent.location.href = !u.hash && MAP[path] ? new URL("." + MAP[path], window.FD_ROOT || location.href).href : u.href;
    }, true);
  } catch (err) {
  }
})();
