import fs from "node:fs";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

import dynamoDB from "../src/config/dynamodb.js";

const db = DynamoDBDocumentClient.from(dynamoDB);

async function restore() {
  try {
    const transactions = JSON.parse(
      fs.readFileSync(
        "./backups/transactions-backup.json",
        "utf8"
      )
    );

    if (!Array.isArray(transactions)) {
      throw new Error("Invalid backup file");
    }

    for (const transaction of transactions) {
      await db.send(
        new PutCommand({
          TableName: "MoneyMateTransactions",
          Item: transaction
        })
      );
    }

    console.log("Restore completed!");
    console.log("Transactions restored:", transactions.length);
  } catch (error) {
    console.error("Restore failed:", error);
    process.exitCode = 1;
  }
}

restore();