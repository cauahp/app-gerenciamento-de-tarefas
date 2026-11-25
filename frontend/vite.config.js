import { defineConfig as definirConfiguracao } from "vite";
import react from "@vitejs/plugin-react";

const enderecoApi = `http://127.0.0.1:${process.env.PORTA ?? 3333}`;

export default definirConfiguracao({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: {
      "/autenticacao": enderecoApi,
      "/tarefas": enderecoApi,
      "/saude": enderecoApi
    }
  }
});
