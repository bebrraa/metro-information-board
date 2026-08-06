/*
    Main controller for the live information board.
*/

class InformationBoard {
    constructor(arrivals) {
        this.arrivals = arrivals;
        this.searchText = "";
        this.currentUser = this.loadUser();

        this.arrivalsList = document.getElementById("arrivals-list");
        this.boardHeader = document.getElementById("board-header");
        this.searchInput = document.getElementById("search-input");
        this.clearSearchButton = document.getElementById("clear-search");

        this.guestMessage = document.getElementById("guest-message");
        this.loginButton = document.getElementById("login-button");
        this.logoutButton = document.getElementById("logout-button");
        this.userName = document.getElementById("user-name");

        this.start();
    }

    start() {
        this.connectSearch();
        this.connectLogout();

        this.updateUserInterface();
        this.renderArrivals();
    }

    /*
        Reads the saved user from the browser.
    */
    loadUser() {
        const savedUser = localStorage.getItem("metroUser");

        if (!savedUser) {
            return null;
        }

        try {
            return JSON.parse(savedUser);
        } catch (error) {
            localStorage.removeItem("metroUser");
            return null;
        }
    }

    /*
        Saves the user after login or registration.
    */
    setUser(user) {
        this.currentUser = user;

        localStorage.setItem(
            "metroUser",
            JSON.stringify(user)
        );

        this.updateUserInterface();
        this.renderArrivals();
    }

    /*
        Removes the current user.
    */
    logout() {
        this.currentUser = null;

        localStorage.removeItem("metroUser");

        this.updateUserInterface();
        this.renderArrivals();
    }

    connectLogout() {
        this.logoutButton.addEventListener("click", () => {
            this.logout();
        });
    }

    /*
        Controls the search field.
    */
    connectSearch() {
        this.searchInput.addEventListener("input", () => {
            this.searchText = this.searchInput.value.trim();
            this.renderArrivals();
        });

        this.clearSearchButton.addEventListener("click", () => {
            this.searchInput.value = "";
            this.searchText = "";
            this.searchInput.focus();

            this.renderArrivals();
        });
    }

    /*
        Changes the header and information board
        depending on whether the user is logged in.
    */
    updateUserInterface() {
        const exactTimeColumns =
            document.querySelectorAll(".exact-time-column");

        if (this.currentUser) {
            this.loginButton.classList.add("hidden");
            this.guestMessage.classList.add("hidden");

            this.logoutButton.classList.remove("hidden");
            this.userName.classList.remove("hidden");

            this.userName.textContent =
                "● " + this.currentUser.name;

            this.boardHeader.classList.add("logged-in");

            exactTimeColumns.forEach((column) => {
                column.classList.remove("hidden");
            });
        } else {
            this.loginButton.classList.remove("hidden");
            this.guestMessage.classList.remove("hidden");

            this.logoutButton.classList.add("hidden");
            this.userName.classList.add("hidden");

            this.userName.textContent = "";

            this.boardHeader.classList.remove("logged-in");

            exactTimeColumns.forEach((column) => {
                column.classList.add("hidden");
            });
        }
    }

    /*
        Selects the correct colour for each
        type of transport.
    */
    getTransportClass(type) {
        if (type === "Tram") {
            return "tram";
        }

        if (type === "Bus") {
            return "bus";
        }

        return "trolleybus";
    }

    /*
        Creates one row of the information board.
    */
    createArrivalRow(arrival) {
        const row = document.createElement("article");

        row.className = "board-row";

        if (this.currentUser) {
            row.classList.add("logged-in");
        }

        const transportClass =
            this.getTransportClass(arrival.type);

        const isSoon = arrival.minutes <= 2;
        const isDelayed = arrival.status.includes("DELAY");

        const exactTimeHTML = this.currentUser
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
                    <strong>${arrival.getArrivalText()}</strong>
                    <small>MIN</small>
                </div>
            `;

        row.innerHTML = `
            <div class="route-information">
                <span class="route-number ${transportClass}">
                    ${arrival.route}
                </span>

                <span class="transport-type">
                    ${arrival.type}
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

            <span class="transport-status ${isDelayed ? "delay" : ""}">
                ${arrival.status}
            </span>
        `;

        return row;
    }

    /*
        Displays all arrivals that match the search.
    */
    renderArrivals() {
        this.arrivalsList.innerHTML = "";

        const filteredArrivals = this.arrivals.filter(
            (arrival) => arrival.matchesSearch(this.searchText)
        );

        if (filteredArrivals.length === 0) {
            this.arrivalsList.innerHTML = `
                <div class="no-results">
                    <strong>No departures found</strong>
                    <span>
                        Try another stop, route or destination.
                    </span>
                </div>
            `;

            return;
        }

        filteredArrivals.forEach((arrival) => {
            const row = this.createArrivalRow(arrival);

            this.arrivalsList.appendChild(row);
        });
    }
}


/*
    Controls the login and registration modal.
*/

class AuthenticationController {
    constructor(informationBoard) {
        this.informationBoard = informationBoard;
        this.mode = "login";

        this.modal = document.getElementById("auth-modal");
        this.loginButton = document.getElementById("login-button");
        this.registerMessageButton =
            document.getElementById("register-message-button");

        this.closeButton = document.getElementById("close-modal");
        this.changeModeButton =
            document.getElementById("change-auth-mode");

        this.form = document.getElementById("auth-form");

        this.nameLabel = document.getElementById("name-label");
        this.nameInput = document.getElementById("auth-name");
        this.emailInput = document.getElementById("auth-email");
        this.passwordInput =
            document.getElementById("auth-password");

        this.modalTitle = document.getElementById("modal-title");
        this.modalDescription =
            document.getElementById("modal-description");
        this.submitButton = document.getElementById("auth-submit");

        this.connectEvents();
    }

    connectEvents() {
        this.loginButton.addEventListener("click", () => {
            this.open("login");
        });

        this.registerMessageButton.addEventListener("click", () => {
            this.open("register");
        });

        this.closeButton.addEventListener("click", () => {
            this.close();
        });

        this.changeModeButton.addEventListener("click", () => {
            const newMode =
                this.mode === "login" ? "register" : "login";

            this.setMode(newMode);
        });

        this.modal.addEventListener("click", (event) => {
            if (event.target === this.modal) {
                this.close();
            }
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                this.close();
            }
        });

        this.form.addEventListener("submit", (event) => {
            this.submit(event);
        });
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
            this.modalTitle.textContent = "Create your account";

            this.modalDescription.textContent =
                "Register to unlock the complete information board.";

            this.submitButton.textContent = "Register";

            this.changeModeButton.textContent =
                "Already registered? Log in";

            this.nameLabel.classList.remove("hidden");
            this.nameInput.required = true;
        } else {
            this.modalTitle.textContent = "Welcome back";

            this.modalDescription.textContent =
                "Log in to see exact departure times.";

            this.submitButton.textContent = "Log in";

            this.changeModeButton.textContent =
                "No account? Register";

            this.nameLabel.classList.add("hidden");
            this.nameInput.required = false;
        }
    }

    submit(event) {
        event.preventDefault();

        const email = this.emailInput.value.trim();
        const password = this.passwordInput.value;

        if (password.length < 4) {
            alert("Password must contain at least 4 characters.");
            return;
        }

        let name;

        if (this.mode === "register") {
            name = this.nameInput.value.trim();

            if (!name) {
                alert("Please enter your name.");
                return;
            }
        } else {
            name = email.split("@")[0];
        }

        const user = {
            name: name,
            email: email
        };

        this.informationBoard.setUser(user);
        this.close();
    }
}


/*
    Updates the clock in the website header.
*/

class Clock {
    constructor(elementId) {
        this.element = document.getElementById(elementId);

        this.update();
        this.start();
    }

    update() {
        const currentDate = new Date();

        this.element.textContent =
            currentDate.toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit"
            });
    }

    start() {
        setInterval(() => {
            this.update();
        }, 1000);
    }
}


/*
    Starts the application after the HTML page is loaded.
*/

document.addEventListener("DOMContentLoaded", () => {
    const informationBoard =
        new InformationBoard(transportArrivals);

    new AuthenticationController(informationBoard);
    new Clock("current-time");

    /*
        Exact arrival times are refreshed every minute.
    */
    setInterval(() => {
        informationBoard.renderArrivals();
    }, 60000);
});
