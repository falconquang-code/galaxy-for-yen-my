import { defineConfig } from "vite";

/**
 * Plugin đóng gói CSS + JS (IIFE) nội tuyến vào duy nhất dist/index.html
 * để người dùng có thể nhấp đúp mở trực tiếp bằng file:// (Chrome/Cốc Cốc/Edge)
 * mà không bị chặn CORS, đồng thời vẫn deploy mượt lên Netlify/Vercel/GitHub Pages.
 */
function universalSingleFilePlugin() {
  return {
    name: "universal-single-file",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const htmlAsset = Object.values(bundle).find(
        (item) => item.type === "asset" && item.fileName === "index.html"
      );
      if (!htmlAsset || typeof htmlAsset.source !== "string") return;

      let html = htmlAsset.source;

      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type === "asset" && fileName.endsWith(".css")) {
          const cssRegex = new RegExp(
            `<link[^>]+href=["'](?:\\./|/)?${fileName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`,
            "i"
          );
          if (cssRegex.test(html)) {
            html = html.replace(cssRegex, () => `<style>${item.source}</style>`);
            delete bundle[fileName];
          }
        } else if (item.type === "chunk" && item.isEntry) {
          const jsRegex = new RegExp(
            `<script[^>]+src=["'](?:\\./|/)?${fileName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>\\s*</script>`,
            "i"
          );
          if (jsRegex.test(html)) {
            const safeCode = item.code.replace(/<\/script/gi, "<\\/script");
            // Move inline script right before </body> so DOM is parsed before IIFE runs
            html = html.replace(jsRegex, "");
            html = html.replace("</body>", () => `<script>${safeCode}</script>\n  </body>`);
            delete bundle[fileName];
          }
        }
      }

      // Remove any stray modulepreload links that would fail on file://
      html = html.replace(/<link[^>]+rel=["']modulepreload["'][^>]*>\s*/gi, "");
      htmlAsset.source = html;
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [universalSingleFilePlugin()],
  build: {
    target: "es2020",
    outDir: "dist",
    cssCodeSplit: false,
    assetsInlineLimit: 10 * 1024 * 1024, // Inline all 8 WebP photos cleanly as data URIs
    rollupOptions: {
      output: {
        format: "iife",
        inlineDynamicImports: true,
      },
    },
  },
});
