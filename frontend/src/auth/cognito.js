
const region = import.meta.env.VITE_COGNITO_REGION;
const userPoolId =
  import.meta.env.VITE_COGNITO_USER_POOL_ID;

const clientId =
  import.meta.env.VITE_COGNITO_CLIENT_ID;

const cognitoDomain =
  import.meta.env.VITE_COGNITO_DOMAIN;

const redirectUri =
  import.meta.env.VITE_COGNITO_REDIRECT_URI;

const authority =
  `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;

export const cognitoConfig = {
  authority,
  client_id: clientId,
  redirect_uri: redirectUri,

  response_type: "code",
  scope: "openid email profile",

  automaticSilentRenew: false,

  onSigninCallback: () => {
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );
  }
};

export function cognitoLogoutUrl() {
  const params = new URLSearchParams({
    client_id: clientId,
    logout_uri: redirectUri
  });

  return `${cognitoDomain}/logout?${params.toString()}`;
}
