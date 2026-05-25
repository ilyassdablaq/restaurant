import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "dist",
      "coverage",
      "verify-screenshots",
      "playwright-report",
      // shadcn/ui auto-generated files — not hand-edited, warnings not actionable
      "src/components/ui/**",
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
      // The Supabase client is typed against the generated Database type
      // (src/integrations/types.ts), so new `any` usage should be a deliberate,
      // reviewed escape hatch — fail the build by default.
      "@typescript-eslint/no-explicit-any": "error",
      // shadcn/ui auto-generated components use empty interfaces as extension points
      "@typescript-eslint/no-empty-object-type": "off",
      // tailwind.config.ts uses require() — standard for PostCSS/Tailwind plugins
      "@typescript-eslint/no-require-imports": "off",
    },
  },
);
