
import {
  getBudgets,
  upsertBudget,
  deleteBudget
} from "../services/budgetService.js";

const ALLOWED_CATEGORIES = [
  "Food",
  "Bills",
  "Shopping",
  "Transport",
  "Health",
  "Entertainment",
  "Education",
  "Travel",
  "Other"
];

function validMonth(month) {
  if (
    typeof month !== "string" ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
  ) {
    return false;
  }

  const year = Number(month.slice(0, 4));

  return year >= 2000 && year <= 2100;
}

function validCategory(category) {
  return (
    typeof category === "string" &&
    ALLOWED_CATEGORIES.includes(category)
  );
}

function validBudgetAmount(body) {
  return (
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body) &&
    Number.isSafeInteger(body.limitPaise) &&
    body.limitPaise > 0
  );
}

export async function listBudgets(req, res, next) {
  try {
    const { month } = req.query;

    if (!validMonth(month)) {
      return res.status(400).json({
        success: false,
        message: "Month must be a valid YYYY-MM value"
      });
    }

    const budgets = await getBudgets(
      req.auth.sub,
      month
    );

    return res.status(200).json({
      success: true,
      count: budgets.length,
      data: budgets
    });
  } catch (error) {
    next(error);
  }
}

export async function saveBudget(req, res, next) {
  try {
    const { month, category } = req.params;

    if (!validMonth(month)) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget month"
      });
    }

    if (!validCategory(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget category"
      });
    }

    if (!validBudgetAmount(req.body)) {
      return res.status(400).json({
        success: false,
        message: "limitPaise must be a positive integer"
      });
    }

    const budget = await upsertBudget(
      req.auth.sub,
      month,
      category,
      req.body.limitPaise
    );

    return res.status(200).json({
      success: true,
      message: "Budget saved in DynamoDB",
      data: budget
    });
  } catch (error) {
    next(error);
  }
}

export async function removeBudget(req, res, next) {
  try {
    const { month, category } = req.params;

    if (!validMonth(month)) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget month"
      });
    }

    if (!validCategory(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget category"
      });
    }

    try {
      await deleteBudget(
        req.auth.sub,
        month,
        category
      );
    } catch (error) {
      if (error.name === "ConditionalCheckFailedException") {
        return res.status(404).json({
          success: false,
          message: "Budget not found"
        });
      }

      throw error;
    }

    return res.status(200).json({
      success: true,
      message: "Budget deleted"
    });
  } catch (error) {
    next(error);
  }
}
