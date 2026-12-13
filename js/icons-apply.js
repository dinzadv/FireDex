(function() {
  if (typeof TOOLBOX_TOOLS === "undefined") return;
  TOOLBOX_TOOLS.forEach(function(t) {
    if (t.id === "imgjson") {
      t.name = "Animator";
      t.desc = "Play images, GIFs and sprite sheets as full-screen animations in the game.";
    }
  });
})();
