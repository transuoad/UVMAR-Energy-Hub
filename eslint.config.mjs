import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "**/generated/**", ".local/**", "attached_assets/**", "generated-artifacts/**", "artifacts/mockup-sandbox/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,mjs}"],
    languageOptions: {
      globals: {
        console: "readonly", process: "readonly", Buffer: "readonly", globalThis: "readonly",
        window: "readonly", document: "readonly", fetch: "readonly", Request: "readonly",
        Response: "readonly", Headers: "readonly", URL: "readonly", AbortSignal: "readonly",
        setTimeout: "readonly", clearTimeout: "readonly", setInterval: "readonly", clearInterval: "readonly",
        navigator: "readonly", File: "readonly", FormData: "readonly", Blob: "readonly",
      },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" }],
      // Existing component typings use explicit any; typecheck remains strict.
      "@typescript-eslint/no-explicit-any": "off",
      "no-undef": "off",
    },
  },
);
