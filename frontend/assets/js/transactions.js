// ========================================
// FINTRACK - TRANSACTION MANAGEMENT
// Flask + MySQL API Integration
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    // ========================================
    // API CONFIGURATION
    // ========================================

   const API_URL = "https://fintrack-x7eu.onrender.com/api/transactions";


    // ========================================
    // HTML ELEMENTS
    // ========================================

    const formPanel = document.getElementById("transactionFormPanel");
    const showForm = document.getElementById("showTransactionForm");
    const closeForm = document.getElementById("closeTransactionForm");
    const transactionForm = document.getElementById("transactionForm");

    const transactionType = document.getElementById("transactionType");
    const transactionTitle = document.getElementById("transactionTitle");
    const transactionAmount = document.getElementById("transactionAmount");
    const transactionCategory = document.getElementById("transactionCategory");
    const transactionDate = document.getElementById("transactionDate");
    const paymentMethod = document.getElementById("paymentMethod");

    const transactionMessage = document.getElementById("transactionMessage");

    const transactionSearch = document.getElementById("transactionSearch");
    const typeFilter = document.getElementById("typeFilter");
    const categoryFilter = document.getElementById("categoryFilter");

    const transactionTableBody = document.getElementById("transactionTableBody");

    const totalTransactions = document.getElementById("totalTransactions");
    const totalIncome = document.getElementById("transactionTotalIncome");
    const totalExpenses = document.getElementById("transactionTotalExpenses");
    const netBalance = document.getElementById("transactionNetBalance");


    // ========================================
    // APPLICATION DATA
    // ========================================

    let transactions = [];
    let editingId = null;
    let messageTimeout;


    // ========================================
    // CURRENCY FORMATTER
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
    // PREVENT HTML INJECTION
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

        if (!transactionMessage) return;

        clearTimeout(messageTimeout);

        transactionMessage.textContent = text;

        transactionMessage.style.color =
            success ? "#42d6a4" : "#ff7777";

        messageTimeout = setTimeout(() => {
            transactionMessage.textContent = "";
        }, 3500);

    }


    // ========================================
    // API REQUEST HANDLER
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

            throw new Error("Session expired. Please log in again.");

        }


        if (!response.ok) {

            throw new Error(
                data.message || "Something went wrong."
            );

        }

        return data;

    }


    // ========================================
    // OPEN TRANSACTION FORM
    // ========================================

    if (showForm && formPanel && transactionForm) {

        showForm.addEventListener("click", () => {

            editingId = null;

            transactionForm.reset();

            const heading = formPanel.querySelector("h3");

            if (heading) {
                heading.textContent = "Add Transaction";
            }

            formPanel.hidden = false;

            formPanel.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        });

    }


    // ========================================
    // CLOSE TRANSACTION FORM
    // ========================================

    if (closeForm && formPanel && transactionForm) {

        closeForm.addEventListener("click", () => {

            formPanel.hidden = true;

            transactionForm.reset();

            editingId = null;

        });

    }


    // ========================================
    // RESET FORM
    // ========================================

    transactionForm?.addEventListener("reset", () => {

        editingId = null;

        if (formPanel) {

            const heading = formPanel.querySelector("h3");

            if (heading) {
                heading.textContent = "Add Transaction";
            }

        }

    });


    // ========================================
    // FETCH TRANSACTIONS FROM MYSQL
    // ========================================

    async function loadTransactions() {

        if (!transactionTableBody) return;

        transactionTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="table-empty">
                    Loading transactions...
                </td>
            </tr>
        `;

        try {

            const data = await apiRequest(API_URL);

            transactions = data.transactions || [];

            displayTransactions();

            await loadSummary();

        } catch (error) {

            console.error("Transaction loading error:", error);

            transactionTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="table-empty">
                        Unable to load transactions.
                        Please refresh the page.
                    </td>
                </tr>
            `;

            showMessage(error.message, false);

        }

    }


    // ========================================
    // FETCH SUMMARY FROM MYSQL
    // ========================================

    async function loadSummary() {

        try {

            const data = await apiRequest(`${API_URL}/summary`);

            if (totalTransactions) {
                totalTransactions.textContent =
                    data.total_transactions ?? 0;
            }

            if (totalIncome) {
                totalIncome.textContent =
                    formatCurrency(data.total_income);
            }

            if (totalExpenses) {
                totalExpenses.textContent =
                    formatCurrency(data.total_expenses);
            }

            if (netBalance) {
                netBalance.textContent =
                    formatCurrency(data.net_balance);
            }

        } catch (error) {

            console.error("Summary loading error:", error);

            showMessage("Unable to load transaction summary.", false);

        }

    }


    // ========================================
    // DISPLAY TRANSACTIONS
    // ========================================

    function displayTransactions() {

        if (!transactionTableBody) return;

        const searchText =
            transactionSearch?.value.trim().toLowerCase() || "";

        const selectedType =
            typeFilter?.value || "all";

        const selectedCategory =
            categoryFilter?.value || "all";


        const filteredTransactions = transactions.filter(item => {

            const title =
                String(item.title || "").toLowerCase();

            const category =
                String(item.category || "").toLowerCase();

            const matchesSearch =
                title.includes(searchText) ||
                category.includes(searchText);

            const matchesType =
                selectedType === "all" ||
                item.transaction_type === selectedType;

            const matchesCategory =
                selectedCategory === "all" ||
                item.category === selectedCategory;

            return matchesSearch &&
                   matchesType &&
                   matchesCategory;

        });


        transactionTableBody.innerHTML = "";


        if (filteredTransactions.length === 0) {

            transactionTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="table-empty">

                        <div class="empty-icon">⇄</div>

                        <strong>No transactions found</strong>

                        <p>
                            Add a transaction to see your financial activity.
                        </p>

                    </td>
                </tr>
            `;

            return;

        }


        filteredTransactions.forEach(item => {

            const row = document.createElement("tr");

            const amountColor =
                item.transaction_type === "income"
                    ? "#42d6a4"
                    : "#ff7777";

            const amountSign =
                item.transaction_type === "income"
                    ? "+"
                    : "-";


            row.innerHTML = `

                <td>
                    ${escapeHTML(item.title)}
                </td>

                <td>
                    ${escapeHTML(item.category)}
                </td>

                <td>
                    ${escapeHTML(item.transaction_date)}
                </td>

                <td>
                    ${escapeHTML(item.payment_method || "-")}
                </td>

                <td style="color:${amountColor}">
                    ${amountSign}${formatCurrency(item.amount)}
                </td>

                <td>
                    ${escapeHTML(item.transaction_type)}
                </td>

                <td>

                    <button
                        class="edit-transaction"
                        data-id="${item.id}"
                        type="button">
                        Edit
                    </button>

                    <button
                        class="delete-transaction"
                        data-id="${item.id}"
                        type="button">
                        Delete
                    </button>

                </td>

            `;

            transactionTableBody.appendChild(row);

        });

    }


    // ========================================
    // ADD OR UPDATE TRANSACTION
    // ========================================

    transactionForm?.addEventListener("submit", async event => {

        event.preventDefault();

        const title = transactionTitle.value.trim();

        const amount = Number(transactionAmount.value);

        const category = transactionCategory.value;

        const date = transactionDate.value;

        const type = transactionType.value;

        const payment = paymentMethod.value;


        // VALIDATION

        if (!title || !category || !date || !type || !payment) {

            showMessage("Please fill in all fields.", false);

            return;

        }


        if (title.length > 150) {

            showMessage(
                "Transaction title cannot exceed 150 characters.",
                false
            );

            return;

        }


        if (!/^\d+(\.\d{1,2})?$/.test(transactionAmount.value.trim())) {

            showMessage(
                "Amount can have a maximum of two decimal places.",
                false
            );

            return;

        }


        if (!Number.isFinite(amount) || amount <= 0) {

            showMessage(
                "Enter a valid amount greater than zero.",
                false
            );

            return;

        }


        if (!["income", "expense"].includes(type)) {

            showMessage("Select a valid transaction type.", false);

            return;

        }


        const transactionData = {

            transaction_type: type,

            title: title,

            amount: amount,

            category: category,

            transaction_date: date,

            payment_method: payment

        };


        const submitButton = transactionForm.querySelector(
            'button[type="submit"]'
        );


        try {

            if (submitButton) {
                submitButton.disabled = true;
            }


            // UPDATE EXISTING TRANSACTION

            if (editingId !== null) {

                await apiRequest(
                    `${API_URL}/${editingId}`,
                    {
                        method: "PUT",
                        body: JSON.stringify(transactionData)
                    }
                );

                showMessage("Transaction updated successfully.");

            }


            // ADD NEW TRANSACTION

            else {

                await apiRequest(
                    API_URL,
                    {
                        method: "POST",
                        body: JSON.stringify(transactionData)
                    }
                );

                showMessage("Transaction added successfully.");

            }


            // REFRESH DATA

            transactionForm.reset();

            if (formPanel) {
                formPanel.hidden = true;
            }

            editingId = null;

            await loadTransactions();

        } catch (error) {

            console.error("Transaction save error:", error);

            showMessage(error.message, false);

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
            }

        }

    });


    // ========================================
    // EDIT AND DELETE TRANSACTIONS
    // ========================================

    transactionTableBody?.addEventListener("click", async event => {

        const editButton =
            event.target.closest(".edit-transaction");

        const deleteButton =
            event.target.closest(".delete-transaction");


        // EDIT TRANSACTION

        if (editButton) {

            const id = Number(editButton.dataset.id);

            const item = transactions.find(
                transaction => Number(transaction.id) === id
            );

            if (!item || !formPanel || !transactionForm) return;

            editingId = id;

            transactionType.value = item.transaction_type;

            transactionTitle.value = item.title;

            transactionAmount.value = item.amount;

            transactionCategory.value = item.category;

            transactionDate.value = item.transaction_date;

            paymentMethod.value = item.payment_method || "";


            const heading = formPanel.querySelector("h3");

            if (heading) {
                heading.textContent = "Edit Transaction";
            }

            formPanel.hidden = false;

            formPanel.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }


        // DELETE TRANSACTION

        if (deleteButton) {

            const id = Number(deleteButton.dataset.id);

            const confirmed = confirm(
                "Are you sure you want to delete this transaction?"
            );

            if (!confirmed) return;

            deleteButton.disabled = true;

            try {

                await apiRequest(
                    `${API_URL}/${id}`,
                    {
                        method: "DELETE"
                    }
                );

                showMessage("Transaction deleted successfully.");

                await loadTransactions();

            } catch (error) {

                console.error("Transaction delete error:", error);

                showMessage(error.message, false);

                deleteButton.disabled = false;

            }

        }

    });


    // ========================================
    // SEARCH
    // ========================================

    transactionSearch?.addEventListener(
        "input",
        displayTransactions
    );


    // ========================================
    // FILTERS
    // ========================================

    typeFilter?.addEventListener(
        "change",
        displayTransactions
    );

    categoryFilter?.addEventListener(
        "change",
        displayTransactions
    );


    // ========================================
    // INITIALIZE
    // ========================================

    loadTransactions();

});