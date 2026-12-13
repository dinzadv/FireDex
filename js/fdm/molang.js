const FDMolang = (function() {
  function tokenize(src) {
    const t = [], re = /\s*(?:(\d+\.?\d*|\.\d+)|([A-Za-z_][\w.]*)|('[^']*')|(&&|\|\||==|!=|<=|>=|\?\?|[-+*\/%<>!?:(),;=]))/y;
    let m;
    re.lastIndex = 0;
    while (re.lastIndex < src.length) {
      const p = re.lastIndex;
      m = re.exec(src);
      if (!m) {
        if (/^\s*$/.test(src.slice(p))) break;
        throw new Error("molang");
      }
      if (m[1] !== void 0) t.push({ n: parseFloat(m[1]) });
      else if (m[2] !== void 0) t.push({ id: m[2].toLowerCase() });
      else if (m[3] !== void 0) t.push({ s: m[3].slice(1, -1) });
      else t.push({ op: m[4] });
    }
    return t;
  }
  const RAD = Math.PI / 180;
  const FN = {
    "math.sin": (a) => Math.sin(a * RAD),
    "math.cos": (a) => Math.cos(a * RAD),
    "math.asin": (a) => Math.asin(a) / RAD,
    "math.acos": (a) => Math.acos(a) / RAD,
    "math.atan": (a) => Math.atan(a) / RAD,
    "math.atan2": (a, b) => Math.atan2(a, b) / RAD,
    "math.abs": Math.abs,
    "math.sqrt": Math.sqrt,
    "math.floor": Math.floor,
    "math.ceil": Math.ceil,
    "math.round": Math.round,
    "math.trunc": Math.trunc,
    "math.exp": Math.exp,
    "math.ln": Math.log,
    "math.pow": Math.pow,
    "math.min": Math.min,
    "math.max": Math.max,
    "math.mod": (a, b) => b ? a % b : 0,
    "math.clamp": (a, lo, hi) => Math.min(Math.max(a, lo), hi),
    "math.lerp": (a, b, t) => a + (b - a) * t,
    "math.lerprotate": (a, b, t) => {
      let d = ((b - a) % 360 + 540) % 360 - 180;
      return a + d * t;
    },
    "math.random": (a, b) => a === void 0 ? 0.5 : (a + (b === void 0 ? 0 : b)) / 2,
    "math.die_roll": (n, a, b) => n * ((a + b) / 2),
    "math.hermite_blend": (t) => 3 * t * t - 2 * t * t * t,
    "math.sign": Math.sign
  };
  const CONST = { "math.pi": Math.PI, "true": 1, "false": 0 };
  function evalStr(src, ctx) {
    const toks = tokenize(String(src).replace(/;\s*$/, ""));
    let i = 0;
    const vars = ctx.vars || (ctx.vars = {});
    const peek = () => toks[i], isOp = (o) => toks[i] && toks[i].op === o;
    const take = () => toks[i++];
    function stmts() {
      let v = 0;
      while (i < toks.length) {
        v = expr();
        if (isOp(";")) i++;
        else break;
      }
      return v;
    }
    function expr() {
      return assign();
    }
    function assign() {
      const save = i, t = peek();
      if (t && t.id && toks[i + 1] && toks[i + 1].op === "=") {
        i += 2;
        const v = assign();
        vars[t.id.replace(/^v\./, "variable.").replace(/^t\./, "temp.")] = v;
        return v;
      }
      i = save;
      return cond();
    }
    function cond() {
      let c = coalesce();
      if (isOp("?")) {
        i++;
        const a = assign();
        let b = 0;
        if (isOp(":")) {
          i++;
          b = assign();
        }
        return c ? a : b;
      }
      return c;
    }
    function coalesce() {
      let a = or();
      while (isOp("??")) {
        i++;
        const b = or();
        a = a || b;
      }
      return a;
    }
    function or() {
      let a = and();
      while (isOp("||")) {
        i++;
        const b = and();
        a = a || b ? 1 : 0;
      }
      return a;
    }
    function and() {
      let a = eq();
      while (isOp("&&")) {
        i++;
        const b = eq();
        a = a && b ? 1 : 0;
      }
      return a;
    }
    function eq() {
      let a = rel();
      while (isOp("==") || isOp("!=")) {
        const o = take().op, b = rel();
        a = (o === "==" ? a === b : a !== b) ? 1 : 0;
      }
      return a;
    }
    function rel() {
      let a = add();
      while (isOp("<") || isOp(">") || isOp("<=") || isOp(">=")) {
        const o = take().op, b = add();
        a = (o === "<" ? a < b : o === ">" ? a > b : o === "<=" ? a <= b : a >= b) ? 1 : 0;
      }
      return a;
    }
    function add() {
      let a = mul();
      while (isOp("+") || isOp("-")) {
        const o = take().op, b = mul();
        a = o === "+" ? a + b : a - b;
      }
      return a;
    }
    function mul() {
      let a = unary();
      while (isOp("*") || isOp("/") || isOp("%")) {
        const o = take().op, b = unary();
        a = o === "*" ? a * b : o === "/" ? (b ? a / b : 0) : (b ? a % b : 0);
      }
      return a;
    }
    function unary() {
      if (isOp("-")) {
        i++;
        return -unary();
      }
      if (isOp("+")) {
        i++;
        return unary();
      }
      if (isOp("!")) {
        i++;
        return unary() ? 0 : 1;
      }
      return prim();
    }
    function prim() {
      const t = take();
      if (!t) throw new Error("molang");
      if (t.n !== void 0) return t.n;
      if (t.s !== void 0) return 0;
      if (t.op === "(") {
        const v = stmts();
        if (isOp(")")) i++;
        return v;
      }
      if (t.id) {
        if (isOp("(")) {
          i++;
          const args = [];
          while (i < toks.length && !isOp(")")) {
            args.push(assign());
            if (isOp(",")) i++;
          }
          if (isOp(")")) i++;
          const f = FN[t.id];
          const r = f ? f.apply(null, args) : 0;
          return isFinite(r) ? r : 0;
        }
        const id = t.id.replace(/^q\./, "query.").replace(/^v\./, "variable.").replace(/^t\./, "temp.").replace(/^c\./, "context.");
        if (id in CONST) return CONST[id];
        if (id in vars) return vars[id];
        if (id === "query.anim_time" || id === "query.life_time") return ctx.t || 0;
        if (id === "query.time_stamp" || id === "query.frame_alpha") return 0;
        if (id === "query.delta_time") return ctx.dt || 0.05;
        if (id === "query.anim_time_total") return ctx.len || 0;
        return 0;
      }
      throw new Error("molang");
    }
    const r = stmts();
    return isFinite(r) ? r : 0;
  }
  function value(x, ctx, dflt) {
    if (typeof x === "number" && isFinite(x)) return x;
    if (typeof x === "string") {
      if (/^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(x)) return parseFloat(x);
      try {
        return evalStr(x, ctx);
      } catch (e) {
        return dflt || 0;
      }
    }
    return dflt || 0;
  }
  function hasMolang(x) {
    if (typeof x === "string") return !/^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(x);
    if (Array.isArray(x)) return x.some(hasMolang);
    if (x && typeof x === "object") return Object.keys(x).some((k) => hasMolang(x[k]));
    return false;
  }
  return { evalStr, value, hasMolang };
})();
