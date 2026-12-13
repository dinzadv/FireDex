(function() {
  "use strict";
  var BACK = ".overlay, .qo-back, .fdh-pop, .st-pop, .h2-sheet-back, .ed-scrim.on";
  var start = null;
  function inside(t, sel) {
    return t && t.closest && t.closest(sel);
  }
  function call(n) {
    try {
      if (typeof window[n] === "function") window[n]();
      else if (typeof globalThis[n] === "function") globalThis[n]();
    } catch (e) {
    }
  }
  function closeTransient(t) {
    if (document.querySelector(".menu") && !inside(t, ".menu") && !(typeof openMenuAnchor !== "undefined" && openMenuAnchor && openMenuAnchor.contains(t))) {
      try {
        closeMenu();
      } catch (e) {
      }
    }
    if (document.querySelector(".context-menu") && !inside(t, ".context-menu")) {
      try {
        closeContextMenu();
      } catch (e) {
      }
    }
    var ac = document.getElementById("acEl");
    if (ac && !ac.hidden && !inside(t, "#acEl") && !inside(t, "#editorEl")) ac.hidden = true;
    var pm = document.querySelector(".chat-perm-menu:not([hidden])");
    if (pm && !inside(t, ".chat-perm-menu") && !inside(t, ".chat-perm-wrap")) pm.hidden = true;
  }
  document.addEventListener("pointerdown", function(e) {
    start = { x: e.clientX, y: e.clientY, t: e.target, touch: e.pointerType === "touch" };
    closeTransient(e.target);
  }, true);
  document.addEventListener("pointerup", function(e) {
    var s = start;
    start = null;
    if (!s || !s.touch || e.target !== s.t) return;
    if (Math.abs(e.clientX - s.x) > 10 || Math.abs(e.clientY - s.y) > 10) return;
    var t = e.target;
    if (!t.matches || !t.matches(BACK)) return;
    setTimeout(function() {
      if (!document.contains(t) || t.hidden) return;
      t.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      if (document.contains(t) && !t.hidden && (!t.classList.contains("ed-scrim") || t.classList.contains("on"))) t.click();
    }, 40);
  }, true);
  document.addEventListener("keydown", function(e) {
    if (e.key !== "Escape") return;
    if (document.querySelector(".menu")) {
      try {
        closeMenu();
      } catch (x) {
      }
    }
    if (document.querySelector(".context-menu")) {
      try {
        closeContextMenu();
      } catch (x) {
      }
    }
  });
})();
