import { federation } from "@module-federation/vite";
import { defineConfig } from "vite";

// Host configuration mirrors the real application's Module Federation host:
//   - runtime: 'enhanced'
//   - shareStrategy: 'version-first'
//   - all internal libraries registered as shared singletons
//   - exposes at least one entry point
//   - consumes a remote that shares the same singletons
export default defineConfig({
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  plugins: [
    federation({
      name: "hostApp",
      filename: "remoteEntry.js",
      manifest: true,
      dts: false,
      remotes: {
        remoteApp: "http://localhost:3001/mf-manifest.json",
      },
      exposes: {
        "./HostEntry": "./src/HostEntry.ts",
      },
      shared: {
        "shared-toolkit": { singleton: true },
        "shared-toolkit/extra": { singleton: true },
        "shared-hooks": { singleton: true },
        "shared-domain": { singleton: true },
        "shared-widgets": { singleton: true },
        "shared-shell": { singleton: true },
      },
      runtime: "enhanced",
      shareStrategy: "version-first",
    }),
  ],
  build: {
    target: "chrome89",
  },
});
