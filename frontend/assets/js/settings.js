
// ========================================
// FINTRACK SETTINGS
// Flask + MySQL Integration
// ========================================

document.addEventListener("DOMContentLoaded", function () {
const API_URL = "https://fintrack-x7eu.onrender.com/api/auth";


    // ========================================
    // HTML ELEMENTS
    // ========================================

    const profileForm = document.getElementById("profileForm");
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const profileMessage = document.getElementById("profileMessage");

    const darkModeToggle = document.getElementById("darkModeToggle");

    const currencySelect = document.getElementById("currencySelect");
    const savePreferences = document.getElementById("savePreferences");
    const preferencesMessage = document.getElementById("preferencesMessage");

    const passwordForm = document.getElementById("passwordForm");
    const currentPassword = document.getElementById("currentPassword");
    const newPassword = document.getElementById("newPassword");
    const confirmPassword = document.getElementById("confirmPassword");
    const passwordMessage = document.getElementById("passwordMessage");


    // ========================================
    // MESSAGE FUNCTION
    // ========================================

    function showMessage(element, message, type) {

        if (!element) return;

        element.textContent = message;

        element.classList.remove("success", "error");

        if (type) {
            element.classList.add(type);
        }

        clearTimeout(element.messageTimer);

        if (message) {

            element.messageTimer = setTimeout(function () {

                element.textContent = "";
                element.classList.remove("success", "error");

            }, 3000);

        }
    }


    // ========================================
    // API REQUEST HANDLER
    // ========================================

    async function apiRequest(url, method, body = null) {

        const options = {
            method: method,
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            }
        };

        if (body !== null) {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(url, options);

        let data = {};

        try {
            data = await response.json();
        } catch {
            data = {};
        }

        if (response.status === 401) {

            window.location.replace("login.html");

            throw new Error("Please log in.");
        }

        if (!response.ok) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;
    }


    // ========================================
    // 1. PROFILE SETTINGS
    // ========================================

    async function loadProfile() {

        try {

            const data = await apiRequest(
                `${API_URL}/me`,
                "GET"
            );

            if (!data.user) {
                throw new Error("Unable to load profile information.");
            }

            if (profileName) {
                profileName.value = data.user.full_name || "";
            }

            if (profileEmail) {
                profileEmail.value = data.user.email || "";
            }

        } catch (error) {

            console.error("Profile loading error:", error);

            if (error.message !== "Please log in.") {
                showMessage(profileMessage, error.message, "error");
            }
        }
    }


    // Save profile

    if (profileForm) {

        profileForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const fullName = profileName.value.trim();
            const email = profileEmail.value.trim();

            const button = profileForm.querySelector("button[type='submit']");

            if (!fullName || !email) {

                showMessage(
                    profileMessage,
                    "Please fill in all profile fields.",
                    "error"
                );

                return;
            }

            if (button) {
                button.disabled = true;
            }

            try {

                const data = await apiRequest(
                    `${API_URL}/profile`,
                    "PUT",
                    {
                        full_name: fullName,
                        email: email
                    }
                );

                profileName.value = data.user.full_name;
                profileEmail.value = data.user.email;

                showMessage(
                    profileMessage,
                    data.message || "Profile updated successfully!",
                    "success"
                );

            } catch (error) {

                console.error("Profile update error:", error);

                if (error.message !== "Please log in.") {
                    showMessage(profileMessage, error.message, "error");
                }

            } finally {

                if (button) {
                    button.disabled = false;
                }

            }
        });

    }


    // ========================================
    // 2. DARK MODE
    // ========================================

    function applyTheme(theme) {

        const validTheme = theme === "light" ? "light" : "dark";

        document.documentElement.dataset.theme = validTheme;

        document.body.dataset.theme = validTheme;

        document.body.classList.toggle(
            "light-mode",
            validTheme === "light"
        );

        if (darkModeToggle) {
            darkModeToggle.checked = validTheme === "dark";
        }

    }


    function loadTheme() {

        const savedTheme =
            localStorage.getItem("fintrack_theme") || "dark";

        applyTheme(savedTheme);

    }


    if (darkModeToggle) {

        darkModeToggle.addEventListener("change", function () {

            const selectedTheme =
                darkModeToggle.checked ? "dark" : "light";

            localStorage.setItem(
                "fintrack_theme",
                selectedTheme
            );

            applyTheme(selectedTheme);

        });

    }


    // Synchronize theme if changed in another tab

    window.addEventListener("storage", function (event) {

        if (event.key === "fintrack_theme") {

            applyTheme(event.newValue || "dark");

        }

    });


    // ========================================
    // 3. CURRENCY PREFERENCES
    // ========================================

    function loadCurrency() {

        if (!currencySelect) return;

        const savedCurrency =
            localStorage.getItem("fintrack_currency") || "INR";

        currencySelect.value = savedCurrency;

    }


    if (savePreferences && currencySelect) {

        savePreferences.addEventListener("click", function () {

            const selectedCurrency = currencySelect.value;

            localStorage.setItem(
                "fintrack_currency",
                selectedCurrency
            );

            showMessage(
                preferencesMessage,
                "Currency preferences saved successfully!",
                "success"
            );

        });

    }


    // ========================================
    // 4. PASSWORD SETTINGS
    // ========================================

    if (passwordForm) {

        passwordForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const current = currentPassword.value;
            const newPass = newPassword.value;
            const confirm = confirmPassword.value;

            const button = passwordForm.querySelector("button[type='submit']");

            if (!current || !newPass || !confirm) {

                showMessage(
                    passwordMessage,
                    "Please fill in all password fields.",
                    "error"
                );

                return;
            }

            if (newPass.length < 8) {

                showMessage(
                    passwordMessage,
                    "New password must contain at least 8 characters.",
                    "error"
                );

                return;
            }

            if (new TextEncoder().encode(newPass).length > 72) {

                showMessage(
                    passwordMessage,
                    "New password is too long.",
                    "error"
                );

                return;
            }

            if (newPass !== confirm) {

                showMessage(
                    passwordMessage,
                    "New passwords do not match.",
                    "error"
                );

                return;
            }

            if (button) {
                button.disabled = true;
            }

            try {

                const data = await apiRequest(
                    `${API_URL}/change-password`,
                    "PUT",
                    {
                        current_password: current,
                        new_password: newPass
                    }
                );

                showMessage(
                    passwordMessage,
                    data.message || "Password changed successfully!",
                    "success"
                );

                passwordForm.reset();

            } catch (error) {

                console.error("Password update error:", error);

                if (error.message !== "Please log in.") {
                    showMessage(passwordMessage, error.message, "error");
                }

            } finally {

                if (button) {
                    button.disabled = false;
                }

            }
        });

    }


    // ========================================
    // 5. INITIALIZE SETTINGS
    // ========================================

    loadProfile();

    loadTheme();

    loadCurrency();

});


// ========================================
// END OF SETTINGS JAVASCRIPT
// ========================================