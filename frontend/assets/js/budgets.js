// ========================================
// FINTRACK - BUDGET MANAGEMENT
// Flask + MySQL Integration
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "https://fintrack-x7eu.onrender.com/api/budgets";

    // ========================================
    // HTML ELEMENTS
    // ========================================

    const showForm = document.getElementById("showBudgetForm");
    const emptyButton = document.getElementById("emptyBudgetButton");
    const closeForm = document.getElementById("closeBudgetForm");

    const formPanel = document.getElementById("budgetFormPanel");
    const budgetForm = document.getElementById("budgetForm");

    const categoryInput = document.getElementById("budgetCategory");
    const amountInput = document.getElementById("budgetAmount");
    const monthInput = document.getElementById("budgetMonth");
    const message = document.getElementById("budgetMessage");

    const budgetList = document.getElementById("budgetList");
    const emptyState = document.getElementById("budgetEmptyState");

    const totalBudget = document.getElementById("totalBudget");
    const totalSpent = document.getElementById("totalSpent");
    const remainingBudget = document.getElementById("remainingBudget");
    const activeBudgets = document.getElementById("activeBudgets");

    // ========================================
    // VARIABLES
    // ========================================

    let budgets = [];
    let messageTimer;

    const currentMonth = getCurrentMonth();

    if (monthInput) {
        monthInput.value = currentMonth;
    }

    // ========================================
    // CURRENT MONTH
    // ========================================

    function getCurrentMonth() {

        const today = new Date();

        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0");

        return `${year}-${month}`;
    }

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
    // HTML ESCAPING
    // ========================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // ========================================
    // DISPLAY MESSAGE
    // ========================================

    function showMessage(text, success = true) {

        if (!message) return;

        clearTimeout(messageTimer);

        message.textContent = text;

        message.style.color = success
            ? "#42d6a4"
            : "#ff7777";

        messageTimer = setTimeout(() => {
            message.textContent = "";
        }, 3000);
    }

    // ========================================
    // API REQUEST
    // ========================================

    async function apiRequest(url, options = {}) {

        const response = await fetch(url, {

            ...options,

            credentials: "include",

            headers: {
                ...(options.body ? {
                    "Content-Type": "application/json"
                } : {}),
                ...options.headers
            }
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {

            window.location.href = "login.html";

            throw new Error("Please log in again.");
        }

        if (!response.ok) {

            throw new Error(
                data.message || "Something went wrong."
            );
        }

        return data;
    }

    // ========================================
    // OPEN BUDGET FORM
    // ========================================

    function openBudgetForm() {

        if (!formPanel) return;

        formPanel.hidden = false;

        formPanel.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    showForm?.addEventListener("click", openBudgetForm);

    emptyButton?.addEventListener("click", openBudgetForm);

    // ========================================
    // CLOSE BUDGET FORM
    // ========================================

    closeForm?.addEventListener("click", () => {

        if (formPanel) {
            formPanel.hidden = true;
        }
    });

    // ========================================
    // UPDATE SUMMARY
    // ========================================

    function updateSummary() {

        const selectedBudgets = budgets.filter(
            budget => budget.month === currentMonth
        );

        const budgetTotal = selectedBudgets.reduce(
            (sum, budget) => sum + Number(budget.amount),
            0
        );

        const spentTotal = selectedBudgets.reduce(
            (sum, budget) => sum + Number(budget.spent_amount),
            0
        );

        const remaining = budgetTotal - spentTotal;

        if (totalBudget) {
            totalBudget.textContent = formatCurrency(budgetTotal);
        }

        if (totalSpent) {
            totalSpent.textContent = formatCurrency(spentTotal);
        }

        if (remainingBudget) {
            remainingBudget.textContent = formatCurrency(remaining);
        }

        if (activeBudgets) {
            activeBudgets.textContent = selectedBudgets.length;
        }
    }

    // ========================================
    // DISPLAY BUDGETS
    // ========================================

    function displayBudgets() {

        if (!budgetList) return;

        budgetList.innerHTML = "";

        if (budgets.length === 0) {

            if (emptyState) {
                emptyState.hidden = false;
            }

            budgetList.hidden = true;

            return;
        }

        if (emptyState) {
            emptyState.hidden = true;
        }

        budgetList.hidden = false;

        budgets.forEach(budget => {

            const amount = Number(budget.amount);
            const spent = Number(budget.spent_amount);
            const remaining = amount - spent;

            const percentage = amount > 0
                ? (spent / amount) * 100
                : 0;

            const progress = Math.min(
                Math.max(percentage, 0),
                100
            );

            let progressClass = "";

            if (percentage >= 100) {
                progressClass = "exceeded";
            } else if (percentage >= 80) {
                progressClass = "warning";
            }

            const item = document.createElement("div");

            item.className = "budget-item";

            item.innerHTML = `

                <div class="budget-item-header">

                    <div>
                        <h4>${escapeHTML(budget.category)}</h4>
                        <span>${escapeHTML(budget.month)}</span>
                    </div>

                    <button
                        type="button"
                        class="delete-budget"
                        data-id="${Number(budget.id)}">
                        Delete
                    </button>

                </div>

                <div class="budget-progress">

                    <div
                        class="budget-progress-bar ${progressClass}"
                        style="width: ${progress}%">
                    </div>

                </div>

                <div class="budget-item-details">

                    <span>
                        Spent:
                        <strong>${formatCurrency(spent)}</strong>
                    </span>

                    <span>
                        Budget:
                        <strong>${formatCurrency(amount)}</strong>
                    </span>

                </div>

                <div class="budget-item-details">

                    <span>${percentage.toFixed(1)}% used</span>

                    <strong>
                        ${
                            remaining >= 0
                                ? formatCurrency(remaining) + " remaining"
                                : formatCurrency(Math.abs(remaining)) + " over budget"
                        }
                    </strong>

                </div>
            `;

            budgetList.appendChild(item);
        });
    }

    // ========================================
    // FETCH BUDGETS
    // ========================================

    async function loadBudgets() {

        try {

            const data = await apiRequest(API_URL);

            budgets = data.budgets || [];

            updateSummary();
            displayBudgets();

        } catch (error) {

            console.error("Budget loading error:", error);

            budgets = [];

            updateSummary();

            if (budgetList) {

                budgetList.innerHTML = `
                    <div class="table-empty">
                        Unable to load budgets. Please refresh the page.
                    </div>
                `;

                budgetList.hidden = false;
            }

            if (emptyState) {
                emptyState.hidden = true;
            }

            showMessage(
                error.message || "Unable to load budgets.",
                false
            );
        }
    }

    // ========================================
    // CREATE NEW BUDGET
    // ========================================

    budgetForm?.addEventListener("submit", async event => {

        event.preventDefault();

        const category = categoryInput.value.trim();
        const amountText = amountInput.value.trim();
        const amount = Number(amountText);
        const month = monthInput.value;

        if (!category || !month || !amountText) {

            showMessage("Please fill in all fields.", false);

            return;
        }

        if (category.length > 50) {

            showMessage(
                "Category cannot exceed 50 characters.",
                false
            );

            return;
        }

        if (!/^\d+(\.\d{1,2})?$/.test(amountText)) {

            showMessage(
                "Enter an amount with a maximum of two decimal places.",
                false
            );

            return;
        }

        if (!Number.isFinite(amount) || amount <= 0 || amount >= 10000000000) {

            showMessage("Enter a valid budget amount.", false);

            return;
        }

        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {

            showMessage("Select a valid month.", false);

            return;
        }

        const alreadyExists = budgets.some(budget =>

            budget.category.toLowerCase() === category.toLowerCase() &&
            budget.month === month

        );

        if (alreadyExists) {

            showMessage(
                "A budget for this category and month already exists.",
                false
            );

            return;
        }

        const submitButton = budgetForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Saving...";
        }

        try {

            const data = await apiRequest(API_URL, {

                method: "POST",

                body: JSON.stringify({
                    category,
                    amount,
                    month
                })
            });

            budgetForm.reset();

            if (monthInput) {
                monthInput.value = currentMonth;
            }

            if (formPanel) {
                formPanel.hidden = true;
            }

            showMessage(
                data.message || "Budget created successfully."
            );

            await loadBudgets();

        } catch (error) {

            console.error("Budget creation error:", error);

            showMessage(error.message, false);

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Save Budget";
            }
        }
    });

    // ========================================
    // DELETE BUDGET
    // ========================================

    budgetList?.addEventListener("click", async event => {

        const deleteButton = event.target.closest(".delete-budget");

        if (!deleteButton) return;

        const id = deleteButton.dataset.id;

        if (!confirm("Are you sure you want to delete this budget?")) {
            return;
        }

        deleteButton.disabled = true;
        deleteButton.textContent = "Deleting...";

        try {

            const data = await apiRequest(
                `${API_URL}/${id}`,
                {
                    method: "DELETE"
                }
            );

            showMessage(
                data.message || "Budget deleted successfully."
            );

            await loadBudgets();

        } catch (error) {

            console.error("Budget deletion error:", error);

            showMessage(error.message, false);

            deleteButton.disabled = false;
            deleteButton.textContent = "Delete";
        }
    });

    // ========================================
    // INITIALIZE
    // ========================================

    loadBudgets();

});