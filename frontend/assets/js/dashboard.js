
// ==========================================
// FINTRACK - DASHBOARD
// Flask + MySQL Integration
// ==========================================
const DASHBOARD_API = "https://fintrack-x7eu.onrender.com/api";


// ==========================================
// 1. FORMAT CURRENCY
// ==========================================

function formatCurrency(amount) {

    const currency =
        localStorage.getItem("fintrack_currency") || "INR";

    try {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: currency,
            minimumFractionDigits: 2
        }).format(Number(amount) || 0);

    } catch (error) {

        console.error("Currency formatting error:", error);

        return `₹${(Number(amount) || 0).toFixed(2)}`;

    }
}


// ==========================================
// 2. API REQUEST
// ==========================================

async function dashboardRequest(url) {

    const response = await fetch(url, {
        method: "GET",
        credentials: "include"
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {

        window.location.replace("login.html");

        throw new Error("Please log in again.");
    }

    if (!response.ok) {

        throw new Error(
            data.message || "Unable to load dashboard data."
        );
    }

    return data;
}


// ==========================================
// 3. DISPLAY ERROR
// ==========================================

function displayDashboardError(elementId, message) {

    const container = document.getElementById(elementId);

    if (!container) return;

    container.className = "empty-state compact-empty";

    container.textContent = message;
}


// ==========================================
// 4. LOAD USER INFORMATION
// ==========================================

async function loadDashboardUser() {

    try {

        const data = await dashboardRequest(
            `${DASHBOARD_API}/auth/me`
        );

        const welcomeMessage =
            document.getElementById("welcomeMessage");

        if (welcomeMessage && data.user) {

            welcomeMessage.textContent =
                `Welcome back, ${data.user.full_name}! Here's your financial overview.`;

        }

    } catch (error) {

        console.error("User information:", error);

    }
}


// ==========================================
// 5. LOAD FINANCIAL SUMMARY
// ==========================================

async function loadFinancialSummary() {

    try {

        const data = await dashboardRequest(
            `${DASHBOARD_API}/transactions/summary`
        );

        const incomeElement =
            document.getElementById("totalIncome");

        const expenseElement =
            document.getElementById("totalExpenses");

        const balanceElement =
            document.getElementById("totalBalance");


        if (incomeElement) {

            incomeElement.textContent =
                formatCurrency(data.total_income);

        }

        if (expenseElement) {

            expenseElement.textContent =
                formatCurrency(data.total_expenses);

        }

        if (balanceElement) {

            balanceElement.textContent =
                formatCurrency(data.net_balance);

        }

    } catch (error) {

        console.error("Financial summary:", error);

    }
}


// ==========================================
// 6. LOAD TRANSACTIONS
// ==========================================

async function loadDashboardTransactions() {

    try {

        const data = await dashboardRequest(
            `${DASHBOARD_API}/transactions`
        );

        const transactions = Array.isArray(data.transactions)
            ? data.transactions
            : [];

        displayRecentTransactions(transactions);

        displaySpendingOverview(transactions);

    } catch (error) {

        console.error("Transactions:", error);

        displayDashboardError(
            "recentTransactions",
            "Unable to load recent transactions."
        );

        displayDashboardError(
            "spendingOverview",
            "Unable to load spending overview."
        );

    }
}


// ==========================================
// 7. DISPLAY RECENT TRANSACTIONS
// ==========================================

function displayRecentTransactions(transactions) {

    const container =
        document.getElementById("recentTransactions");

    if (!container) return;

    container.innerHTML = "";

    if (transactions.length === 0) {

        container.className =
            "empty-state transaction-empty";

        container.innerHTML = `
            <div class="empty-icon">⇄</div>
            <h3>No transactions found</h3>
            <p>Your transactions will appear here once you add them.</p>
            <a href="transactions.html" class="btn btn-primary">
                Add Your First Transaction
            </a>
        `;

        return;
    }

    container.className = "recent-transactions-list";


    // Sort newest transactions first

    const recentTransactions = [...transactions]
        .sort((a, b) => {

            const dateA = new Date(
                `${a.transaction_date || "1970-01-01"}T00:00:00`
            ).getTime();

            const dateB = new Date(
                `${b.transaction_date || "1970-01-01"}T00:00:00`
            ).getTime();

            return dateB - dateA;

        })
        .slice(0, 5);


    recentTransactions.forEach(transaction => {

        const item = document.createElement("div");

        item.className = "recent-transaction-item";


        // Transaction details

        const details = document.createElement("div");

        details.className = "transaction-details";


        const title = document.createElement("h4");

        title.textContent =
            transaction.title || "Untitled";


        const category = document.createElement("p");

        category.textContent =
            `${transaction.category || "Other"} • ${transaction.transaction_date || "Date unavailable"}`;


        details.appendChild(title);

        details.appendChild(category);


        // Transaction amount

        const amount = document.createElement("span");

        const isIncome =
            transaction.transaction_type === "income";

        amount.className = isIncome
            ? "transaction-income"
            : "transaction-expense";

        amount.textContent =
            `${isIncome ? "+" : "-"}${formatCurrency(transaction.amount)}`;


        item.appendChild(details);

        item.appendChild(amount);

        container.appendChild(item);

    });

}


// ==========================================
// 8. DISPLAY MONTHLY SPENDING
// ==========================================

function displaySpendingOverview(transactions) {

    const container =
        document.getElementById("spendingOverview");

    if (!container) return;

    container.innerHTML = "";


    const now = new Date();

    const currentMonth = now.getMonth();

    const currentYear = now.getFullYear();


    // Get current month's expenses

    const monthlyExpenses = transactions.filter(transaction => {

        if (transaction.transaction_type !== "expense") {
            return false;
        }

        if (!transaction.transaction_date) {
            return false;
        }

        const date = new Date(
            `${transaction.transaction_date}T00:00:00`
        );

        return (
            !isNaN(date.getTime()) &&
            date.getMonth() === currentMonth &&
            date.getFullYear() === currentYear
        );

    });


    // Empty state

    if (monthlyExpenses.length === 0) {

        container.className = "empty-state compact-empty";

        container.innerHTML = `
            <div class="empty-icon">▥</div>
            <h3>No spending data yet</h3>
            <p>Add your first expense to see your spending trends.</p>
            <a href="transactions.html" class="text-link">
                Add an expense →
            </a>
        `;

        return;
    }


    // Calculate category totals

    const categoryTotals = {};

    monthlyExpenses.forEach(transaction => {

        const category =
            transaction.category || "Other";

        categoryTotals[category] =
            (categoryTotals[category] || 0) +
            (Number(transaction.amount) || 0);

    });


    const categories = Object.entries(categoryTotals);

    const highestAmount = Math.max(
        ...categories.map(item => item[1])
    );


    container.className = "spending-overview-list";


    // Display spending categories

    categories.forEach(([category, amount]) => {

        const row = document.createElement("div");

        row.className = "spending-category";


        const label = document.createElement("div");

        label.className = "spending-category-label";


        const name = document.createElement("span");

        name.textContent = category;


        const value = document.createElement("span");

        value.textContent = formatCurrency(amount);


        label.appendChild(name);

        label.appendChild(value);


        // Progress bar

        const progress = document.createElement("div");

        progress.className = "spending-progress";


        const bar = document.createElement("div");

        bar.className = "spending-progress-bar";

        bar.style.width = highestAmount > 0
            ? `${(amount / highestAmount) * 100}%`
            : "0%";


        progress.appendChild(bar);


        row.appendChild(label);

        row.appendChild(progress);

        container.appendChild(row);

    });

}


// ==========================================
// 9. LOAD BUDGETS
// ==========================================

async function loadDashboardBudgets() {

    try {

        const now = new Date();

        const month =
            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;


        const data = await dashboardRequest(
            `${DASHBOARD_API}/budgets?month=${month}`
        );


        const budgets = Array.isArray(data.budgets)
            ? data.budgets
            : [];


        const activeBudgets =
            document.getElementById("activeBudgets");


        if (activeBudgets) {

            activeBudgets.textContent = budgets.length;

        }


        displayBudgetOverview(budgets);

    } catch (error) {

        console.error("Budgets:", error);

        displayDashboardError(
            "budgetOverview",
            "Unable to load budget overview."
        );

    }

}


// ==========================================
// 10. DISPLAY BUDGET OVERVIEW
// ==========================================

function displayBudgetOverview(budgets) {

    const container =
        document.getElementById("budgetOverview");

    if (!container) return;

    container.innerHTML = "";


    // Empty state

    if (budgets.length === 0) {

        container.className = "empty-state compact-empty";

        container.innerHTML = `
            <div class="empty-icon">◷</div>
            <h3>No budgets yet</h3>
            <p>Create a budget to manage your spending.</p>
            <a href="budgets.html" class="text-link">
                Create budget →
            </a>
        `;

        return;
    }


    container.className = "dashboard-budget-list";


    budgets.forEach(budget => {

        const item = document.createElement("div");

        item.className = "dashboard-budget-item";


        // Budget heading

        const heading = document.createElement("div");

        heading.className = "dashboard-budget-heading";


        const category = document.createElement("span");

        category.textContent =
            budget.category || "Other";


        const amount = document.createElement("span");


        const spent = Number(
            budget.spent_amount ?? budget.spent ?? 0
        );

        const budgetAmount = Number(budget.amount) || 0;


        amount.textContent =
            `${formatCurrency(spent)} / ${formatCurrency(budgetAmount)}`;


        heading.appendChild(category);

        heading.appendChild(amount);


        // Budget progress

        const progress = document.createElement("div");

        progress.className = "spending-progress";


        const bar = document.createElement("div");

        bar.className = "spending-progress-bar";


        const percentage = budgetAmount > 0
            ? (spent / budgetAmount) * 100
            : 0;


        bar.style.width =
            `${Math.min(Math.max(percentage, 0), 100)}%`;


        progress.appendChild(bar);


        item.appendChild(heading);

        item.appendChild(progress);

        container.appendChild(item);

    });

}


// ==========================================
// 11. INITIALIZE DASHBOARD
// ==========================================

async function initializeDashboard() {

    await Promise.all([

        loadDashboardUser(),

        loadFinancialSummary(),

        loadDashboardTransactions(),

        loadDashboardBudgets()

    ]);

}


document.addEventListener(
    "DOMContentLoaded",
    initializeDashboard
);


// ==========================================
// END OF FINTRACK DASHBOARD
// ==========================================