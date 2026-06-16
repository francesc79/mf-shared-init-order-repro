import { federation } from "@module-federation/vite";
import { defineConfig } from "vite";

// Remote consumes the same shared singletons as the host (fidelity requirement 7).
export default defineConfig({
  server: { port: 3001, strictPort: true },
  preview: { port: 3001, strictPort: true },
  plugins: [
    federation({
      name: "remoteApp",
      filename: "remoteEntry.js",
      manifest: true,
      dts: false,
      remotes: {},
      exposes: {
        "./RemotePanel": "./src/RemotePanel.ts",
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
