import React from "react";
import ReactDOM from "react-dom/client";
import { KoboProvider } from "./context/KoboContext";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <KoboProvider>
      <App />
    </KoboProvider>
  </React.StrictMode>
);
