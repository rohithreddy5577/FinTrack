
// =====================================
// FINTRACK - MAIN JAVASCRIPT
// =====================================


// =====================================
// 1. PAGE SCROLL POSITION
// =====================================

if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
}

function startPageAtTop() {

    window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant"
    });

}

window.addEventListener("pageshow", startPageAtTop);

window.addEventListener("load", startPageAtTop);


// =====================================
// 2. THEME MANAGEMENT
// =====================================

function applySavedTheme() {

    const savedTheme = localStorage.getItem("fintrack_theme") || "dark";

    document.documentElement.setAttribute(
        "data-theme",
        savedTheme
    );

    document.body.setAttribute(
        "data-theme",
        savedTheme
    );

    document.body.classList.toggle(
        "light-mode",
        savedTheme === "light"
    );

}


// Apply theme when the page loads

applySavedTheme();


// Listen for theme changes from other browser tabs

window.addEventListener("storage", event => {

    if (event.key === "fintrack_theme") {

        applySavedTheme();

    }

});


// =====================================
// 3. NAVIGATION ELEMENTS
// =====================================

const menuToggle = document.getElementById("menuToggle");

const navLinks = document.getElementById("navLinks");

const header = document.getElementById("mainHeader");


// =====================================
// 4. MOBILE NAVIGATION
// =====================================

if (menuToggle && navLinks) {

    function closeMenu() {

        navLinks.classList.remove("active");

        menuToggle.setAttribute("aria-expanded", "false");

        menuToggle.textContent = "☰";

    }


    // Toggle mobile menu

    menuToggle.addEventListener("click", event => {

        event.stopPropagation();

        const isOpen = navLinks.classList.toggle("active");

        menuToggle.setAttribute(
            "aria-expanded",
            String(isOpen)
        );

        menuToggle.textContent = isOpen ? "✕" : "☰";

    });


    // Close after selecting a link

    navLinks.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", closeMenu);

    });


    // Close when clicking outside

    document.addEventListener("click", event => {

        if (
            !navLinks.contains(event.target) &&
            !menuToggle.contains(event.target)
        ) {

            closeMenu();

        }

    });


    // Close using Escape key

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeMenu();

        }

    });

}


// =====================================
// 5. LANDING PAGE SECTION NAVIGATION
// =====================================

const sectionLinks = document.querySelectorAll('a[href^="#"]');

sectionLinks.forEach(link => {

    link.addEventListener("click", event => {

        const targetId = link.getAttribute("href");

        if (!targetId || targetId === "#") {
            return;
        }

        let targetSection;

        try {

            targetSection = document.querySelector(targetId);

        } catch (error) {

            return;

        }

        if (!targetSection) {
            return;
        }

        event.preventDefault();

        const headerHeight = header
            ? header.getBoundingClientRect().height
            : 0;

        const targetPosition =
            targetSection.getBoundingClientRect().top +
            window.scrollY -
            headerHeight;

        window.scrollTo({

            top: Math.max(0, targetPosition),

            behavior: "smooth"

        });

        history.pushState(null, "", targetId);

    });

});


// =====================================
// END OF FINTRACK MAIN JAVASCRIPT
// =====================================
