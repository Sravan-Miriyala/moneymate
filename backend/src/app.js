
import express from "express";
import cors from "cors";

import transactionRoutes from "./routes/transactionRoutes.js";
import budgetRoutes from "./routes/budgetRoutes.js";
import goalRoutes from "./routes/goalRoutes.js";

import {
  dashboardSummary
} from "./controllers/transactionController.js";

import {
  authenticate
} from "./middleware/authenticate.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "100kb" }));

// Public health endpoint
app.get("/api/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "MoneyMate backend is running!",
    timestamp: new Date().toISOString()
  });
});

// All financial API routes require Cognito authentication.
app.use("/api", authenticate);

// Protected Transactions API
app.use("/api/transactions", transactionRoutes);

// Protected Budgets API
app.use("/api/budgets", budgetRoutes);

// Protected Goals API
app.use("/api/goals", goalRoutes);

// Protected Dashboard API
app.get("/api/dashboard/summary", dashboardSummary);

// Unknown endpoint
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

// Centralized error handling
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

  return res.status(500).json({
    success: false,
    message: "An internal server error occurred"
  });
});

export default app;
