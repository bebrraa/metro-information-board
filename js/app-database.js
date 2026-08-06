/*
    Main application connected to the SQLite database.
*/


class InformationBoard {
    constructor(arrivals) {
        this.arrivals = arrivals;
        this.searchText = "";
        this.session = this.loadSession();

        this.arrivalsList =
            document.getElementById("arrivals-list");

        this.boardHeader =
            document.getElementById("board-header");

        this.searchInput =
            document.getElementById("search-input");

        this.clearSearchButton =
            document.getElementById("clear-search");

        this.guestMessage =
            document.getElementById("guest-message");

        this.loginButton =
            document.getElementById("login-button");

        this.logoutButton =
            document.getElementById("logout-button");

        this.userName =
            document.getElementById("user-name");

        this.connectSearch();
        this.connectLogout();

        this.updateUserInterface();
        this.renderArrivals();
        this.verifySavedSession();
    }

    loadSession() {
        const savedSession =
            localStorage.getItem("metroSession");

        if (!savedSession) {
            return null;
        }

        try {
            return JSON.parse(savedSession);
        } catch (error) {
            localStorage.removeItem("metroSession");
            return null;
        }
    }

    saveSession(session) {
        this.session = session;

        localStorage.setItem(
            "metroSession",
            JSON.stringify(session)
        );

        this.updateUserInterface();
        this.renderArrivals();
    }

    async verifySavedSession() {
        if (!this.session) {
            return;
        }

        try {
            const response = await fetch(
                "/api/auth/me",
                {
                    headers: {
                        Authorization:
                            "Bearer " +
                            this.session.token
                    }
                }
            );

            if (!response.ok) {
                this.clearSession();
            }
        } catch (error) {
            console.error(
                "Could not verify session:",
                error
            );
        }
    }

    clearSession() {
        this.session = null;

        localStorage.removeItem("metroSession");

        this.updateUserInterface();
        this.renderArrivals();
    }

    connectSearch() {
        this.searchInput.addEventListener(
            "input",
            () => {
                this.searchText =
                    this.searchInput.value.trim();

                this.renderArrivals();
            }
        );

        this.clearSearchButton.addEventListener(
            "click",
            () => {
                this.searchInput.value = "";
                this.searchText = "";
                this.searchInput.focus();

                this.renderArrivals();
            }
        );
    }

    connectLogout() {
        this.logoutButton.addEventListener(
            "click",
            async () => {
                if (this.session) {
                    try {
                        await fetch(
                            "/api/auth/logout",
                            {
                                method: "POST",

                                headers: {
                                    Authorization:
                                        "Bearer " +
                                        this.session.token
                                }
                            }
                        );
                    } catch (error) {
                        console.error(error);
                    }
                }

                this.clearSession();
            }
        );
    }

    removeAdminButton() {
        const existingButton =
            document.getElementById(
                "admin-panel-button"
            );

        if (existingButton) {
            existingButton.remove();
        }
    }

    createAdminButton() {
        this.removeAdminButton();

        if (
            !this.session ||
            this.session.user.role !== "admin"
        ) {
            return;
        }

        const adminButton =
            document.createElement("a");

        adminButton.id = "admin-panel-button";
        adminButton.className = "admin-panel-button";
        adminButton.href = "pages/admin/index.html";
        adminButton.textContent = "Admin Panel";

        this.userName.before(adminButton);
    }

    updateUserInterface() {
        const exactTimeColumns =
            document.querySelectorAll(
                ".exact-time-column"
            );

        if (this.session) {
            this.loginButton.classList.add("hidden");
            this.guestMessage.classList.add("hidden");

            this.logoutButton.classList.remove("hidden");
            this.userName.classList.remove("hidden");

            this.userName.textContent =
                "● " + this.session.user.name;

            this.boardHeader.classList.add(
                "logged-in"
            );

            exactTimeColumns.forEach((column) => {
                column.classList.remove("hidden");
            });

            this.createAdminButton();
        } else {
            this.loginButton.classList.remove("hidden");
            this.guestMessage.classList.remove("hidden");

            this.logoutButton.classList.add("hidden");
            this.userName.classList.add("hidden");

            this.userName.textContent = "";

            this.boardHeader.classList.remove(
                "logged-in"
            );

            exactTimeColumns.forEach((column) => {
                column.classList.add("hidden");
            });

            this.removeAdminButton();
        }
    }

    getTransportClass(type) {
        if (type === "Tram") {
            return "tram";
        }

        if (type === "Bus") {
            return "bus";
        }

        return "trolleybus";
    }

    createArrivalRow(arrival) {
        const row =
            document.createElement("article");

        row.className = "board-row";

        if (this.session) {
            row.classList.add("logged-in");
        }

        const transportClass =
            this.getTransportClass(arrival.type);

        const isSoon = arrival.minutes <= 2;
        const isDelayed =
            arrival.status.includes("DELAY");

        const exactTimeHTML = this.session
            ? `
                <strong class="exact-time">
                    ${arrival.getExactTime()}
                </strong>
            `
            : "";

        const arrivalHTML = isSoon
            ? `
                <div class="arrival-time soon">
                    <strong>SOON</strong>
                </div>
            `
            : `
                <div class="arrival-time">
                    <strong>${arrival.minutes}</strong>
                    <small>MIN</small>
                </div>
            `;

        row.innerHTML = `
            <div class="route-information">
                <span
                    class="route-number ${transportClass}"
                >
                    ${arrival.route}
                </span>
            </div>

            <div class="destination">
                <strong>${arrival.destination}</strong>
                <small>from ${arrival.stop}</small>
            </div>

            <span class="platform">
                ${arrival.platform}
            </span>

            ${exactTimeHTML}

            ${arrivalHTML}

            <span
                class="transport-status
                ${isDelayed ? "delay" : ""}"
            >
                ${arrival.status}
            </span>
        `;

        return row;
    }

    renderArrivals() {
        this.arrivalsList.innerHTML = "";

        const filteredArrivals =
            this.arrivals.filter(
                (arrival) =>
                    arrival.matchesSearch(
                        this.searchText
                    )
            );

        if (filteredArrivals.length === 0) {
            this.arrivalsList.innerHTML = `
                <div class="no-results">
                    <strong>No departures found</strong>

                    <span>
                        Try another stop, route
                        or destination.
                    </span>
                </div>
            `;

            return;
        }

        filteredArrivals.forEach((arrival) => {
            this.arrivalsList.appendChild(
                this.createArrivalRow(arrival)
            );
        });
    }
}


class AuthenticationController {
    constructor(informationBoard) {
        this.informationBoard = informationBoard;
        this.mode = "login";

        this.modal =
            document.getElementById("auth-modal");

        this.loginButton =
            document.getElementById("login-button");

        this.registerMessageButton =
            document.getElementById(
                "register-message-button"
            );

        this.closeButton =
            document.getElementById("close-modal");

        this.changeModeButton =
            document.getElementById(
                "change-auth-mode"
            );

        this.form =
            document.getElementById("auth-form");

        this.nameLabel =
            document.getElementById("name-label");

        this.nameInput =
            document.getElementById("auth-name");

        this.emailInput =
            document.getElementById("auth-email");

        this.passwordInput =
            document.getElementById(
                "auth-password"
            );

        this.modalTitle =
            document.getElementById("modal-title");

        this.modalDescription =
            document.getElementById(
                "modal-description"
            );

        this.submitButton =
            document.getElementById("auth-submit");

        this.connectEvents();
    }

    connectEvents() {
        this.loginButton.addEventListener(
            "click",
            () => {
                this.open("login");
            }
        );

        this.registerMessageButton.addEventListener(
            "click",
            () => {
                this.open("register");
            }
        );

        this.closeButton.addEventListener(
            "click",
            () => {
                this.close();
            }
        );

        this.changeModeButton.addEventListener(
            "click",
            () => {
                const newMode =
                    this.mode === "login"
                        ? "register"
                        : "login";

                this.setMode(newMode);
            }
        );

        this.modal.addEventListener(
            "click",
            (event) => {
                if (event.target === this.modal) {
                    this.close();
                }
            }
        );

        this.form.addEventListener(
            "submit",
            (event) => {
                this.submit(event);
            }
        );
    }

    open(mode) {
        this.setMode(mode);
        this.modal.classList.remove("hidden");
        this.emailInput.focus();
    }

    close() {
        this.modal.classList.add("hidden");
        this.form.reset();
    }

    setMode(mode) {
        this.mode = mode;

        if (mode === "register") {
            this.modalTitle.textContent =
                "Create your account";

            this.modalDescription.textContent =
                "Register to unlock exact departure times.";

            this.submitButton.textContent =
                "Register";

            this.changeModeButton.textContent =
                "Already registered? Log in";

            this.nameLabel.classList.remove("hidden");
            this.nameInput.required = true;
        } else {
            this.modalTitle.textContent =
                "Welcome back";

            this.modalDescription.textContent =
                "Log in to see exact departure times.";

            this.submitButton.textContent =
                "Log in";

            this.changeModeButton.textContent =
                "No account? Register";

            this.nameLabel.classList.add("hidden");
            this.nameInput.required = false;
        }
    }

    async submit(event) {
        event.preventDefault();

        const requestAddress =
            this.mode === "register"
                ? "/api/auth/register"
                : "/api/auth/login";

        const requestData = {
            email: this.emailInput.value.trim(),
            password: this.passwordInput.value
        };

        if (this.mode === "register") {
            requestData.name =
                this.nameInput.value.trim();
        }

        this.submitButton.disabled = true;
        this.submitButton.textContent =
            "Please wait...";

        try {
            const response = await fetch(
                requestAddress,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify(requestData)
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    "Authentication failed."
                );
            }

            this.informationBoard.saveSession({
                token: result.token,
                user: result.user
            });

            this.close();
        } catch (error) {
            alert(error.message);
        } finally {
            this.submitButton.disabled = false;

            this.submitButton.textContent =
                this.mode === "register"
                    ? "Register"
                    : "Log in";
        }
    }
}


class Clock {
    constructor(elementId) {
        this.element =
            document.getElementById(elementId);

        this.update();

        setInterval(() => {
            this.update();
        }, 1000);
    }

    update() {
        this.element.textContent =
            new Date().toLocaleTimeString(
                "en-GB",
                {
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );
    }
}


document.addEventListener(
    "DOMContentLoaded",
    () => {
        const informationBoard =
            new InformationBoard(
                transportArrivals
            );

        new AuthenticationController(
            informationBoard
        );

        new Clock("current-time");

        setInterval(() => {
            informationBoard.renderArrivals();
        }, 60000);
    }
);
