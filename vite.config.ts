import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const REQUIRED_ENV = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"] as const;

export default defineConfig(({ command, mode }) => {
  // src/lib/supabase/client.ts throws at startup when these are missing, which
  // shows visitors a blank page. Catch it at build time instead of in production.
  if (command === "build") {
    const env = { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env };
    const missing = REQUIRED_ENV.filter((key) => !env[key]);
    if (missing.length > 0) {
      throw new Error(
        `Missing ${missing.join(", ")}. Copy .env.example to .env.local (or .env.production.local) and fill it in before building.`,
      );
    }
  }

  return {
    build: {
      // The app intentionally ships several heavy libraries (gsap, motion,
      // react-three-fiber, leaflet, supabase-js); a single-chunk bundle in the
      // 1-2 MB range is expected here, not a regression to chase.
      chunkSizeWarningLimit: 2600,
    },
    plugins: [
      react(),

      VitePWA({
        registerType: "autoUpdate",

        includeAssets: [
          "favicon.png",
          "favicon.ico",
        ],

        manifest: {
          name: "Scribes Global",
          short_name: "Scribes",
          description:
            "Scribes Global - Creative Arts Ministry",
          theme_color: "#4E0D85",
          background_color: "#F6F6F6",
          display: "standalone",
          orientation: "portrait-primary",

          icons: [
            {
              src: "/icons/icon-192.png",
              sizes: "192x192",
              type: "image/png",
            },
            {
              src: "/icons/icon-512.png",
              sizes: "512x512",
              type: "image/png",
            },
            {
              src: "/icons/icon-512-maskable.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },

        workbox: {
          navigateFallback: "/index.html",
          // Agent/crawler files must reach the server, not the app shell.
          navigateFallbackDenylist: [/\.(?:md|txt|xml|json)$/, /^\/\.well-known\//],

          // The app bundle (gsap + motion + three/R3F + leaflet + supabase-js)
          // exceeds Workbox's 2 MiB default precache limit; raise it instead of
          // silently dropping the main bundle from the precache manifest.
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,

          runtimeCaching: [
            {
              urlPattern:
                /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: "CacheFirst",
              options: {
                cacheName: "google-fonts-stylesheets",
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds:
                    60 * 60 * 24 * 365,
                },
              },
            },
            {
              urlPattern:
                /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: "CacheFirst",
              options: {
                cacheName: "google-fonts-webfonts",
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds:
                    60 * 60 * 24 * 365,
                },
              },
            },
          ],
        },
      }),
    ],
  };
});
