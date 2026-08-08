import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/lib.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2018",
  external: ["react", "react-dom"],
  outDir: "dist",
  // 默认 cjs 会输出 .js，与 package.json 里声明的 dist/index.cjs 对不上
  outExtension({ format }) {
    return { js: format === "cjs" ? ".cjs" : ".mjs" };
  },
});
