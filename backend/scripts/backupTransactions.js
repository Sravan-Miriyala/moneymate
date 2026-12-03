import fs from "node:fs";
import { getTransactions } from "../src/services/transactionService.js";

async function backup() {
  try {
    const transactions = await getTransactions();

    fs.mkdirSync("./backups", { recursive: true });

    fs.writeFileSync(
      "./backups/transactions-backup.json",
      JSON.stringify(transactions, null, 2)
    );

    console.log("Backup completed!");
    console.log("Transactions backed up:", transactions.length);
  } catch (error) {
    console.error("Backup failed:", error);
    process.exitCode = 1;
  }
}

backup();