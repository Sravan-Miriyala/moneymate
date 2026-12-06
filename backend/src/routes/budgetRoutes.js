
import { Router } from "express";

import {
  listBudgets,
  saveBudget,
  removeBudget
} from "../controllers/budgetController.js";

const router = Router();

// ============================================
// GET BUDGETS
// GET /api/budgets?month=2026-12
// ============================================

router.get("/", listBudgets);

// ============================================
// CREATE OR UPDATE BUDGET
// PUT /api/budgets/2026-12/Food
// ============================================

router.put("/:month/:category", saveBudget);

// ============================================
// DELETE BUDGET
// DELETE /api/budgets/2026-12/Food
// ============================================

router.delete("/:month/:category", removeBudget);

export default router;
