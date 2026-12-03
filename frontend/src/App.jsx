import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";
// This frontend uses only endpoints already implemented in MoneyMate.
// Change VITE_API_BASE_URL in frontend/.env when you move the API to AWS.
const API = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/\/$/, "");
const USER_ID = "demo-user-001"; // Display only: backend currently selects this user.
const TYPES = ["all", "income", "expense"];
const EXPENSE_CATEGORIES = ["Food", "Bills", "Shopping", "Transport", "Health", "Entertainment", "Education", "Travel", "Other"];
const INCOME_CATEGORIES = ["Salary", "Freelance", "Business", "Investment", "Gift", "Other"];
const money = (paise = 0) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);
const isoToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const monthKey = (date) => date.slice(0, 7);
const prettyDate = (date) => { const d = new Date(`${date}T00:00:00Z`); return Number.isNaN(d.valueOf()) ? date : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(d); };
const validDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T00:00:00Z")) && new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
const amountToPaise = (raw) => {
    const value = raw.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(value))
        return null;
    const [rupees, fraction = ""] = value.split(".");
    const result = Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
    return Number.isSafeInteger(result) && result > 0 ? result : null;
};
const safeCSV = (value) => {
    let text = String(value ?? "").replace(/\0/g, "");
    if (/^[\s]*[=+\-@]/.test(text))
        text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
};
async function apiRequest(path, options) {
    const response = await fetch(`${API}${path}`, { ...options, headers: { "Content-Type": "application/json", ...(options?.headers || {}) } });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.success)
        throw new Error(result?.message || `Request failed (${response.status})`);
    return result;
}
const icons = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    arrows: <><path d="M7 7h14m-5-5 5 5-5 5M17 17H3m5-5-5 5 5 5"/></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-8M22 20v-13"/></>,
    wallet: <><rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 9V5a2 2 0 0 1 2-2h14v3M16 14h5"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
    trash: <><path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 10v7M14 10v7"/></>,
    edit: <><path d="M12 20h9"/><path d="M16 4a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4L16 4Z"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></>,
    refresh: <><path d="M21 7v5h-5M3 17v-5h5"/><path d="M20 12a8 8 0 0 0-14-5L3 12m18 0-3 5a8 8 0 0 1-14 0"/></>,
    close: <path d="M5 5l14 14M19 5 5 19"/>,
    up: <path d="m4 16 8-8 8 8M12 8v12"/>,
    down: <path d="m4 8 8 8 8-8M12 4v12"/>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></>,
    check: <path d="m4 12 5 5L20 6"/>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
};
function Icon({ name, size = 19 }) { return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[name] || icons.grid}</svg>; }
function TransactionForm({ onClose, onSaved, transaction = null }) {
    const editing = transaction !== null;
    const [form, setForm] = useState(() => transaction ? {
        description: transaction.description,
        amount: (transaction.amountPaise / 100).toFixed(2),
        type: transaction.type,
        category: transaction.category,
        date: transaction.date
    } : { description: "", amount: "", type: "expense", category: "Food", date: isoToday() });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const categories = form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const change = (field, value) => setForm((previous) => ({ ...previous, [field]: value }));
    async function submit(event) {
        event.preventDefault();
        setError("");
        const amountPaise = amountToPaise(form.amount);
        if (!form.description.trim() || form.description.trim().length > 200)
            return setError("Description must contain 1 to 200 characters.");
        if (!amountPaise)
            return setError("Enter a positive amount with no more than two decimal places.");
        if (!validDate(form.date))
            return setError("Please enter a valid transaction date.");
        setSaving(true);
        try {
            const key = transaction?.transactionKey || transaction?.id;
            await apiRequest(
                editing ? `/api/transactions/${encodeURIComponent(key)}` : "/api/transactions",
                {
                    method: editing ? "PATCH" : "POST",
                    body: JSON.stringify({
                        description: form.description.trim(),
                        category: form.category,
                        type: form.type,
                        amountPaise,
                        date: form.date
                    })
                }
            );
            await onSaved();
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setSaving(false);
        }
    }
    return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving)
        onClose(); }}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="transaction-form-heading">
      <div className="modal-heading"><div><span className="eyebrow">{editing ? "UPDATE MONEY MOVEMENT" : "NEW MONEY MOVEMENT"}</span><h2 id="transaction-form-heading">{editing ? "Edit transaction" : "Add transaction"}</h2><p>{editing ? "Update this transaction in DynamoDB." : "Track income and expenses as they happen."}</p></div><button className="icon-button" onClick={onClose} disabled={saving} aria-label="Close form"><Icon name="close"/></button></div>
      <form onSubmit={submit}>
        <div className="type-switch" role="group" aria-label="Transaction type"><button type="button" className={form.type === "expense" ? "selected" : ""} onClick={() => setForm((p) => ({ ...p, type: "expense", category: "Food" }))}>Expense</button><button type="button" className={form.type === "income" ? "selected" : ""} onClick={() => setForm((p) => ({ ...p, type: "income", category: "Salary" }))}>Income</button></div>
        <div className="form-grid"><label className="full">Description<input autoFocus required maxLength={200} placeholder="e.g. Groceries, Salary" value={form.description} onChange={(e) => change("description", e.target.value)}/></label><label>Amount (₹)<input required inputMode="decimal" placeholder="500.00" value={form.amount} onChange={(e) => change("amount", e.target.value)}/></label><label>Category<select value={form.category} onChange={(e) => change("category", e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label><label className="full">Transaction date<input type="date" required value={form.date} onChange={(e) => change("date", e.target.value)}/></label></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions"><button type="button" className="btn secondary" onClick={onClose} disabled={saving}>Cancel</button><button className="btn primary" type="submit" disabled={saving}><Icon name="check" size={16}/>{saving ? "Saving..." : editing ? "Save changes" : "Save transaction"}</button></div>
      </form>
    </section>
  </div>;
}
function Metric({ label, value, icon, tone = "", detail }) {
    return <article className={`metric ${tone}`}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon name={icon}/></span></div><strong>{money(value)}</strong><small>{detail}</small></article>;
}
function BarChart({ transactions, selectedMonth }) {
    const months = Array.from({ length: 6 }, (_, i) => {
        const [year, month] = selectedMonth.split("-").map(Number);
        const d = new Date(Date.UTC(year, month - 1 - (5 - i), 1));
        const key = d.toISOString().slice(0, 7);
        const income = transactions.filter((t) => monthKey(t.date) === key && t.type === "income").reduce((s, t) => s + t.amountPaise, 0);
        const expense = transactions.filter((t) => monthKey(t.date) === key && t.type === "expense").reduce((s, t) => s + t.amountPaise, 0);
        return { key, label: d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }), income, expense };
    });
    const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
    return <div className="chart-area" role="img" aria-label="Income and expenses by month for the last six months"><div className="bar-grid">{months.map((m) => <div className="month-column" key={m.key} title={`${m.key}: income ${money(m.income)}, expenses ${money(m.expense)}`}><div className="bar-pair"><div className="bar income-bar" style={{ height: `${(m.income / max) * 100}%` }}/><div className="bar expense-bar" style={{ height: `${(m.expense / max) * 100}%` }}/></div><span>{m.label}</span></div>)}</div><div className="legend"><span><i className="dot income-dot"/>Income</span><span><i className="dot expense-dot"/>Expenses</span></div></div>;
}
function SpendingList({ transactions }) {
    const expenses = transactions.filter((t) => t.type === "expense");
    const total = expenses.reduce((s, t) => s + t.amountPaise, 0);
    const categories = Object.entries(expenses.reduce((map, t) => ({ ...map, [t.category]: (map[t.category] || 0) + t.amountPaise }), {})).sort((a, b) => b[1] - a[1]);
    return total ? <div className="spending-list">{categories.slice(0, 6).map(([category, amount], i) => <div className="spending-item" key={category}><div className="spending-head"><span><i className="dot" style={{ background: ["#177d65", "#5884cf", "#d29c54", "#aa87ce", "#e07878", "#57a3a5"][i] }}/>{category}</span><strong>{money(amount)}</strong></div><div className="progress-track"><div style={{ width: `${(amount / total) * 100}%`, background: ["#177d65", "#5884cf", "#d29c54", "#aa87ce", "#e07878", "#57a3a5"][i] }}/></div><small>{((amount / total) * 100).toFixed(1)}% of selected month's expenses</small></div>)}</div> : <Empty text="No expenses for this month yet."/>;
}
function Empty({ text }) { return <div className="empty"><Icon name="wallet" size={30}/><strong>Nothing to show yet</strong><p>{text}</p></div>; }
function TransactionsTable({ transactions, onDelete, onEdit, deleting }) {
    if (!transactions.length)
        return <Empty text="Try another filter, or add your first transaction."/>;
    return <div className="table-scroll"><table><thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Type</th><th className="align-right">Amount</th><th className="align-right">Action</th></tr></thead><tbody>{transactions.map((t) => <tr key={t.transactionKey || t.id}><td><div className="transaction-name"><span className={`transaction-glyph ${t.type}`}><Icon name={t.type === "income" ? "down" : "up"} size={16}/></span><strong>{t.description}</strong></div></td><td>{t.category}</td><td>{prettyDate(t.date)}</td><td><span className={`pill ${t.type}`}>{t.type}</span></td><td className={`align-right amount ${t.type}`}>{t.type === "income" ? "+" : "−"}{money(t.amountPaise)}</td><td className="align-right"><button className="edit-button" type="button" title="Edit transaction" aria-label={`Edit ${t.description}`} disabled={Boolean(deleting)} onClick={() => onEdit(t)}><Icon name="edit" size={16}/></button><button className="delete-button" type="button" title="Delete transaction" aria-label={`Delete ${t.description}`} disabled={deleting === (t.transactionKey || t.id)} onClick={() => onDelete(t)}><Icon name="trash" size={16}/></button></td></tr>)}</tbody></table></div>;
}
function downloadCSV(items) {
    const rows = [["Date", "Description", "Category", "Type", "Amount INR"], ...items.map((t) => [t.date, t.description, t.category, t.type, `${Math.trunc(t.amountPaise / 100)}.${String(t.amountPaise % 100).padStart(2, "0")}`])];
    const csv = "\ufeff" + rows.map((row) => row.map(safeCSV).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "moneymate-transactions.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function readBudgets() {
    try {
        const value = JSON.parse(localStorage.getItem("moneymate-budgets-v1") || "{}");
        return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    }
    catch {
        return {};
    }
}
export default function App() {
    const [page, setPage] = useState("dashboard");
    const [dashboard, setDashboard] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [toast, setToast] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);
    const [deleting, setDeleting] = useState("");
    const [search, setSearch] = useState("");
    const [type, setType] = useState("all");
    const [sort, setSort] = useState("newest");
    const [selectedMonth, setSelectedMonth] = useState(isoToday().slice(0, 7));
    const [budgets, setBudgets] = useState(readBudgets);
    const [budgetCategory, setBudgetCategory] = useState("Food");
    const [budgetAmount, setBudgetAmount] = useState("");
    const [budgetError, setBudgetError] = useState("");
    const [mobileMenu, setMobileMenu] = useState(false);
    const load = useCallback(async (initial = false) => {
        if (initial)
            setLoading(true);
        else
            setRefreshing(true);
        setError("");
        try {
            const [summary, list] = await Promise.all([apiRequest("/api/dashboard/summary"), apiRequest("/api/transactions")]);
            if (!Array.isArray(list.data) || !summary.data || !Array.isArray(summary.data.recentTransactions))
                throw new Error("Unexpected response from MoneyMate API");
            setDashboard(summary.data);
            setTransactions(list.data);
        }
        catch (err) {
            setError(err.message || "Unable to load MoneyMate data");
        }
        finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);
    useEffect(() => { load(true); }, [load]);
    const notify = (text) => { setToast(text); };
    useEffect(() => { if (!toast)
        return; const id = setTimeout(() => setToast(""), 4000); return () => clearTimeout(id); }, [toast]);
    const monthTransactions = useMemo(() => transactions.filter((t) => t.date?.startsWith(selectedMonth)), [transactions, selectedMonth]);
    const monthIncome = monthTransactions.filter((t) => t.type === "income").reduce((n, t) => n + t.amountPaise, 0);
    const monthExpense = monthTransactions.filter((t) => t.type === "expense").reduce((n, t) => n + t.amountPaise, 0);
    const filtered = useMemo(() => transactions.filter((t) => (type === "all" || t.type === type) && `${t.description} ${t.category} ${t.date}`.toLocaleLowerCase().includes(search.toLocaleLowerCase().trim())).sort((a, b) => sort === "amount" ? b.amountPaise - a.amountPaise : sort === "oldest" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)), [transactions, type, search, sort]);
    const thisMonthBudget = budgets[selectedMonth] || {};
    const currentExpenseByCategory = useMemo(() => monthTransactions.filter((t) => t.type === "expense").reduce((obj, t) => ({ ...obj, [t.category]: (obj[t.category] || 0) + t.amountPaise }), {}), [monthTransactions]);
    async function deleteTransaction(transaction) {
        const key = transaction.transactionKey || transaction.id;
        if (!window.confirm(`Permanently delete "${transaction.description}" (${money(transaction.amountPaise)})?`))
            return;
        setDeleting(key);
        try {
            await apiRequest(`/api/transactions/${encodeURIComponent(key)}`, { method: "DELETE" });
            await load();
            notify("Transaction deleted.");
        }
        catch (err) {
            notify(`Delete failed: ${err.message}`);
        }
        finally {
            setDeleting("");
        }
    }
    function setBudget(event) {
        event.preventDefault();
        setBudgetError("");
        const amount = amountToPaise(budgetAmount);
        if (!amount) {
            setBudgetError("Enter a positive budget amount, e.g. 5000 or 5000.00.");
            return;
        }
        const next = { ...budgets, [selectedMonth]: { ...thisMonthBudget, [budgetCategory]: amount } };
        try {
            localStorage.setItem("moneymate-budgets-v1", JSON.stringify(next));
            setBudgets(next);
            setBudgetAmount("");
            notify("Budget saved in this browser.");
        }
        catch {
            setBudgetError("Could not save in browser storage.");
        }
    }
    function removeBudget(category) {
        const nextMonth = { ...thisMonthBudget };
        delete nextMonth[category];
        const next = { ...budgets, [selectedMonth]: nextMonth };
        try {
            localStorage.setItem("moneymate-budgets-v1", JSON.stringify(next));
            setBudgets(next);
            notify("Budget removed.");
        }
        catch {
            setBudgetError("Could not update browser storage.");
        }
    }
    const navigation = [["dashboard", "Dashboard", "grid"], ["transactions", "Transactions", "arrows"], ["budgets", "Budgets", "wallet"], ["reports", "Reports", "chart"]];
    function navigate(target) { setPage(target); setMobileMenu(false); window.scrollTo({ top: 0, behavior: "smooth" }); }
    return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
      <div className="brand"><span className="brand-logo"><Icon name="chart" size={23}/></span><div><strong>MoneyMate</strong><small>Make room for more.</small></div></div>
      <div className="sidebar-section-label">YOUR WORKSPACE</div>
      <nav aria-label="Primary navigation">{navigation.map(([id, name, icon]) => <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => navigate(id)}><Icon name={icon}/><span>{name}</span></button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-message"><Icon name="wallet" size={26}/><strong>Small steps.<br />Big money clarity.</strong><p>Track, plan and understand your money in one place.</p></div><div className="profile"><span className="avatar">M</span><div><strong>Personal workspace</strong><small>INR · Local development</small></div></div></div>
    </aside>
    <div className="main-area"><header className="top-header"><button className="icon-button mobile-toggle" aria-label="Toggle navigation" onClick={() => setMobileMenu((v) => !v)}><Icon name="menu"/></button><span>My workspace <span className="slash">/</span> <strong>{navigation.find(([id]) => id === page)?.[1]}</strong></span><span className="environment-tag">LOCAL DEVELOPMENT</span></header>
      <main className="content"><div className="page-header"><div><div className="eyebrow">SMART MONEY MANAGEMENT</div><h1>{page === "dashboard" ? "Your money, at a glance." : page === "transactions" ? "All transactions" : page === "budgets" ? "Monthly budgets" : "Insights & reports"}</h1><p>{page === "dashboard" ? "Your financial picture, beautifully simplified." : page === "transactions" ? "Review, search, export and manage your money movements." : page === "budgets" ? "Set spending limits and see how you're doing." : "Understand your money across months and categories."}</p></div><div className="header-buttons"><button className="btn secondary" onClick={() => load()} disabled={refreshing || loading}><Icon name="refresh" size={17}/>{refreshing ? "Refreshing" : "Refresh"}</button><button className="btn primary" onClick={() => setShowForm(true)}><Icon name="plus" size={17}/>Add transaction</button></div></div>
      {error && <div className="alert" role="alert"><Icon name="info"/><div><strong>Could not refresh MoneyMate data.</strong><p>{error}. Check your backend terminal and DynamoDB connection.</p></div><button className="btn secondary" onClick={() => load()}>Retry</button></div>}
      {loading && !dashboard ? <div className="loading">Loading your MoneyMate workspace...</div> : <>
        {page === "dashboard" && <>
          <section className="metric-grid" aria-label="Financial summary"><Metric tone="featured" label="Available balance" value={dashboard?.balancePaise || 0} icon="wallet" detail="All recorded income minus expenses"/><Metric label="Total income" value={dashboard?.totalIncomePaise || 0} icon="down" detail="All-time recorded income"/><Metric label="Total expenses" value={dashboard?.totalExpensesPaise || 0} icon="up" detail="All-time recorded expenses"/><Metric label="Monthly savings" value={dashboard?.monthlySavingsPaise || 0} icon="chart" detail="Current-month net cash flow"/></section>
          <div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div><span className="eyebrow">OVERVIEW</span><h2>Cash flow trend</h2></div><span className="subtle">Last six months through {selectedMonth}</span></div><BarChart transactions={transactions} selectedMonth={selectedMonth}/></section><section className="panel month-card"><div className="panel-heading"><div><span className="eyebrow">MONTHLY SNAPSHOT</span><h2>Selected month</h2></div><Icon name="calendar"/></div><label className="inline-label">Choose month<input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}/></label><div className="month-totals"><div><span>Income</span><strong className="positive">{money(monthIncome)}</strong></div><div><span>Expenses</span><strong>{money(monthExpense)}</strong></div><div><span>Net savings</span><strong className={monthIncome - monthExpense < 0 ? "negative" : "positive"}>{money(monthIncome - monthExpense)}</strong></div></div></section></div>
          <section className="panel"><div className="panel-heading"><div><span className="eyebrow">ACTIVITY</span><h2>Latest transactions</h2></div><button className="text-action" onClick={() => navigate("transactions")}>View all →</button></div><TransactionsTable transactions={transactions.slice(0, 5)} onDelete={deleteTransaction} onEdit={setEditingTransaction} deleting={deleting}/></section>
        </>}
        {page === "transactions" && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">TRANSACTION HISTORY</span><h2>{filtered.length} transactions</h2></div><button className="btn secondary" disabled={!filtered.length} onClick={() => downloadCSV(filtered)}><Icon name="download" size={17}/>Export CSV</button></div><div className="filters"><label className="search"><Icon name="search" size={18}/><input aria-label="Search transactions" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search description, category or date..."/></label><select aria-label="Filter transaction type" value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((t) => <option key={t} value={t}>{t === "all" ? "All types" : t === "income" ? "Income" : "Expenses"}</option>)}</select><select aria-label="Sort transactions" value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest date</option><option value="oldest">Oldest date</option><option value="amount">Highest amount</option></select></div><TransactionsTable transactions={filtered} onDelete={deleteTransaction} onEdit={setEditingTransaction} deleting={deleting}/><div className="table-footer">Showing {filtered.length} of {transactions.length} transactions · Filters apply to CSV export</div></section>}
        {page === "budgets" && <><div className="info-banner"><Icon name="info"/><span>Budgets are stored in <strong>this browser only</strong> for now. Transactions are stored in DynamoDB; budgets are not yet backed up or synced across devices.</span></div><section className="panel"><div className="panel-heading"><div><span className="eyebrow">PLAN YOUR SPENDING</span><h2>Category budgets</h2></div><label className="inline-label">Month<input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}/></label></div><form className="budget-form" onSubmit={setBudget}><label>Category<select value={budgetCategory} onChange={(e) => setBudgetCategory(e.target.value)}>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label><label>Budget limit (₹)<input value={budgetAmount} onChange={(e) => setBudgetAmount(e.target.value)} inputMode="decimal" placeholder="e.g. 5000" required/></label><button className="btn primary" type="submit"><Icon name="plus" size={17}/>Save budget</button></form>{budgetError && <p className="form-error" role="alert">{budgetError}</p>}<div className="budgets-grid">{Object.entries(thisMonthBudget).length ? Object.entries(thisMonthBudget).map(([cat, limit]) => { const spent = currentExpenseByCategory[cat] || 0; const pct = Math.min(100, (spent / limit) * 100); return <div className="budget-card" key={cat}><div className="budget-top"><strong>{cat}</strong><button className="delete-button" aria-label={`Remove ${cat} budget`} onClick={() => removeBudget(cat)}><Icon name="trash" size={17}/></button></div><div className="budget-values"><strong>{money(spent)}</strong><span>of {money(limit)}</span></div><div className="progress-track"><div className={spent > limit ? "over-budget" : ""} style={{ width: `${pct}%` }}/></div><small className={spent > limit ? "negative" : ""}>{spent > limit ? `${money(spent - limit)} over budget` : `${money(limit - spent)} remaining`}</small></div>; }) : <Empty text="Add a category budget above to start tracking spending limits."/>}</div></section></>}
        {page === "reports" && <><div className="report-toolbar"><label className="inline-label">Report month<input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}/></label><span>Reports use all transactions returned by your local API.</span></div><section className="metric-grid report-metrics"><Metric label="Monthly income" value={monthIncome} icon="down" detail={selectedMonth}/><Metric label="Monthly expenses" value={monthExpense} icon="up" detail={selectedMonth}/><Metric label="Monthly net" value={monthIncome - monthExpense} icon="wallet" detail="Income minus expenses"/><article className="metric"><div className="metric-top"><span>Transactions</span><span className="metric-icon"><Icon name="arrows"/></span></div><strong>{monthTransactions.length}</strong><small>In selected month</small></article></section><div className="report-count">Transactions in selected month: <strong>{monthTransactions.length}</strong></div><div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div><span className="eyebrow">TREND</span><h2>Income vs expenses</h2></div></div><BarChart transactions={transactions} selectedMonth={selectedMonth}/></section><section className="panel"><div className="panel-heading"><div><span className="eyebrow">CATEGORY ANALYSIS</span><h2>Expense breakdown</h2></div></div><SpendingList transactions={monthTransactions}/></section></div></>}
      </>}
      <footer className="footer">MoneyMate · Local development · Display values in INR · Backend user: {USER_ID}</footer></main></div>
    {showForm && <TransactionForm onClose={() => setShowForm(false)} onSaved={async () => { setShowForm(false); await load(); notify("Transaction saved to DynamoDB."); }}/>}
    {editingTransaction && <TransactionForm key={editingTransaction.transactionKey || editingTransaction.id} transaction={editingTransaction} onClose={() => setEditingTransaction(null)} onSaved={async () => { setEditingTransaction(null); await load(); notify("Transaction updated in DynamoDB."); }}/>}
    {toast && <div className="toast" role="status">{toast}<button aria-label="Dismiss notification" onClick={() => setToast("")}><Icon name="close" size={15}/></button></div>}
  </div>;
}
