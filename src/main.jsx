import React from "react";
import ReactDOM from "react-dom/client";
import TeamManager from "./TeamManager.jsx";
import "./index.css";

// The app saves data through `window.storage`. In the Claude artifact that was
// provided by the runtime; here we back it with the browser's localStorage so
// everything persists on the user's device between visits. Same async shape.
if (!window.storage) {
  window.storage = {
    async get(key) {
      try {
        const v = localStorage.getItem(key);
        return v == null ? null : { key, value: v, shared: false };
      } catch {
        return null;
      }
    },
    async set(key, value) {
      localStorage.setItem(key, value);
      return { key, value, shared: false };
    },
    async delete(key) {
      localStorage.removeItem(key);
      return { key, deleted: true, shared: false };
    },
    async list(prefix = "") {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix)) keys.push(k);
      }
      return { keys, prefix, shared: false };
    },
  };
}

ReactDOM.createRoot(document.getElementById("root")).render(<TeamManager />);
