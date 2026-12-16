import {
  createGoal,
  getGoals,
  updateGoal,
  deleteGoal,
  addToGoal
} from "../services/goalService.js";

function validGoalName(name) {
  return typeof name === "string" && name.trim().length > 0 && name.trim().length <= 100;
}

function validTargetAmount(amountPaise) {
  return Number.isSafeInteger(amountPaise) && amountPaise > 0;
}

function validCurrentAmount(amountPaise) {
  return Number.isSafeInteger(amountPaise) && amountPaise >= 0;
}

export async function listGoals(req, res) {
  const goals = await getGoals(req.auth.sub);
  return res.status(200).json({ success: true, count: goals.length, data: goals });
}

export async function createGoalHandler(req, res) {
  const { name, targetAmountPaise, currentAmountPaise, targetDate, category } = req.body;

  if (!validGoalName(name)) {
    return res.status(400).json({ success: false, message: "Name must be 1 to 100 characters" });
  }
  if (!validTargetAmount(targetAmountPaise)) {
    return res.status(400).json({ success: false, message: "targetAmountPaise must be a positive integer" });
  }
  if (currentAmountPaise !== undefined && !validCurrentAmount(currentAmountPaise)) {
    return res.status(400).json({ success: false, message: "currentAmountPaise must be a non-negative integer" });
  }

  const goal = await createGoal(req.auth.sub, { name, targetAmountPaise, currentAmountPaise, targetDate, category });
  return res.status(201).json({ success: true, message: "Goal created", data: goal });
}

export async function saveGoal(req, res) {
  const { goalKey } = req.params;
  const { name, targetAmountPaise, currentAmountPaise, targetDate, category } = req.body;

  if (!validGoalName(name)) {
    return res.status(400).json({ success: false, message: "Name must be 1 to 100 characters" });
  }
  if (!validTargetAmount(targetAmountPaise)) {
    return res.status(400).json({ success: false, message: "targetAmountPaise must be a positive integer" });
  }
  if (currentAmountPaise !== undefined && !validCurrentAmount(currentAmountPaise)) {
    return res.status(400).json({ success: false, message: "currentAmountPaise must be a non-negative integer" });
  }

  try {
    const goal = await updateGoal(req.auth.sub, goalKey, { name, targetAmountPaise, currentAmountPaise, targetDate, category });
    return res.status(200).json({ success: true, message: "Goal updated", data: goal });
  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return res.status(404).json({ success: false, message: "Goal not found" });
    }
    throw error;
  }
}

export async function removeGoal(req, res) {
  const { goalKey } = req.params;
  try {
    await deleteGoal(req.auth.sub, goalKey);
    return res.status(200).json({ success: true, message: "Goal deleted" });
  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return res.status(404).json({ success: false, message: "Goal not found" });
    }
    throw error;
  }
}

export async function contributeToGoal(req, res) {
  const { goalKey } = req.params;
  const { amountPaise } = req.body;

  if (!validCurrentAmount(amountPaise)) {
    return res.status(400).json({ success: false, message: "amountPaise must be a non-negative integer" });
  }

  try {
    const goal = await addToGoal(req.auth.sub, goalKey, amountPaise);
    return res.status(200).json({ success: true, message: "Contribution added", data: goal });
  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return res.status(404).json({ success: false, message: "Goal not found" });
    }
    throw error;
  }
}