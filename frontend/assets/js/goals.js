// ========================================
// FINTRACK - SAVINGS GOALS
// Flask + MySQL API Integration
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    // ========================================
    // HTML ELEMENTS
    // ========================================

    const API_URL = "https://fintrack-x7eu.onrender.com/api/goals";

    const showForm = document.getElementById("showGoalForm");
    const emptyButton = document.getElementById("emptyGoalButton");
    const closeForm = document.getElementById("closeGoalForm");

    const formPanel = document.getElementById("goalFormPanel");
    const goalForm = document.getElementById("goalForm");

    const nameInput = document.getElementById("goalName");
    const targetInput = document.getElementById("goalTarget");
    const dateInput = document.getElementById("goalDate");

    const message = document.getElementById("goalMessage");
    const goalList = document.getElementById("goalList");
    const emptyState = document.getElementById("goalEmptyState");

    const totalTarget = document.getElementById("totalTarget");
    const totalSaved = document.getElementById("totalSaved");
    const goalRemaining = document.getElementById("goalRemaining");
    const activeGoals = document.getElementById("activeGoals");

    let goals = [];
    let editingId = null;
    let messageTimer = null;

    // ========================================
    // API REQUEST
    // ========================================

    async function apiRequest(url, options = {}) {

        const response = await fetch(url, {
            ...options,
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...options.headers
            }
        });

        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "login.html";
            throw new Error("Session expired. Please log in again.");
        }

        if (!response.ok) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;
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
        }).format(amount);
    }

    // ========================================
    // HTML ESCAPING
    // ========================================

    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // ========================================
    // SHOW MESSAGE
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
        }, 3500);
    }

    // ========================================
    // OPEN FORM
    // ========================================

    function openForm() {

        editingId = null;

        goalForm.reset();

        if (formPanel) {

            formPanel.hidden = false;

            formPanel.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }

    showForm?.addEventListener("click", openForm);
    emptyButton?.addEventListener("click", openForm);

    // ========================================
    // CLOSE FORM
    // ========================================

    closeForm?.addEventListener("click", () => {

        if (formPanel) {
            formPanel.hidden = true;
        }

        goalForm.reset();

        editingId = null;
    });

    // ========================================
    // LOAD GOALS FROM MYSQL
    // ========================================

    async function loadGoals() {

        try {

            const data = await apiRequest(API_URL);

            goals = data.goals || [];

            updateSummary();
            displayGoals();

        } catch (error) {

            console.error("Goals loading error:", error);

            if (error.message.toLowerCase().includes("log in")) {
                return;
            }

            showMessage(error.message, false);
        }
    }

    // ========================================
    // UPDATE SUMMARY
    // ========================================

    function updateSummary() {

        const target = goals.reduce(
            (sum, goal) => sum + Number(goal.target_amount),
            0
        );

        const saved = goals.reduce(
            (sum, goal) => sum + Number(goal.saved_amount),
            0
        );

        const remaining = Math.max(target - saved, 0);

        const active = goals.filter(
            goal => !goal.completed
        ).length;

        if (totalTarget) {
            totalTarget.textContent = formatCurrency(target);
        }

        if (totalSaved) {
            totalSaved.textContent = formatCurrency(saved);
        }

        if (goalRemaining) {
            goalRemaining.textContent = formatCurrency(remaining);
        }

        if (activeGoals) {
            activeGoals.textContent = active;
        }
    }

    // ========================================
    // DISPLAY GOALS
    // ========================================

    function displayGoals() {

        if (!goalList) return;

        goalList.innerHTML = "";

        if (goals.length === 0) {

            if (emptyState) emptyState.hidden = false;

            goalList.hidden = true;

            return;
        }

        if (emptyState) emptyState.hidden = true;

        goalList.hidden = false;

        goals.forEach(goal => {

            const target = Number(goal.target_amount);
            const saved = Number(goal.saved_amount);

            const percentage = target > 0
                ? (saved / target) * 100
                : 0;

            const progress = Math.min(percentage, 100);

            const remaining = Math.max(target - saved, 0);

            const completed = goal.completed;

            const item = document.createElement("div");

            item.className = "goal-item";

            item.innerHTML = `
                <div class="goal-item-header">

                    <div>
                        <h4>${escapeHTML(goal.name)}</h4>

                        <span>
                            Target date:
                            ${goal.target_date
                                ? escapeHTML(goal.target_date)
                                : "Not specified"}
                        </span>
                    </div>

                    <span>
                        ${completed ? "Completed" : "In Progress"}
                    </span>

                </div>

                <div class="goal-progress">

                    <div
                        class="goal-progress-bar"
                        style="width: ${progress}%"
                    ></div>

                </div>

                <div class="goal-item-details">

                    <span>
                        Saved:
                        <strong>${formatCurrency(saved)}</strong>
                    </span>

                    <span>
                        Target:
                        <strong>${formatCurrency(target)}</strong>
                    </span>

                </div>

                <div class="goal-item-details">

                    <span>
                        ${percentage.toFixed(1)}% completed
                    </span>

                    <strong>
                        ${completed
                            ? "Target achieved!"
                            : formatCurrency(remaining) + " remaining"}
                    </strong>

                </div>

                <div class="goal-actions">

                    <button
                        type="button"
                        class="add-saving"
                        data-id="${goal.id}"
                        ${completed ? "disabled" : ""}
                    >
                        Add Savings
                    </button>

                    <button
                        type="button"
                        class="edit-goal"
                        data-id="${goal.id}"
                    >
                        Edit
                    </button>

                    <button
                        type="button"
                        class="delete-goal"
                        data-id="${goal.id}"
                    >
                        Delete
                    </button>

                </div>
            `;

            goalList.appendChild(item);
        });
    }

    // ========================================
    // CREATE OR UPDATE GOAL
    // ========================================

    goalForm?.addEventListener("submit", async event => {

        event.preventDefault();

        const name = nameInput.value.trim();
        const target = Number(targetInput.value);
        const date = dateInput.value;

        if (!name) {

            showMessage("Please enter a goal name.", false);

            return;
        }

        if (!Number.isFinite(target) || target <= 0) {

            showMessage("Enter a valid target amount.", false);

            return;
        }

        const existingGoal = editingId !== null
            ? goals.find(goal => String(goal.id) === String(editingId))
            : null;

        const goalData = {
            name: name,
            target_amount: target,
            saved_amount: existingGoal
                ? Number(existingGoal.saved_amount)
                : 0,
            target_date: date || null
        };

        if (existingGoal && goalData.saved_amount > target) {

            showMessage(
                "Target amount cannot be less than current savings.",
                false
            );

            return;
        }

        const submitButton = goalForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
        }

        try {

            if (editingId !== null) {

                await apiRequest(
                    `${API_URL}/${editingId}`,
                    {
                        method: "PUT",
                        body: JSON.stringify(goalData)
                    }
                );

                showMessage("Savings goal updated successfully!");

            } else {

                await apiRequest(
                    API_URL,
                    {
                        method: "POST",
                        body: JSON.stringify(goalData)
                    }
                );

                showMessage("Savings goal created successfully!");
            }

            goalForm.reset();

            formPanel.hidden = true;

            editingId = null;

            await loadGoals();

        } catch (error) {

            console.error("Goal save error:", error);

            showMessage(error.message, false);

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
            }
        }
    });

    // ========================================
    // GOAL ACTIONS
    // ========================================

    goalList?.addEventListener("click", async event => {

        const addButton = event.target.closest(".add-saving");
        const editButton = event.target.closest(".edit-goal");
        const deleteButton = event.target.closest(".delete-goal");

        // ========================================
        // ADD SAVINGS
        // ========================================

        if (addButton) {

            const id = addButton.dataset.id;

            const goal = goals.find(
                item => String(item.id) === id
            );

            if (!goal) return;

            const input = prompt(
                "Enter the amount you want to add:"
            );

            if (input === null) return;

            if (!/^\d+(\.\d{1,2})?$/.test(input.trim())) {

                showMessage("Enter a valid amount with up to two decimal places.", false);

                return;
            }

            const amount = Number(input);

            if (!Number.isFinite(amount) || amount <= 0) {

                showMessage("Enter a valid positive amount.", false);

                return;
            }

            const remaining =
                Number(goal.target_amount) -
                Number(goal.saved_amount);

            if (amount > remaining) {

                showMessage(
                    "This amount exceeds your remaining goal target.",
                    false
                );

                return;
            }

            try {

                await apiRequest(
                    `${API_URL}/${id}/add-savings`,
                    {
                        method: "POST",
                        body: JSON.stringify({
                            amount: amount
                        })
                    }
                );

                showMessage("Savings added successfully!");

                await loadGoals();

            } catch (error) {

                console.error("Add savings error:", error);

                showMessage(error.message, false);
            }
        }

        // ========================================
        // EDIT GOAL
        // ========================================

        if (editButton) {

            const id = editButton.dataset.id;

            const goal = goals.find(
                item => String(item.id) === id
            );

            if (!goal) return;

            editingId = goal.id;

            nameInput.value = goal.name;

            targetInput.value = goal.target_amount;

            dateInput.value = goal.target_date || "";

            formPanel.hidden = false;

            formPanel.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

        // ========================================
        // DELETE GOAL
        // ========================================

        if (deleteButton) {

            const id = deleteButton.dataset.id;

            if (!confirm("Are you sure you want to delete this goal?")) {
                return;
            }

            try {

                await apiRequest(
                    `${API_URL}/${id}`,
                    {
                        method: "DELETE"
                    }
                );

                showMessage("Goal deleted successfully!");

                await loadGoals();

            } catch (error) {

                console.error("Delete goal error:", error);

                showMessage(error.message, false);
            }
        }
    });

    // ========================================
    // INITIAL LOAD
    // ========================================

    loadGoals();

});