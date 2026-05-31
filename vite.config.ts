import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.png", "pwa-192.png", "pwa-512.png", "robots.txt"],
      manifest: {
        name: "Rest-OS",
        short_name: "Rest-OS",
        description: "Die Plattform für Restaurant-Websites",
        theme_color: "#4d7060",
        background_color: "#fff8f0",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png", purpose: "any" },
          { src: "/pwa-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/pwa-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/pwa-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webp,jpg,jpeg,woff2}"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [
          /^\/api/,
          /^\/assets\//,
          /\.(?:js|mjs|css|png|jpg|jpeg|svg|ico|woff2?|webp|json)$/,
        ],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com/,
            handler: "CacheFirst",
            options: { cacheName: "google-fonts-cache", expiration: { maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
  build: {
    target: "es2020",
    cssCodeSplit: true,
    sourcemap: false,
    minify: "esbuild",
    cssMinify: "esbuild",
    chunkSizeWarningLimit: 800,
    assetsInlineLimit: 4096,
    reportCompressedSize: false,
    rollupOptions: {
      output: {
        // Split vendor libs — each chunk cached independently by the browser.
        manualChunks: {
          // Core React runtime — tiny, always needed
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          // UI primitives — loaded with AdminDashboard / restaurant pages
          "ui-radix": [
            "@radix-ui/react-dialog",
            "@radix-ui/react-dropdown-menu",
            "@radix-ui/react-popover",
            "@radix-ui/react-tabs",
            "@radix-ui/react-tooltip",
          ],
          // Animation — only on LandingPage, lazy-loaded
          "framer-motion": ["framer-motion"],
          // i18n runtime only; locale JSON files are separate async chunks
          "i18n": ["i18next", "react-i18next", "i18next-browser-languagedetector"],
          // Heavy libs only needed after login
          "supabase": ["@supabase/supabase-js"],
          "query": ["@tanstack/react-query"],
          // Icons — split so tree-shaking works per page
          "icons": ["lucide-react"],
          // Sentry — async import in main.tsx, never blocks first paint
          "sentry": ["@sentry/react"],
        },
      },
    },
  },
  esbuild: {
    legalComments: "none",
    drop: mode === "production" ? ["console", "debugger"] : [],
  },
}));
