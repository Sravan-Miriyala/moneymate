
import { Router } from "express";

import {
  addTransaction,
  listTransactions,
  editTransaction,
  removeTransaction
} from "../controllers/transactionController.js";

const router = Router();

// GET /api/transactions
router.get("/", listTransactions);

// POST /api/transactions
router.post("/", addTransaction);

// PATCH /api/transactions/:transactionKey
router.patch("/:transactionKey", editTransaction);

// DELETE /api/transactions/:transactionKey
router.delete("/:transactionKey", removeTransaction);

export default router;
