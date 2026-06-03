import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/__tests__/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary", "json"],
      reportsDirectory: "./coverage",
      // Coverage gates only the business-logic layer — pure modules in lib/ and
      // hooks that wrap Supabase / state. UI components and pages live outside
      // this scope; they are exercised by Playwright (test:e2e), not Vitest.
      include: [
        "src/lib/**/*.{ts,tsx}",
        "src/hooks/**/*.{ts,tsx}",
        "src/config/**/*.{ts,tsx}",
        "src/integrations/client.ts",
      ],
      exclude: [
        "src/**/*.d.ts",
        "src/**/*.{test,spec}.{ts,tsx}",
        "src/integrations/types.ts",
      ],
      thresholds: {
        // Floor reflects today's measured logic-layer coverage minus a small
        // buffer. The build fails the moment a PR drops below — that is the
        // regression gate. The actual target is 70% lines; ratchet this up as
        // tests are added for the untested hooks (useCareerJobs, useGalleryImages,
        // useHeroImages have 0% today and are the largest gaps).
        lines: 40,
        statements: 40,
        functions: 40,
        branches: 75,
      },
    },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
