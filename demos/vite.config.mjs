import { defineConfig } from "vite";

export default defineConfig({
  appType: "mpa",
  plugins: [{
    name: "demo-home",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url !== "/") return next();
        response.writeHead(302, { Location: "/demos/omni-pickers-showcase-demo.html" });
        response.end();
      });
    },
  }],
});
