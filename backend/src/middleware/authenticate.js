
import "dotenv/config";
import { CognitoJwtVerifier } from "aws-jwt-verify";

const userPoolId = process.env.COGNITO_USER_POOL_ID;
const clientId = process.env.COGNITO_CLIENT_ID;

if (!userPoolId || !clientId) {
  throw new Error(
    "COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID are required. Check backend/.env"
  );
}

const verifier = CognitoJwtVerifier.create({
  userPoolId,
  tokenUse: "access",
  clientId
});

// Verify Cognito access tokens for protected API routes.
export async function authenticate(req, res, next) {
  const authorization = req.headers.authorization;

  if (
    typeof authorization !== "string" ||
    !/^Bearer \S+$/i.test(authorization)
  ) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  const token = authorization.replace(/^Bearer\s+/i, "");

  try {
    const payload = await verifier.verify(token);

    if (!payload.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token"
      });
    }

    req.auth = {
      sub: payload.sub,
      username: payload.username || null,
      scope: payload.scope || ""
    };

    return next();
  } catch (error) {
    console.error(
      "Cognito token verification failed:",
      error.name
    );

    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token"
    });
  }
}
