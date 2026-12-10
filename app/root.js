/* Rutas relativas: root es "" en la portada y "../" en el resto de paginas. */
export const env = { root: "", route: "/" };
export function setRoute(route) {
  env.route = route;
  env.root = route === "/" ? "" : route === "/404/" ? "/" : "../";
}
export function initFromDom() {
  if (typeof document === "undefined" || !document.body) return false;
  const r = document.body.getAttribute("data-route");
  if (r === null) return false;
  setRoute(r || "/");
  return true;
}
/* u("/commands/") -> "commands/" o "../commands/" */
export const u = (p) => {
  const x = String(p).replace(/^\//, "");
  return x ? env.root + x : env.root || "./";
};
/* Convierte href="/x" y src="/x" dentro de HTML en cadena */
export const relHtml = (h) => String(h)
  .replace(/(href|src)="\/"/g, (m, a) => a + '="' + (env.root || "./") + '"')
  .replace(/(href|src)="\/(?!\/)/g, (m, a) => a + '="' + env.root);
