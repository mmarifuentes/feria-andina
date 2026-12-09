import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { App } from "./App.js";
import "./globales.css";
import { store } from "./store.js";

const contenedorRaiz = document.getElementById("root");
if (!contenedorRaiz) {
  throw new Error("No se encontró el elemento raíz #root en index.html");
}

createRoot(contenedorRaiz).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
