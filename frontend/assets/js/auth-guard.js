const AUTH_API = "https://fintrack-x7eu.onrender.com/api/auth";

async function checkAuthentication() {

    try {

        const response = await fetch(`${AUTH_API}/me`, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            window.location.replace("login.html");
            return;
        }

        const data = await response.json();

        if (!data.user) {
            window.location.replace("login.html");
            return;
        }

        // Store the logged-in user's details for display.
        localStorage.setItem(
            "fintrack_user",
            JSON.stringify(data.user)
        );

        document.body.style.visibility = "visible";

    } catch (error) {

        console.error("Authentication check failed:", error);

        window.location.replace("login.html");

    }
}

// Hide page until authentication is verified.
document.body.style.visibility = "hidden";

checkAuthentication();