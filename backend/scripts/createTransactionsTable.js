
import dynamoDB from "../src/config/dynamodb.js";

import {
  CreateTableCommand,
  DescribeTableCommand
} from "@aws-sdk/client-dynamodb";

const tableName = "MoneyMateTransactions";

async function createTransactionsTable() {
  try {
    const command = new CreateTableCommand({
      TableName: tableName,

      AttributeDefinitions: [
        {
          AttributeName: "userId",
          AttributeType: "S"
        },
        {
          AttributeName: "transactionKey",
          AttributeType: "S"
        }
      ],

      KeySchema: [
        {
          AttributeName: "userId",
          KeyType: "HASH"
        },
        {
          AttributeName: "transactionKey",
          KeyType: "RANGE"
        }
      ],

      BillingMode: "PAY_PER_REQUEST"
    });

    const result = await dynamoDB.send(command);

    console.log("Table creation requested!");
    console.log("Table:", result.TableDescription.TableName);
    console.log("Status:", result.TableDescription.TableStatus);

  } catch (error) {
    if (error.name === "ResourceInUseException") {
      console.log("Table already exists!");

      const result = await dynamoDB.send(
        new DescribeTableCommand({
          TableName: tableName
        })
      );

      console.log("Table status:", result.Table.TableStatus);
      return;
    }

    console.error("Error creating table:", error);
    process.exitCode = 1;
  }
}

createTransactionsTable();
