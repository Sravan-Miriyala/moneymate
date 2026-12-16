
import {
  createTransaction,
  getTransactions,
  updateTransaction,
  deleteTransaction,
  getDashboardSummary
} from "../services/transactionService.js";

function validDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function validateTransaction(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return "Transaction data must be a JSON object";
  }

  if (
    typeof body.description !== "string" ||
    body.description.trim().length < 1 ||
    body.description.trim().length > 200
  ) {
    return "Description must contain 1 to 200 characters";
  }

  if (
    typeof body.category !== "string" ||
    body.category.trim().length < 1 ||
    body.category.trim().length > 80
  ) {
    return "Category must contain 1 to 80 characters";
  }

  if (!["income", "expense"].includes(body.type)) {
    return "Type must be income or expense";
  }

  if (
    !Number.isSafeInteger(body.amountPaise) ||
    body.amountPaise <= 0
  ) {
    return "Amount must be a positive integer in paise";
  }

  if (!validDate(body.date)) {
    return "Date must be a valid YYYY-MM-DD date";
  }

  return null;
}

function validTransactionKey(transactionKey) {
  return (
    typeof transactionKey === "string" &&
    /^TXN#\d{4}-\d{2}-\d{2}T.+#.+$/.test(transactionKey)
  );
}

export async function addTransaction(req, res) {
  const validationError = validateTransaction(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError
    });
  }

  const transaction = await createTransaction(
    req.auth.sub,
    {
      ...req.body,
      recurrence: req.body.recurrence || null
    }
  );

  return res.status(201).json({
    success: true,
    message: "Transaction created successfully",
    data: transaction
  });
}

export async function listTransactions(req, res) {
  const transactions = await getTransactions(req.auth.sub);

  return res.status(200).json({
    success: true,
    count: transactions.length,
    data: transactions
  });
}

export async function editTransaction(req, res) {
  const { transactionKey } = req.params;

  if (!validTransactionKey(transactionKey)) {
    return res.status(400).json({
      success: false,
      message: "Invalid transaction key"
    });
  }

  const validationError = validateTransaction(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError
    });
  }

  try {
    const transaction = await updateTransaction(
      req.auth.sub,
      transactionKey,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Transaction updated successfully",
      data: transaction
    });
  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return res.status(404).json({
        success: false,
        message: "Transaction not found"
      });
    }

    throw error;
  }
}

export async function removeTransaction(req, res) {
  const { transactionKey } = req.params;

  if (!validTransactionKey(transactionKey)) {
    return res.status(400).json({
      success: false,
      message: "Invalid transaction key"
    });
  }

  try {
    await deleteTransaction(
      req.auth.sub,
      transactionKey
    );
  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return res.status(404).json({
        success: false,
        message: "Transaction not found"
      });
    }

    throw error;
  }

  return res.status(200).json({
    success: true,
    message: "Transaction deleted successfully"
  });
}

export async function dashboardSummary(req, res) {
  const summary = await getDashboardSummary(req.auth.sub);

  return res.status(200).json({
    success: true,
    data: summary
  });
}
