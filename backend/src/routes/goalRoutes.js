import { Router } from "express";

import {
  listGoals,
  createGoalHandler,
  saveGoal,
  removeGoal,
  contributeToGoal
} from "../controllers/goalController.js";

const router = Router();

// GET /api/goals
router.get("/", listGoals);

// POST /api/goals
router.post("/", createGoalHandler);

// PUT /api/goals/:goalKey
router.put("/:goalKey", saveGoal);

// DELETE /api/goals/:goalKey
router.delete("/:goalKey", removeGoal);

// POST /api/goals/:goalKey/contribute
router.post("/:goalKey/contribute", contributeToGoal);

export default router;