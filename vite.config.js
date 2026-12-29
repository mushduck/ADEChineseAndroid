import fs from "fs";
import path from "path";
import { defineConfig } from "vite";
import { createVuePlugin } from "vite-plugin-vue2";

function removeIgnoredPublicFiles(outDir) {
  const exactNames = new Set([
    "normal achievements old.png",
    "icon.icns",
    "icon-old.png",
    "font_test.html",
    "credits-old.mp3",
  ]);
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      const norm = fullPath.replace(/\\/g, "/");
      if (
        exactNames.has(entry.name) ||
        entry.name.endsWith(".bak") ||
        entry.name.endsWith(".cur") ||
        (norm.includes("/fontawesome/webfonts/") && entry.name.endsWith(".ttf"))
      ) {
        fs.rmSync(fullPath, { force: true });
      }
    }
  }
  walk(outDir);
}

export default defineConfig(({ mode }) => {
  const isSteam = mode === "steam-development" || mode === "steam-release" || process.env.VUE_APP_STEAM === "true";
  const isDev = mode === "development" || mode === "steam-development" || process.env.VUE_APP_DEV === "true";
  const outDir = path.resolve(__dirname, isSteam ? "../AppFiles" : "dist");

  return {
    base: "./",
    plugins: [
      createVuePlugin({
        vueTemplateOptions: {
          transformAssetUrls: false,
          compilerOptions: {
            whitespace: "condense",
          },
        },
      }),
      {
        name: "prune-ignored-public-assets",
        closeBundle() {
          removeIgnoredPublicFiles(outDir);
        },
      },
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
      extensions: [".mjs", ".js", ".ts", ".jsx", ".tsx", ".json", ".vue"],
    },
    define: {
      "process.env.VUE_APP_DEV": JSON.stringify(isDev ? "true" : "false"),
      "process.env.VUE_APP_STEAM": JSON.stringify(isSteam ? "true" : "false"),
    },
    build: {
      outDir: isSteam ? "../AppFiles" : "dist",
      emptyOutDir: true,
      target: "esnext",
      cssCodeSplit: false,
      sourcemap: isDev ? "inline" : false,
      minify: "esbuild",
      reportCompressedSize: false,
      chunkSizeWarningLimit: 5000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (id.includes("vis-network") || id.includes("vis-util")) return "vendor-vis";
              if (id.includes("firebase")) return "vendor-firebase";
              if (id.includes("codemirror")) return "vendor-codemirror";
              if (id.includes("chevrotain")) return "vendor-chevrotain";
              return "vendor";
            }
            return undefined;
          },
        },
      },
    },
    server: {
      port: 8080,
      strictPort: false,
    },
  };
});
