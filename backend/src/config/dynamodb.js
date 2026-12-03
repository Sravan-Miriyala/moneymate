
import "dotenv/config";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

const isLocal = Boolean(process.env.DYNAMODB_ENDPOINT);

const dynamoDB = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",

  ...(isLocal && {
    endpoint: process.env.DYNAMODB_ENDPOINT,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
    }
  })
});

export default dynamoDB;
