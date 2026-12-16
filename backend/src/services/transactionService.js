
import { randomUUID } from "node:crypto";

import {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
  UpdateCommand,
  DeleteCommand
} from "@aws-sdk/lib-dynamodb";

import dynamoDB from "../config/dynamodb.js";

const db = DynamoDBDocumentClient.from(dynamoDB);

const TABLE_NAME =
  process.env.TRANSACTIONS_TABLE || "MoneyMateTransactions";

function toTransaction(item) {
  return {
    id: item.transactionKey,
    userId: item.userId,
    transactionKey: item.transactionKey,
    description: item.description,
    category: item.category,
    type: item.type,
    amountPaise: item.amountPaise,
    date: item.date,
    createdAt: item.createdAt,
    recurrence: item.recurrence,
    ...(item.updatedAt
      ? { updatedAt: item.updatedAt }
      : {})
  };
}

// Create transaction for authenticated user
export async function createTransaction(userId, input) {
  const createdAt = new Date().toISOString();

  const item = {
    userId,
    transactionKey: `TXN#${createdAt}#${randomUUID()}`,
    description: input.description.trim(),
    category: input.category.trim(),
    type: input.type,
    amountPaise: input.amountPaise,
    date: input.date,
    recurrence: input.recurrence || null,
    notes: input.notes?.trim() || "",
    createdAt
  };

  await db.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item,
      ConditionExpression:
        "attribute_not_exists(userId) AND attribute_not_exists(transactionKey)"
    })
  );

  return toTransaction(item);
}

// Retrieve only the authenticated user's transactions
export async function getTransactions(userId) {
  const transactions = [];
  let lastKey;

  do {
    const result = await db.send(
      new QueryCommand({
        TableName: TABLE_NAME,

        KeyConditionExpression: "userId = :userId",

        ExpressionAttributeValues: {
          ":userId": userId
        },

        ScanIndexForward: false,
        ExclusiveStartKey: lastKey
      })
    );

    transactions.push(...(result.Items || []));
    lastKey = result.LastEvaluatedKey;
  } while (lastKey);

  return transactions.map(toTransaction);
}

// Edit an existing transaction owned by the user
export async function updateTransaction(
  userId,
  transactionKey,
  input
) {
  const updatedAt = new Date().toISOString();

  const result = await db.send(
    new UpdateCommand({
      TableName: TABLE_NAME,

      Key: {
        userId,
        transactionKey
      },

      UpdateExpression:
        "SET #description = :description, " +
        "#category = :category, " +
        "#type = :type, " +
        "#amountPaise = :amountPaise, " +
        "#date = :date, " +
        "#updatedAt = :updatedAt",

      ExpressionAttributeNames: {
        "#description": "description",
        "#category": "category",
        "#type": "type",
        "#amountPaise": "amountPaise",
        "#date": "date",
        "#updatedAt": "updatedAt"
      },

      ExpressionAttributeValues: {
        ":description": input.description.trim(),
        ":category": input.category.trim(),
        ":type": input.type,
        ":amountPaise": input.amountPaise,
        ":date": input.date,
        ":updatedAt": updatedAt
      },

      ConditionExpression:
        "attribute_exists(userId) AND attribute_exists(transactionKey)",

      ReturnValues: "ALL_NEW"
    })
  );

  return toTransaction(result.Attributes);
}

// Delete a transaction owned by the user
export async function deleteTransaction(
  userId,
  transactionKey
) {
  await db.send(
    new DeleteCommand({
      TableName: TABLE_NAME,

      Key: {
        userId,
        transactionKey
      },

      ConditionExpression:
        "attribute_exists(userId) AND attribute_exists(transactionKey)"
    })
  );
}

// Calculate user's dashboard totals
export async function getDashboardSummary(userId) {
  const transactions = await getTransactions(userId);

  let totalIncomePaise = 0;
  let totalExpensesPaise = 0;
  let monthlyIncomePaise = 0;
  let monthlyExpensesPaise = 0;

  const currentMonth = new Date().toISOString().slice(0, 7);

  for (const transaction of transactions) {
    const isCurrentMonth =
      transaction.date.slice(0, 7) === currentMonth;

    if (transaction.type === "income") {
      totalIncomePaise += transaction.amountPaise;

      if (isCurrentMonth) {
        monthlyIncomePaise += transaction.amountPaise;
      }
    } else if (transaction.type === "expense") {
      totalExpensesPaise += transaction.amountPaise;

      if (isCurrentMonth) {
        monthlyExpensesPaise += transaction.amountPaise;
      }
    }
  }

  const totals = [
    totalIncomePaise,
    totalExpensesPaise,
    monthlyIncomePaise,
    monthlyExpensesPaise
  ];

  if (totals.some((value) => !Number.isSafeInteger(value))) {
    throw new Error(
      "Financial totals exceed the supported range"
    );
  }

  return {
    totalIncomePaise,
    totalExpensesPaise,
    balancePaise:
      totalIncomePaise - totalExpensesPaise,
    monthlySavingsPaise:
      monthlyIncomePaise - monthlyExpensesPaise,
    recentTransactions: transactions.slice(0, 10)
  };
}
