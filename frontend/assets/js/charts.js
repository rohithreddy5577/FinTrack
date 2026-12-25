// ========================================
// FINTRACK - ANALYTICS MODULE
// Flask + MySQL Integration
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "https://fintrack-x7eu.onrender.com/api/transactions";

    // HTML Elements
    const periodFilter = document.getElementById("analyticsPeriod");

    const incomeElement = document.getElementById("analyticsIncome");
    const expenseElement = document.getElementById("analyticsExpenses");
    const savingsElement = document.getElementById("analyticsSavings");
    const savingsRateElement = document.getElementById("analyticsSavingsRate");

    const incomeExpenseCanvas = document.getElementById("incomeExpenseChart");
    const categoryCanvas = document.getElementById("categoryChart");

    const analyticsEmptyState = document.getElementById("analyticsEmptyState");
    const categoryEmptyState = document.getElementById("categoryEmptyState");

    let transactions = [];

    let incomeExpenseChart = null;
    let categoryChart = null;

    // ========================================
    // CURRENCY FORMAT
    // ========================================

    function formatCurrency(amount) {

        const currency = localStorage.getItem("fintrack_currency") || "INR";

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: currency,
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    }

    // ========================================
    // LOAD TRANSACTIONS
    // ========================================

    async function loadTransactions() {

        try {

            const response = await fetch(API_URL, {
                method: "GET",
                credentials: "include"
            });

            const data = await response.json().catch(() => ({}));

            if (response.status === 401) {

                window.location.href = "login.html";

                return;
            }

            if (!response.ok) {

                throw new Error(
                    data.message || "Unable to load transactions."
                );
            }

            transactions = data.transactions || [];

            loadAnalytics();

        } catch (error) {

            console.error("Analytics loading error:", error);

            destroyCharts();

            if (analyticsEmptyState) {
                analyticsEmptyState.hidden = false;
                analyticsEmptyState.textContent =
                    "Unable to load analytics. Please refresh the page.";
            }

            if (categoryEmptyState) {
                categoryEmptyState.hidden = true;
            }

            if (incomeExpenseCanvas?.parentElement) {
                incomeExpenseCanvas.parentElement.style.display = "none";
            }

            if (categoryCanvas?.parentElement) {
                categoryCanvas.parentElement.style.display = "none";
            }
        }
    }

    // ========================================
    // DATE FORMAT
    // ========================================

    function formatDate(date) {

        const year = date.getFullYear();

        const month = String(date.getMonth() + 1).padStart(2, "0");

        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    // ========================================
    // FILTER TRANSACTIONS BY PERIOD
    // ========================================

    function getFilteredTransactions() {

        if (!periodFilter) {
            return transactions;
        }

        const period = periodFilter.value;

        if (period === "all") {
            return transactions;
        }

        const today = new Date();

        const startDate = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        if (period === "3months") {

            startDate.setMonth(today.getMonth() - 2);

        } else if (period === "6months") {

            startDate.setMonth(today.getMonth() - 5);

        } else if (period === "year") {

            startDate.setMonth(0);
            startDate.setDate(1);
        }

        const start = formatDate(startDate);
        const end = formatDate(today);

        return transactions.filter(transaction => {

            return transaction.transaction_date >= start &&
                transaction.transaction_date <= end;

        });
    }

    // ========================================
    // CALCULATE SUMMARY
    // ========================================

    function calculateSummary(filteredTransactions) {

        let income = 0;
        let expenses = 0;

        filteredTransactions.forEach(transaction => {

            const amount = Number(transaction.amount) || 0;

            if (transaction.transaction_type === "income") {
                income += amount;
            }

            if (transaction.transaction_type === "expense") {
                expenses += amount;
            }
        });

        const savings = income - expenses;

        const savingsRate = income > 0
            ? (savings / income) * 100
            : 0;

        return {
            income,
            expenses,
            savings,
            savingsRate
        };
    }

    // ========================================
    // UPDATE SUMMARY CARDS
    // ========================================

    function updateSummary(filteredTransactions) {

        const summary = calculateSummary(filteredTransactions);

        if (incomeElement) {
            incomeElement.textContent =
                formatCurrency(summary.income);
        }

        if (expenseElement) {
            expenseElement.textContent =
                formatCurrency(summary.expenses);
        }

        if (savingsElement) {
            savingsElement.textContent =
                formatCurrency(summary.savings);
        }

        if (savingsRateElement) {
            savingsRateElement.textContent =
                summary.savingsRate.toFixed(1) + "%";
        }
    }

    // ========================================
    // EMPTY STATES
    // ========================================

    function updateEmptyStates(filteredTransactions) {

        const hasTransactions = filteredTransactions.length > 0;

        const hasExpenses = filteredTransactions.some(
            transaction =>
                transaction.transaction_type === "expense"
        );

        if (incomeExpenseCanvas?.parentElement) {

            incomeExpenseCanvas.parentElement.style.display =
                hasTransactions ? "block" : "none";
        }

        if (analyticsEmptyState) {

            analyticsEmptyState.hidden = hasTransactions;

            analyticsEmptyState.textContent =
                "No transactions available for this period.";
        }

        if (categoryCanvas?.parentElement) {

            categoryCanvas.parentElement.style.display =
                hasExpenses ? "block" : "none";
        }

        if (categoryEmptyState) {

            categoryEmptyState.hidden = hasExpenses;
        }
    }

    // ========================================
    // MONTHLY CHART DATA
    // ========================================

    function getMonthlyData(filteredTransactions) {

        const monthlyData = {};

        filteredTransactions.forEach(transaction => {

            const date = new Date(
                transaction.transaction_date + "T00:00:00"
            );

            const monthKey =
                `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

            const monthLabel = date.toLocaleString("en-IN", {
                month: "short",
                year: "numeric"
            });

            if (!monthlyData[monthKey]) {

                monthlyData[monthKey] = {
                    label: monthLabel,
                    income: 0,
                    expense: 0
                };
            }

            const amount = Number(transaction.amount) || 0;

            if (transaction.transaction_type === "income") {
                monthlyData[monthKey].income += amount;
            }

            if (transaction.transaction_type === "expense") {
                monthlyData[monthKey].expense += amount;
            }
        });

        return Object.entries(monthlyData)
            .sort((a, b) => a[0].localeCompare(b[0]));
    }

    // ========================================
    // DESTROY OLD CHARTS
    // ========================================

    function destroyCharts() {

        if (incomeExpenseChart) {
            incomeExpenseChart.destroy();
            incomeExpenseChart = null;
        }

        if (categoryChart) {
            categoryChart.destroy();
            categoryChart = null;
        }
    }

    // ========================================
    // INCOME VS EXPENSE CHART
    // ========================================

    function createIncomeExpenseChart(filteredTransactions) {

        if (!incomeExpenseCanvas || typeof Chart === "undefined") {
            return;
        }

        const monthlyData = getMonthlyData(filteredTransactions);

        const labels = monthlyData.map(item => item[1].label);

        const incomeData = monthlyData.map(
            item => item[1].income
        );

        const expenseData = monthlyData.map(
            item => item[1].expense
        );

        incomeExpenseChart = new Chart(incomeExpenseCanvas, {

            type: "bar",

            data: {
                labels: labels,

                datasets: [
                    {
                        label: "Income",
                        data: incomeData,
                        backgroundColor: "#42d6a4",
                        borderRadius: 6
                    },
                    {
                        label: "Expenses",
                        data: expenseData,
                        backgroundColor: "#ff7777",
                        borderRadius: 6
                    }
                ]
            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                plugins: {

                    legend: {
                        position: "top"
                    },

                    tooltip: {
                        callbacks: {
                            label: context =>
                                context.dataset.label + ": " +
                                formatCurrency(context.raw)
                        }
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    // ========================================
    // EXPENSE CATEGORY CHART
    // ========================================

    function createCategoryChart(filteredTransactions) {

        if (!categoryCanvas || typeof Chart === "undefined") {
            return;
        }

        const categoryTotals = {};

        filteredTransactions.forEach(transaction => {

            if (transaction.transaction_type === "expense") {

                const category = transaction.category || "Other";

                categoryTotals[category] =
                    (categoryTotals[category] || 0) +
                    Number(transaction.amount);
            }
        });

        const categories = Object.keys(categoryTotals);

        const amounts = Object.values(categoryTotals);

        if (categories.length === 0) {
            return;
        }

        categoryChart = new Chart(categoryCanvas, {

            type: "doughnut",

            data: {

                labels: categories,

                datasets: [{
                    data: amounts,

                    backgroundColor: [
                        "#55baff",
                        "#42d6a4",
                        "#ff7777",
                        "#f7c66a",
                        "#a78bfa",
                        "#fb923c",
                        "#38bdf8"
                    ],

                    borderWidth: 0
                }]
            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                plugins: {

                    legend: {
                        position: "bottom"
                    },

                    tooltip: {
                        callbacks: {
                            label: context =>
                                context.label + ": " +
                                formatCurrency(context.raw)
                        }
                    }
                }
            }
        });
    }

    // ========================================
    // MAIN ANALYTICS FUNCTION
    // ========================================

    function loadAnalytics() {

        const filteredTransactions = getFilteredTransactions();

        destroyCharts();

        updateSummary(filteredTransactions);

        updateEmptyStates(filteredTransactions);

        if (filteredTransactions.length > 0) {
            createIncomeExpenseChart(filteredTransactions);
        }

        const hasExpenses = filteredTransactions.some(
            transaction =>
                transaction.transaction_type === "expense"
        );

        if (hasExpenses) {
            createCategoryChart(filteredTransactions);
        }
    }

    // ========================================
    // PERIOD FILTER
    // ========================================

    periodFilter?.addEventListener("change", loadAnalytics);

    // ========================================
    // INITIALIZE
    // ========================================

    loadTransactions();

});