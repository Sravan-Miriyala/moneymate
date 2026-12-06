
import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";

import App from "../App.jsx";
import { cognitoLogoutUrl } from "./cognito.js";

import {
  setAccessToken
} from "../services/authFetch.js";

export default function AuthGate() {
  const auth = useAuth();
  const [readyToken, setReadyToken] = useState(null);

  const accessToken = auth.isAuthenticated
    ? auth.user?.access_token || null
    : null;

  useEffect(() => {
    setAccessToken(accessToken);
    setReadyToken(accessToken);

    return () => {
      setAccessToken(null);
      setReadyToken(null);
    };
  }, [accessToken]);

  async function login() {
    try {
      await auth.signinRedirect();
    } catch (error) {
      console.error("Cognito login error:", error);
    }
  }

  async function logout() {
    try {
      setAccessToken(null);
      setReadyToken(null);

      await auth.removeUser();

      window.location.assign(cognitoLogoutUrl());
    } catch (error) {
      console.error("Cognito logout error:", error);
    }
  }

  const styles = {
    container: {
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#f4f8f5",
      padding: "20px"
    },

    card: {
      width: "100%",
      maxWidth: "430px",
      padding: "40px",
      borderRadius: "18px",
      background: "#ffffff",
      textAlign: "center",
      color: "#203a35",
      boxShadow: "0 12px 35px rgba(0,0,0,0.08)"
    },

    button: {
      background: "#17674e",
      color: "#ffffff",
      padding: "14px 24px",
      borderRadius: "9px",
      fontWeight: "bold",
      border: "none",
      cursor: "pointer"
    },

    bar: {
      display: "flex",
      justifyContent: "flex-end",
      alignItems: "center",
      gap: "16px",
      flexWrap: "wrap",
      padding: "10px 24px",
      background: "#142e43",
      color: "#ffffff",
      fontSize: "13px"
    }
  };

  if (auth.isLoading || (accessToken && readyToken !== accessToken)) {
    return (
      <main style={styles.container}>
        <section style={styles.card}>
          <h2>MoneyMate</h2>
          <p>Checking your login session...</p>
        </section>
      </main>
    );
  }

  if (auth.error) {
    return (
      <main style={styles.container}>
        <section style={styles.card}>
          <h2>Authentication error</h2>
          <p>{auth.error.message}</p>
          <button style={styles.button} onClick={login}>
            Try login again
          </button>
        </section>
      </main>
    );
  }

  if (!auth.isAuthenticated || !accessToken) {
    return (
      <main style={styles.container}>
        <section style={styles.card}>
          <h1>MoneyMate</h1>
          <p>Make room for more.</p>

          <h2>Welcome to your financial workspace</h2>

          <p>
            Sign in to manage your income, expenses,
            monthly budgets and reports.
          </p>

          <button style={styles.button} onClick={login}>
            Login / Create account
          </button>

          <p>
            <small>
              Secure authentication powered by Amazon Cognito
            </small>
          </p>
        </section>
      </main>
    );
  }

  return (
    <>
      <div style={styles.bar}>
        <span>
          Signed in as{" "}
          <strong>
            {auth.user?.profile?.email ||
              auth.user?.profile?.sub}
          </strong>
        </span>

        <button style={styles.button} onClick={logout}>
          Logout
        </button>
      </div>

      <App key={auth.user?.profile?.sub || "user"} />
    </>
  );
}
