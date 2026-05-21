import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "io.ionic.starter",
  appName: "carburanti",
  webDir: "dist/carburanti",
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
