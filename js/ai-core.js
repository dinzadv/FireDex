(function() {
  "use strict";
  const KEY = "fd_ai_chat_config";
  const PROXY = "/api/ai/chat";
  const DEF = {
    endpoint: "https://inspirational-uncombed-camron.ngrok-free.dev/v1/chat/completions",
    model: "qwen3.8-27b-uncensored",
    apiKey: "",
    maxTokens: 6e4
  };
  function cfg() {
    let s = {};
    try {
      s = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
    } catch (e) {
    }
    const mt = Number(s.maxTokens);
    return {
      endpoint: typeof s.endpoint === "string" && s.endpoint.trim() ? s.endpoint.trim() : DEF.endpoint,
      model: typeof s.model === "string" && s.model.trim() ? s.model.trim() : DEF.model,
      apiKey: typeof s.apiKey === "string" ? s.apiKey : "",
      maxTokens: Number.isFinite(mt) && mt > 0 ? Math.min(6e4, Math.floor(mt)) : DEF.maxTokens
    };
  }
  function save(patch) {
    let s = {};
    try {
      s = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
    } catch (e) {
    }
    Object.assign(s, patch);
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {
    }
  }
  function contentOf(data) {
    if (typeof data === "string") return data;
    if (!data || typeof data !== "object") return "";
    const ch = data.choices && data.choices[0];
    const c = ch && ch.message && ch.message.content;
    if (typeof c === "string") return c;
    if (Array.isArray(c)) return c.map((p) => typeof p === "string" ? p : p && (p.text || p.content) || "").join("");
    if (typeof data.output_text === "string") return data.output_text;
    if (typeof data.response === "string") return data.response;
    if (ch && typeof ch.text === "string") return ch.text;
    return "";
  }
  function deltaOf(obj) {
    if (!obj || typeof obj !== "object") return "";
    const ch = obj.choices && obj.choices[0];
    if (!ch) return typeof obj.content === "string" ? obj.content : "";
    if (ch.delta) {
      const d = ch.delta.content;
      if (typeof d === "string") return d;
      if (Array.isArray(d)) return d.map((p) => typeof p === "string" ? p : p && (p.text || p.content) || "").join("");
      return "";
    }
    if (ch.message && typeof ch.message.content === "string") return ch.message.content;
    return typeof ch.text === "string" ? ch.text : "";
  }
  async function complete(messages, o) {
    o = o || {};
    const c = cfg();
    const headers = { "Content-Type": "application/json", "X-AI-Endpoint": c.endpoint };
    if (c.apiKey) headers.Authorization = "Bearer " + c.apiKey;
    const res = await fetch(PROXY, {
      method: "POST",
      headers,
      signal: o.signal,
      body: JSON.stringify({
        model: c.model,
        messages,
        temperature: o.temperature == null ? 0.4 : o.temperature,
        top_p: 0.9,
        max_tokens: o.maxTokens || Math.min(c.maxTokens, 16e3),
        stream: true
      })
    });
    if (!res.ok) {
      const d = await res.text().catch(() => "");
      throw new Error("HTTP " + res.status + (d ? " \xB7 " + d.slice(0, 200) : ""));
    }
    const ct = String(res.headers.get("content-type") || "").toLowerCase();
    if (!res.body || ct.includes("application/json")) {
      const raw = await res.text();
      let out = raw;
      try {
        out = contentOf(JSON.parse(raw));
      } catch (e) {
      }
      if (o.onText) o.onText(out);
      return out;
    }
    const rd = res.body.getReader(), dec = new TextDecoder();
    let buf = "", text = "";
    for (; ; ) {
      const r = await rd.read();
      if (r.done) break;
      buf += dec.decode(r.value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        const p = line.slice(5).trim();
        if (!p || p === "[DONE]") continue;
        try {
          text += deltaOf(JSON.parse(p));
        } catch (e) {
        }
      }
      if (o.onText) o.onText(text);
    }
    return text;
  }
  const stripThink = (t) => String(t || "").replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<think>[\s\S]*$/i, "").trim();
  function extractJSON(t) {
    t = stripThink(t);
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) t = fence[1];
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b <= a) throw new Error("La IA no devolvi\xF3 un JSON");
    t = t.slice(a, b + 1);
    try {
      return JSON.parse(t);
    } catch (e) {
    }
    try {
      return JSON.parse(t.replace(/,\s*([}\]])/g, "$1").replace(/\/\/[^\n]*/g, ""));
    } catch (e) {
    }
    throw new Error("La respuesta de la IA no es un JSON v\xE1lido");
  }
  window.FD_AICORE = { cfg, save, complete, extractJSON, stripThink, DEF };
})();
