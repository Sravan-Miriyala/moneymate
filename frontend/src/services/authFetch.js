// Keep the current Cognito access token in memory, never in a URL.
let accessToken = null;

export function setAccessToken(value) {
  accessToken = typeof value === "string" && value ? value : null;
}

export async function authFetch(input, options = {}) {
  if (!accessToken) {
    throw new Error("Authentication required. Please sign in again.");
  }

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${accessToken}`);

  return fetch(input, { ...options, headers });
}
