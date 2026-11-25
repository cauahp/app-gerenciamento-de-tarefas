import { StrictMode as ModoEstrito } from "react";
import { createRoot as criarRaiz } from "react-dom/client";
import { Aplicacao } from "./Aplicacao";
import "./style.css";

criarRaiz(document.getElementById("raiz")).render(
  <ModoEstrito>
    <Aplicacao />
  </ModoEstrito>
);
