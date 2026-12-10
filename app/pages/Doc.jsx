import React from "react";
import { DOCS } from "../content/docs.js";
import { u, relHtml } from "../root.js";
export function Doc({ id }) {
  return <div className="doc" dangerouslySetInnerHTML={{ __html: relHtml(DOCS[id]) }} />;
}
export function NotFound() {
  return <div className="px-card" style={{ textAlign: "center", marginTop: 30 }}>
      <img src={u("/img/icon.png")} alt="" style={{ width: 110 }} />
      <h1 className="px" style={{ fontSize: 44, margin: "6px 0" }}>404</h1>
      <p>No encontramos esa página.</p>
      <p style={{ marginTop: 14 }}><a className="px-btn" href={u("/")}>Volver al inicio</a></p>
    </div>;
}
