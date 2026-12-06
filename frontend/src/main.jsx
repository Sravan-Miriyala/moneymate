
import React from "react";
import ReactDOM from "react-dom/client";

import { AuthProvider } from "react-oidc-context";

import AuthGate from "./auth/AuthGate.jsx";
import { cognitoConfig } from "./auth/cognito.js";

import "./index.css";

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <AuthProvider {...cognitoConfig}>
      <AuthGate />
    </AuthProvider>
  </React.StrictMode>
);
