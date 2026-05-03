import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const backendUrl = process.env.VITE_BACKEND_URL || "http://localhost:8000";
const wsUrl = backendUrl.replace("http://", "ws://").replace("https://", "wss://");

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      "/api": backendUrl,
      "/ws": {
        target: wsUrl,
        ws: true,
      },
    },
  },
});
