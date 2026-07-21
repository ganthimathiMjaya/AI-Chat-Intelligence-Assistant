import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";

// DevExtreme's base theme — required for its components to render correctly.
import "devextreme/dist/css/dx.light.css";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
