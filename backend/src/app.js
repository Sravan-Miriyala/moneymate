
import express from "express";
import cors from "cors";

import transactionRoutes from "./routes/transactionRoutes.js";
import budgetRoutes from "./routes/budgetRoutes.js";

import {
  dashboardSummary
} from "./controllers/transactionController.js";

const app = express();

// ============================================
// Middleware
// ============================================

app.use(cors());

app.use(express.json({ limit: "100kb" }));

// ============================================
// Health Check
// GET /api/health
// ============================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MoneyMate backend is running!",
    timestamp: new Date().toISOString()
  });
});

// ============================================
// Transaction APIs
// ============================================

app.use("/api/transactions", transactionRoutes);

// ============================================
// Budget APIs
// ============================================

app.use("/api/budgets", budgetRoutes);

// ============================================
// Dashboard Summary
// ============================================

app.get("/api/dashboard/summary", dashboardSummary);

// ============================================
// Unknown API Endpoint
// ============================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

// ============================================
// Centralized Error Handler
// ============================================

app.use((err, req, res, next) => {
  console.error("MoneyMate API error:", err);

  if (
    err.status === 400 &&
    err.type === "entity.parse.failed"
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body"
    });
  }

  res.status(500).json({
    success: false,
    message: "An internal server error occurred"
  });
});

export default app;
