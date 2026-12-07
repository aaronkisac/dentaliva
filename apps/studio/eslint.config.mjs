// The Studio is a React app (browser globals) — use the react layer.
import globals from "globals";

import react from "@dentaliva/config/eslint/react";

// DSN-110: scripts/*.mjs Node'da koşar (deploy çalıştırıcısı) — react
// katmanı browser global'leri tanımlar, script için node global'leri şart.
export default [
  ...react,
  {
    files: ["scripts/*.mjs"],
    languageOptions: { globals: { ...globals.node } },
    rules: { "no-console": "off" },
  },
];
