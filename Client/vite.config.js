import { defineConfig } from "vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        qinglan: resolve(root, "qinglan.html"),
        linjiang: resolve(root, "linjiang.html"),
        jingcheng: resolve(root, "jingcheng.html"),
        shigu: resolve(root, "shigu.html"),
        waterfall: resolve(root, "waterfall.html"),
      },
    },
  },
});
