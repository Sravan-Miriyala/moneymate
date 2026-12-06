
import serverless from "serverless-http";

import app from "./app.js";

// Convert API Gateway requests into Express requests.
export const handler = serverless(app);
