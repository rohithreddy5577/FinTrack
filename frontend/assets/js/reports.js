// ========================================
// FINTRACK - REPORTS MODULE
// Flask + MySQL Integration
// ========================================

document.addEventListener("DOMContentLoaded", function () {
const API_URL = "https://fintrack-x7eu.onrender.com/api/transactions";
    // HTML Elements
    const reportForm = document.getElementById("reportForm");

    const reportType = document.getElementById("reportType");
    const startDate = document.getElementById("reportStartDate");
    const endDate = document.getElementById("reportEndDate");

    const reportMessage = document.getElementById("reportMessage");

    const incomeElement = document.getElementById("reportIncome");
    const expenseElement = document.getElementById("reportExpenses");
    const balanceElement = document.getElementById("reportBalance");
    const countElement = document.getElementById("reportCount");

    const reportTableBody = document.getElementById("reportTableBody");
    const reportTableContainer = document.getElementById("reportTableContainer");

    const reportEmptyState = document.getElementById("reportEmptyState");

    const exportButton = document.getElementById("exportReport");

    let transactions = [];
    let generatedReport = [];

    // ========================================
    // FORMAT CURRENCY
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
    // FORMAT DATE
    // ========================================

    function formatDate(date) {

        return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    // ========================================
    // PREVENT HTML INJECTION
    // ========================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, function (character) {

            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[character];
        });
    }

    // ========================================
    // SHOW MESSAGE
    // ========================================

    function showMessage(text, type) {

        if (!reportMessage) return;

        reportMessage.textContent = text;
        reportMessage.className = "form-message " + type;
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

                return false;
            }

            if (!response.ok) {

                throw new Error(
                    data.message || "Unable to load transactions."
                );
            }

            transactions = data.transactions || [];

            return true;

        } catch (error) {

            console.error("Report loading error:", error);

            showMessage(
                "Unable to load transactions. Please try again.",
                "error"
            );

            return false;
        }
    }

    // ========================================
    // SET DEFAULT DATE RANGE
    // ========================================

    function setDefaultDates() {

        if (!startDate || !endDate) return;

        const today = new Date();

        const firstDay = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        const formatInputDate = date => {

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        };

        startDate.value = formatInputDate(firstDay);
        endDate.value = formatInputDate(today);

        endDate.max = formatInputDate(today);
    }

    // ========================================
    // RESET SUMMARY
    // ========================================

    function resetSummary() {

        if (incomeElement) {
            incomeElement.textContent = formatCurrency(0);
        }

        if (expenseElement) {
            expenseElement.textContent = formatCurrency(0);
        }

        if (balanceElement) {
            balanceElement.textContent = formatCurrency(0);
        }

        if (countElement) {
            countElement.textContent = "0";
        }
    }

    // ========================================
    // CLEAR REPORT
    // ========================================

    function clearReport() {

        generatedReport = [];

        if (reportTableBody) {
            reportTableBody.innerHTML = "";
        }

        if (reportTableContainer) {
            reportTableContainer.hidden = true;
        }

        if (reportEmptyState) {

            reportEmptyState.hidden = false;

            const heading = reportEmptyState.querySelector("h3");
            const description = reportEmptyState.querySelector("p");

            if (heading) {
                heading.textContent = "No report data available";
            }

            if (description) {
                description.textContent =
                    "Add transactions to your account before generating financial reports.";
            }
        }

        if (exportButton) {
            exportButton.disabled = true;
        }

        resetSummary();
    }

    // ========================================
    // GENERATE REPORT
    // ========================================

    async function generateReport(event) {

        event.preventDefault();

        const start = startDate.value;
        const end = endDate.value;

        const type = reportType.value;

        if (!start || !end) {

            showMessage("Please select both dates.", "error");

            return;
        }

        if (start > end) {

            showMessage(
                "Start date cannot be later than end date.",
                "error"
            );

            return;
        }

        const today = new Date();

        const todayString =
            today.getFullYear() + "-" +
            String(today.getMonth() + 1).padStart(2, "0") + "-" +
            String(today.getDate()).padStart(2, "0");

        if (end > todayString) {

            showMessage(
                "End date cannot be in the future.",
                "error"
            );

            return;
        }

        // Prevent exporting an outdated report
        clearReport();

        const submitButton = reportForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Generating...";
        }

        try {

            const loaded = await loadTransactions();

            if (!loaded) {
                return;
            }

            if (transactions.length === 0) {

                if (reportEmptyState) {

                    const heading = reportEmptyState.querySelector("h3");

                    if (heading) {
                        heading.textContent = "No transactions available";
                    }
                }

                showMessage(
                    "No transactions available.",
                    "error"
                );

                return;
            }

            // Filter transactions
            generatedReport = transactions.filter(transaction => {

                const matchesDate =
                    transaction.transaction_date >= start &&
                    transaction.transaction_date <= end;

                const matchesType =
                    type === "all" ||
                    transaction.transaction_type === type;

                return matchesDate && matchesType;
            });

            // Calculate summary
            let income = 0;
            let expenses = 0;

            generatedReport.forEach(transaction => {

                const amount = Number(transaction.amount) || 0;

                if (transaction.transaction_type === "income") {
                    income += amount;
                }

                if (transaction.transaction_type === "expense") {
                    expenses += amount;
                }
            });

            const balance = income - expenses;

            if (incomeElement) {
                incomeElement.textContent = formatCurrency(income);
            }

            if (expenseElement) {
                expenseElement.textContent = formatCurrency(expenses);
            }

            if (balanceElement) {
                balanceElement.textContent = formatCurrency(balance);
            }

            if (countElement) {
                countElement.textContent = generatedReport.length;
            }

            // No matching transactions
            if (generatedReport.length === 0) {

                if (reportEmptyState) {

                    reportEmptyState.hidden = false;

                    const heading = reportEmptyState.querySelector("h3");
                    const description = reportEmptyState.querySelector("p");

                    if (heading) {
                        heading.textContent = "No matching transactions found";
                    }

                    if (description) {
                        description.textContent =
                            "Try selecting another date range or report type.";
                    }
                }

                showMessage(
                    "No transactions found for the selected filters.",
                    "error"
                );

                return;
            }

            // Display report
            displayReport();

            if (exportButton) {
                exportButton.disabled = false;
            }

            showMessage(
                generatedReport.length +
                " transaction(s) found successfully.",
                "success"
            );

        } catch (error) {

            console.error("Report generation error:", error);

            clearReport();

            showMessage(
                error.message || "Unable to generate report.",
                "error"
            );

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Generate Report";
            }
        }
    }

    // ========================================
    // DISPLAY REPORT TABLE
    // ========================================

    function displayReport() {

        if (!reportTableBody) return;

        reportTableBody.innerHTML = "";

        const sortedTransactions = [...generatedReport].sort(
            (a, b) =>
                b.transaction_date.localeCompare(a.transaction_date)
        );

        sortedTransactions.forEach(transaction => {

            const row = document.createElement("tr");

            const description = escapeHTML(transaction.title || "Untitled");

            const category = escapeHTML(transaction.category || "Other");

            const type = escapeHTML(transaction.transaction_type);

            const amount = Number(transaction.amount) || 0;

            row.innerHTML = `

                <td>${formatDate(transaction.transaction_date)}</td>

                <td>${description}</td>

                <td>${category}</td>

                <td>
                    <span class="${transaction.transaction_type === "income"
                        ? "income-text"
                        : "expense-text"}">
                        ${type}
                    </span>
                </td>

                <td>${formatCurrency(amount)}</td>

            `;

            reportTableBody.appendChild(row);
        });

        if (reportEmptyState) {
            reportEmptyState.hidden = true;
        }

        if (reportTableContainer) {
            reportTableContainer.hidden = false;
        }
    }

    // ========================================
    // EXPORT REPORT AS CSV
    // ========================================

    function exportCSV() {

        if (generatedReport.length === 0) {

            showMessage(
                "No report data available to export.",
                "error"
            );

            return;
        }

        const headings = [
            "Date",
            "Description",
            "Category",
            "Type",
            "Amount"
        ];

        const rows = generatedReport.map(transaction => {

            return [
                transaction.transaction_date,
                transaction.title || "Untitled",
                transaction.category || "Other",
                transaction.transaction_type,
                Number(transaction.amount) || 0
            ];
        });

        function escapeCSV(value) {

            return `"${String(value ?? "").replace(/"/g, '""')}"`;
        }

        const csvContent = [
            headings,
            ...rows
        ]
            .map(row => row.map(escapeCSV).join(","))
            .join("\r\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const downloadLink = document.createElement("a");

        downloadLink.href = url;
        downloadLink.download = "FinTrack_Report.csv";

        document.body.appendChild(downloadLink);

        downloadLink.click();

        document.body.removeChild(downloadLink);

        URL.revokeObjectURL(url);

        showMessage(
            "CSV report downloaded successfully.",
            "success"
        );
    }

    // ========================================
    // FORM SUBMISSION
    // ========================================

    reportForm?.addEventListener("submit", generateReport);

    // ========================================
    // RESET FORM
    // ========================================

    reportForm?.addEventListener("reset", function () {

        setTimeout(function () {

            clearReport();

            setDefaultDates();

            if (reportType) {
                reportType.value = "all";
            }

            if (reportMessage) {
                reportMessage.textContent = "";
                reportMessage.className = "form-message";
            }

        }, 0);
    });

    // ========================================
    // EXPORT BUTTON
    // ========================================

    exportButton?.addEventListener("click", exportCSV);

    // ========================================
    // INITIALIZE
    // ========================================

    setDefaultDates();

    clearReport();

});