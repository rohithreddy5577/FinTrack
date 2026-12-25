const LOGOUT_API = "https://fintrack-x7eu.onrender.com/api/auth/logout";

document.addEventListener("click", async function (event) {

    const logoutButton = event.target.closest("[data-logout]");

    if (!logoutButton) {
        return;
    }

    event.preventDefault();

    logoutButton.style.pointerEvents = "none";

    try {

        const response = await fetch(LOGOUT_API, {
            method: "POST",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Logout failed.");
        }

        localStorage.removeItem("fintrack_user");

        window.location.replace("login.html");

    } catch (error) {

        console.error("Logout error:", error);

        alert("Unable to log out. Please try again.");

        logoutButton.style.pointerEvents = "auto";

    }

});