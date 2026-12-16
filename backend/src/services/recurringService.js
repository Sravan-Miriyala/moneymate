import {
  DynamoDBDocumentClient,
  QueryCommand
} from "@aws-sdk/lib-dynamodb";

import dynamoDB from "../config/dynamodb.js";

const db = DynamoDBDocumentClient.from(dynamoDB);

const TABLE_NAME =
  process.env.TRANSACTIONS_TABLE || "MoneyMateTransactions";

/**
 * Recurrence rule types
 * - "none": one-time transaction
 * - "weekly": repeats every week on the same day-of-week
 * - "monthly": repeats every month on the same day-of-month
 * - "yearly": repeats every year on the same month-day
 */
export function parseRecurrenceRule(recurrence) {
  if (!recurrence || recurrence === "none" || !recurrence.type) {
    return { type: "none", frequency: 1 };
  }

  const { type, interval = 1 } = recurrence;
  return { type, frequency: interval || 1 };
}

/**
 * Check if a transaction date matches a recurrence rule
 * for a given target date (e.g., end of current month)
 */
export function doesDateMatchRecurrence(transactionDateStr, recurrence, targetDate) {
  const rule = parseRecurrenceRule(recurrence);
  if (rule.type === "none") {
    return false;
  }

  const txDate = new Date(`${transactionDateStr}T00:00:00Z`);
  const target = targetDate ? new Date(targetDate) : new Date();

  if (rule.type === "monthly") {
    // Same day of month, every `frequency` months
    const dayMatch = txDate.getDate() === target.getDate();
    const monthMatch =
      (target.getMonth() - txDate.getMonth()) % (rule.frequency || 1) === 0;
    return dayMatch && monthMatch;
  }

  if (rule.type === "weekly") {
    // Same day of week, every `frequency` weeks
    const txDay = txDate.getDay();
    const targetDay = target.getDay();
    const weeksDiff = Math.floor(
      (target.getTime() - txDate.getTime()) / (7 * 24 * 60 * 60 * 1000)
    );
    const weekMatch = weeksDiff % (rule.frequency || 1) === 0;
    return txDay === targetDay && weekMatch;
  }

  if (rule.type === "yearly") {
    // Same month-day every year
    const monthMatch = txDate.getMonth() === target.getMonth();
    const dayMatch = txDate.getDate() === target.getDate();
    return monthMatch && dayMatch;
  }

  return false;
}

/**
 * Get all recurring transactions that should appear for a given month
 * This queries the DynamoDB table and filters for recurring transactions
 * that match the target month
 */
export async function getRecurringTransactionsForMonth(userId, month) {
  const recurring = [];

  // Query all transactions for the user
  const transactions = await getTransactions(userId);

  for (const tx of transactions) {
    if (!tx.recurrence) continue;

    // Check if this transaction's date matches the recurrence for the target month
    // We consider it recurring if it matches the day pattern for the given month
    const targetDate = `${month}-01`; // First of target month

    if (doesDateMatchRecurrence(tx.date, tx.recurrence, targetDate)) {
      recurring.push(tx);
    }
  }

  return recurring;
}

/**
 * Get the next occurrence date for a recurring transaction
 * Returns the date of the next occurrence after now, or null if no more occurrences
 */
export function getNextOccurrenceDate(transactionDateStr, recurrence) {
  const rule = parseRecurrenceRule(recurrence);
  if (rule.type === "none") {
    return null;
  }

  const txDate = new Date(`${transactionDateStr}T00:00:00Z`);
  const now = new Date();

  let nextDate = new Date(txDate);

  // If recurrence is monthly/weekly/yearly, find the next occurrence after now
  let monthsPassed = 0;
  let weeksPassed = 0;
  let yearsPassed = 0;

  if (rule.type === "monthly") {
    // Start from the transaction date, add frequency months until we pass now
    while (nextDate <= now) {
      nextDate = new Date(
        nextDate.getFullYear(),
        nextDate.getMonth() + (rule.frequency || 1),
        nextDate.getDate()
      );
      monthsPassed++;
      if (monthsPassed > 12 * 5) break; // Safety limit
    }
  } else if (rule.type === "weekly") {
    while (nextDate <= now) {
      nextDate = new Date(
        nextDate.getFullYear(),
        nextDate.getMonth(),
        nextDate.getDate() + 7 * (rule.frequency || 1)
      );
      weeksPassed++;
      if (weeksPassed > 52 * 5) break; // Safety limit
    }
  } else if (rule.type === "yearly") {
    while (nextDate <= now) {
      nextDate = new Date(
        nextDate.getFullYear() + (rule.frequency || 1),
        nextDate.getMonth(),
        nextDate.getDate()
      );
      yearsPassed++;
      if (yearsPassed > 5) break; // Safety limit
    }
  }

  // If we went past now, return nextDate; otherwise return null
  return nextDate > now ? nextDate : null;
}