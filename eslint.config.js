import js from "@eslint/js";
import boundaries from "eslint-plugin-boundaries";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

const layers = [
  { type: "domain", pattern: "src/domain/**" },
  { type: "data", pattern: "src/data/**" },
  { type: "content", pattern: "src/content/**" },
  { type: "theme", pattern: "src/theme/**" },
  { type: "state", pattern: "src/state/**" },
  { type: "platform", pattern: "src/platform/**" },
  { type: "scene", pattern: "src/scene/**" },
  { type: "ui", pattern: "src/ui/**" },
  { type: "routes", pattern: "src/routes/**" },
  { type: "app", pattern: "src/app/**" },
  { type: "styles", pattern: "src/styles/**" },
  { type: "scripts", pattern: "scripts/**" },
];

const allowFrom = (from, to) => ({
  from: { element: { type: from } },
  allow: { to: { element: { types: to } } },
});

export default defineConfig([
  globalIgnores([
    "dist",
    "dist-test",
    "node_modules",
    "coverage",
    "playwright-report",
    "test-results",
    ".lighthouseci",
  ]),
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
    },
  },
  {
    files: ["src/**/*.tsx"],
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["error", { allowConstantExport: true }],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}", "scripts/**/*.ts"],
    ignores: ["**/*.test.{ts,tsx}"],
    plugins: { boundaries },
    settings: { "boundaries/elements": layers },
    rules: {
      "boundaries/no-unknown-files": "error",
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          message: "{{ from.element.types.[0] }} must not import {{ to.element.types.[0] }}",
          policies: [
            allowFrom("domain", ["domain"]),
            allowFrom("data", ["domain", "data"]),
            allowFrom("content", ["domain", "content"]),
            allowFrom("theme", ["domain", "theme"]),
            allowFrom("state", ["domain", "state"]),
            allowFrom("platform", ["platform"]),
            allowFrom("scene", ["domain", "data", "content", "theme", "state", "platform", "scene"]),
            allowFrom("ui", ["domain", "content", "theme", "state", "platform", "ui"]),
            allowFrom("routes", [
              "domain",
              "data",
              "content",
              "theme",
              "state",
              "platform",
              "scene",
              "ui",
              "routes",
            ]),
            allowFrom("app", [
              "domain",
              "data",
              "content",
              "theme",
              "state",
              "platform",
              "scene",
              "ui",
              "routes",
              "styles",
              "app",
            ]),
            allowFrom("scripts", ["domain", "content", "scripts"]),
          ],
        },
      ],
    },
  },
  {
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-*", "three", "three/*", "@react-three/*", "zustand"],
              message: "domain is pure TypeScript.",
            },
          ],
        },
      ],
      "no-restricted-globals": ["error", "window", "document", "localStorage", "navigator", "location"],
    },
  },
  {
    files: ["**/*.js"],
    ...tseslint.configs.disableTypeChecked,
  },
]);
