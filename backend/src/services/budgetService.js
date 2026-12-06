
import {
  DynamoDBDocumentClient,
  QueryCommand,
  UpdateCommand,
  DeleteCommand
} from "@aws-sdk/lib-dynamodb";

import dynamoDB from "../config/dynamodb.js";

const db = DynamoDBDocumentClient.from(dynamoDB);

const TABLE_NAME =
  process.env.BUDGETS_TABLE || "MoneyMateBudgets";

// Temporary user until Amazon Cognito authentication
// is implemented.
const DEMO_USER_ID = "demo-user-001";

function makeBudgetKey(month, category) {
  return `BUDGET#${month}#${category}`;
}

function toBudget(item) {
  return {
    userId: item.userId,
    budgetKey: item.budgetKey,
    month: item.month,
    category: item.category,
    limitPaise: item.limitPaise,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt
  };
}

// ============================================
// GET BUDGETS
// Retrieve budgets for a selected month
// ============================================

export async function getBudgets(month) {
  const budgets = [];
  let lastKey;

  do {
    const result = await db.send(
      new QueryCommand({
        TableName: TABLE_NAME,

        KeyConditionExpression:
          "#userId = :userId AND begins_with(#budgetKey, :prefix)",

        ExpressionAttributeNames: {
          "#userId": "userId",
          "#budgetKey": "budgetKey"
        },

        ExpressionAttributeValues: {
          ":userId": DEMO_USER_ID,
          ":prefix": `BUDGET#${month}#`
        },

        ExclusiveStartKey: lastKey
      })
    );

    budgets.push(...(result.Items || []));
    lastKey = result.LastEvaluatedKey;
  } while (lastKey);

  return budgets.map(toBudget);
}

// ============================================
// CREATE OR UPDATE BUDGET
// Save one category budget for a month
// ============================================

export async function upsertBudget(
  month,
  category,
  limitPaise
) {
  const now = new Date().toISOString();

  const budgetKey = makeBudgetKey(month, category);

  const result = await db.send(
    new UpdateCommand({
      TableName: TABLE_NAME,

      Key: {
        userId: DEMO_USER_ID,
        budgetKey
      },

      UpdateExpression:
        "SET #month = :month, " +
        "#category = :category, " +
        "#limitPaise = :limitPaise, " +
        "#updatedAt = :updatedAt, " +
        "#createdAt = if_not_exists(#createdAt, :createdAt)",

      ExpressionAttributeNames: {
        "#month": "month",
        "#category": "category",
        "#limitPaise": "limitPaise",
        "#createdAt": "createdAt",
        "#updatedAt": "updatedAt"
      },

      ExpressionAttributeValues: {
        ":month": month,
        ":category": category,
        ":limitPaise": limitPaise,
        ":createdAt": now,
        ":updatedAt": now
      },

      ReturnValues: "ALL_NEW"
    })
  );

  return toBudget(result.Attributes);
}

// ============================================
// DELETE BUDGET
// Delete a selected category budget
// ============================================

export async function deleteBudget(month, category) {
  const budgetKey = makeBudgetKey(month, category);

  await db.send(
    new DeleteCommand({
      TableName: TABLE_NAME,

      Key: {
        userId: DEMO_USER_ID,
        budgetKey
      },

      ConditionExpression:
        "attribute_exists(userId) AND attribute_exists(budgetKey)"
    })
  );
}
