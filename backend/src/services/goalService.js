import {
  DynamoDBDocumentClient,
  QueryCommand,
  UpdateCommand,
  DeleteCommand,
  PutCommand
} from "@aws-sdk/lib-dynamodb";

import dynamoDB from "../config/dynamodb.js";

const TABLE_NAME = process.env.GOALS_TABLE || "MoneyMateGoals";

function toGoal(item) {
  return {
    id: item.goalKey,
    goalKey: item.goalKey,
    userId: item.userId,
    name: item.name,
    targetAmountPaise: item.targetAmountPaise,
    currentAmountPaise: item.currentAmountPaise || 0,
    targetDate: item.targetDate,
    category: item.category,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt
  };
}

export async function createGoal(userId, input) {
  const now = new Date().toISOString();
  const goalKey = `GOAL#${input.name.replace(/\s+/g, "#")}#${now}`;

  const item = {
    userId,
    goalKey,
    name: input.name.trim(),
    targetAmountPaise: input.targetAmountPaise,
    currentAmountPaise: input.currentAmountPaise || 0,
    targetDate: input.targetDate || null,
    category: input.category || "Savings",
    createdAt: now,
    updatedAt: now
  };

  await db.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item,
      ConditionExpression: "attribute_not_exists(userId) AND attribute_not_exists(goalKey)"
    })
  );

  return toGoal(item);
}

export async function getGoals(userId) {
  const goals = [];
  let lastKey;

  do {
    const result = await db.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: "userId = :userId",
        ExpressionAttributeValues: { ":userId": userId },
        ExclusiveStartKey: lastKey
      })
    );

    goals.push(...(result.Items || []));
    lastKey = result.LastEvaluatedKey;
  } while (lastKey);

  return goals.map(toGoal);
}

export async function updateGoal(userId, goalKey, input) {
  const now = new Date().toISOString();
  const updates = [];
  const attrNames = {};
  const attrValues = {};

  if (input.name !== undefined) {
    updates.push("#name = :name");
    attrNames["#name"] = "name";
    attrValues[":name"] = input.name.trim();
  }
  if (input.targetAmountPaise !== undefined) {
    updates.push("#targetAmountPaise = :targetAmountPaise");
    attrNames["#targetAmountPaise"] = "targetAmountPaise";
    attrValues[":targetAmountPaise"] = input.targetAmountPaise;
  }
  if (input.currentAmountPaise !== undefined) {
    updates.push("#currentAmountPaise = :currentAmountPaise");
    attrNames["#currentAmountPaise"] = "currentAmountPaise";
    attrValues[":currentAmountPaise"] = input.currentAmountPaise;
  }
  if (input.targetDate !== undefined) {
    updates.push("#targetDate = :targetDate");
    attrNames["#targetDate"] = "targetDate";
    attrValues[":targetDate"] = input.targetDate || null;
  }
  if (input.category !== undefined) {
    updates.push("#category = :category");
    attrNames["#category"] = "category";
    attrValues[":category"] = input.category;
  }

  updates.push("#updatedAt = :updatedAt");
  attrNames["#updatedAt"] = "updatedAt";
  attrValues[":updatedAt"] = now;

  const result = await db.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { userId, goalKey },
      UpdateExpression: "SET " + updates.join(", "),
      ExpressionAttributeNames: attrNames,
      ExpressionAttributeValues: attrValues,
      ConditionExpression: "attribute_exists(userId) AND attribute_exists(goalKey)",
      ReturnValues: "ALL_NEW"
    })
  );

  return toGoal(result.Attributes);
}

export async function deleteGoal(userId, goalKey) {
  await db.send(
    new DeleteCommand({
      TableName: TABLE_NAME,
      Key: { userId, goalKey },
      ConditionExpression: "attribute_exists(userId) AND attribute_exists(goalKey)"
    })
  );
}

export async function addToGoal(userId, goalKey, amountPaise) {
  const now = new Date().toISOString();
  const result = await db.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { userId, goalKey },
      UpdateExpression: "SET #currentAmountPaise = #currentAmountPaise + :amount, #updatedAt = :updatedAt",
      ExpressionAttributeNames: {
        "#currentAmountPaise": "currentAmountPaise",
        "#updatedAt": "updatedAt"
      },
      ExpressionAttributeValues: {
        ":amount": amountPaise,
        ":updatedAt": now
      },
      ConditionExpression: "attribute_exists(userId) AND attribute_exists(goalKey)",
      ReturnValues: "ALL_NEW"
    })
  );

  return toGoal(result.Attributes);
}