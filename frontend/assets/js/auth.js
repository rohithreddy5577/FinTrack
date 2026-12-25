
// ==========================================
// BACKEND API URL
// ==========================================

const API_URL = "https://fintrack-x7eu.onrender.com/api/auth";


// ==========================================
// DISPLAY FORM MESSAGE
// ==========================================

function showMessage(element, text, type) {

    if (!element) return;

    element.textContent = text;
    element.className = `form-message ${type}`;

}


// ==========================================
// SAFE API RESPONSE
// ==========================================

async function getResponseData(response) {

    try {

        return await response.json();

    } catch {

        return {};

    }

}


// ==========================================
// USER REGISTRATION
// ==========================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const fullName = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const message = document.getElementById("registerMessage");
        const button = registerForm.querySelector("button[type='submit']");

        showMessage(message, "", "");

        if (fullName.length < 2) {

            showMessage(message, "Please enter your full name.", "error");
            return;

        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

            showMessage(message, "Please enter a valid email address.", "error");
            return;

        }

        if (password !== confirmPassword) {

            showMessage(message, "Passwords do not match.", "error");
            return;

        }

        if (password.length < 8) {

            showMessage(message, "Password must contain at least 8 characters.", "error");
            return;

        }

        if (new TextEncoder().encode(password).length > 72) {

            showMessage(message, "Password is too long.", "error");
            return;

        }

        if (button) {

            button.disabled = true;
            button.textContent = "Creating Account...";

        }

        try {

            const response = await fetch(`${API_URL}/register`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "include",

                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                    password: password
                })

            });

            const data = await getResponseData(response);

            if (!response.ok) {

                throw new Error(data.message || "Registration failed.");

            }

            showMessage(
                message,
                "Account created successfully! Redirecting to login...",
                "success"
            );

            registerForm.reset();

            setTimeout(() => {

                window.location.href = "login.html";

            }, 1200);

        } catch (error) {

            showMessage(
                message,
                error.message || "Unable to connect to the server.",
                "error"
            );

        } finally {

            if (button) {

                button.disabled = false;
                button.textContent = "Create Account →";

            }

        }

    });

}


// ==========================================
// USER LOGIN
// ==========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const message = document.getElementById("loginMessage");
        const button = loginForm.querySelector("button[type='submit']");

        showMessage(message, "", "");

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

            showMessage(message, "Please enter a valid email address.", "error");
            return;

        }

        if (!password) {

            showMessage(message, "Please enter your password.", "error");
            return;

        }

        if (button) {

            button.disabled = true;
            button.textContent = "Logging In...";

        }

        try {

            const response = await fetch(`${API_URL}/login`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "include",

                body: JSON.stringify({
                    email: email,
                    password: password
                })

            });

            const data = await getResponseData(response);

            if (!response.ok) {

                throw new Error(data.message || "Login failed.");

            }

            showMessage(
                message,
                "Login successful! Opening your dashboard...",
                "success"
            );

            setTimeout(() => {

                window.location.href = "dashboard.html";

            }, 800);

        } catch (error) {

            showMessage(
                message,
                error.message || "Unable to connect to the server.",
                "error"
            );

        } finally {

            if (button) {

                button.disabled = false;
                button.textContent = "Log In →";

            }

        }

    });

}
