import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],

    server: {
      port: 5173,

      proxy: {
        "/workflow": {
          target:
            env.WORKFLOW_API_URL ||
            "http://127.0.0.1:5050",

          changeOrigin: true,

          rewrite: (path) =>
            path.replace(/^\/workflow/, ""),

          timeout: 200000,

          proxyTimeout: 200000,

          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => {
              if (env.WORKFLOW_API_KEY) {
                proxyReq.setHeader(
                  "x-api-key",
                  env.WORKFLOW_API_KEY
                );
              }
            });
          },
        },
      },
    },
  };
});