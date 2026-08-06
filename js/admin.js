/*
    Administrator panel controller.

    Only a user with the "admin" role can use
    timetable and service-status management.
*/


class AdminPanel {
    constructor() {
        this.session = this.loadSession();

        this.timetableTab =
            document.getElementById("timetable-tab");

        this.statusTab =
            document.getElementById("status-tab");

        this.timetablePanel =
            document.getElementById("timetable-panel");

        this.statusPanel =
            document.getElementById("status-panel");

        this.routeSelect =
            document.getElementById("admin-route");

        this.daySelect =
            document.getElementById("admin-day");

        this.directionSelect =
            document.getElementById(
                "admin-direction"
            );

        this.loadButton =
            document.getElementById(
                "load-timetable"
            );

        this.addForm =
            document.getElementById(
                "add-departure-form"
            );

        this.newTimeInput =
            document.getElementById(
                "new-departure-time"
            );

        this.timetableBody =
            document.getElementById(
                "admin-timetable-body"
            );

        this.timetableTitle =
            document.getElementById(
                "admin-timetable-title"
            );

        this.departureCount =
            document.getElementById(
                "departure-count"
            );

        this.statusList =
            document.getElementById(
                "admin-status-list"
            );

        this.message =
            document.getElementById(
                "admin-message"
            );

        this.adminName =
            document.getElementById("admin-name");

        this.logoutButton =
            document.getElementById(
                "admin-logout"
            );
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
            return null;
        }
    }

    async start() {
        const hasAccess =
            await this.verifyAdministrator();

        if (!hasAccess) {
            alert(
                "Administrator access is required."
            );

            window.location.href =
                "../../index.html";

            return;
        }

        this.adminName.textContent =
            "● " + this.session.user.name;

        this.connectEvents();

        await this.loadTimetable();
    }

    async verifyAdministrator() {
        if (
            !this.session ||
            !this.session.token ||
            this.session.user.role !== "admin"
        ) {
            return false;
        }

        try {
            const response = await fetch(
                "/api/auth/me",
                {
                    headers: this.getAuthHeaders()
                }
            );

            if (!response.ok) {
                return false;
            }

            const result = await response.json();

            return result.user.role === "admin";
        } catch (error) {
            return false;
        }
    }

    getAuthHeaders(includeJSON = false) {
        const headers = {
            Authorization:
                "Bearer " +
                this.session.token
        };

        if (includeJSON) {
            headers["Content-Type"] =
                "application/json";
        }

        return headers;
    }

    connectEvents() {
        this.timetableTab.addEventListener(
            "click",
            () => {
                this.openTimetablePanel();
            }
        );

        this.statusTab.addEventListener(
            "click",
            () => {
                this.openStatusPanel();
            }
        );

        this.loadButton.addEventListener(
            "click",
            () => {
                this.loadTimetable();
            }
        );

        this.routeSelect.addEventListener(
            "change",
            () => {
                this.loadTimetable();
            }
        );

        this.daySelect.addEventListener(
            "change",
            () => {
                this.loadTimetable();
            }
        );

        this.directionSelect.addEventListener(
            "change",
            () => {
                this.loadTimetable();
            }
        );

        this.addForm.addEventListener(
            "submit",
            (event) => {
                this.addDeparture(event);
            }
        );

        this.logoutButton.addEventListener(
            "click",
            () => {
                this.logout();
            }
        );
    }

    openTimetablePanel() {
        this.timetableTab.classList.add(
            "selected"
        );

        this.statusTab.classList.remove(
            "selected"
        );

        this.timetablePanel.classList.remove(
            "hidden"
        );

        this.statusPanel.classList.add(
            "hidden"
        );

        this.loadTimetable();
    }

    openStatusPanel() {
        this.statusTab.classList.add(
            "selected"
        );

        this.timetableTab.classList.remove(
            "selected"
        );

        this.statusPanel.classList.remove(
            "hidden"
        );

        this.timetablePanel.classList.add(
            "hidden"
        );

        this.loadStatuses();
    }

    async apiRequest(address, options = {}) {
        const response = await fetch(
            address,
            options
        );

        let result;

        try {
            result = await response.json();
        } catch (error) {
            result = {};
        }

        if (response.status === 401) {
            localStorage.removeItem(
                "metroSession"
            );

            window.location.href =
                "../../index.html";

            throw new Error(
                "Your session has expired."
            );
        }

        if (response.status === 403) {
            throw new Error(
                "Administrator permission is required."
            );
        }

        if (!response.ok) {
            throw new Error(
                result.message ||
                "The operation failed."
            );
        }

        return result;
    }

    async loadTimetable() {
        const route = this.routeSelect.value;
        const day = this.daySelect.value;

        const direction =
            this.directionSelect.value;

        this.timetableBody.innerHTML = `
            <tr>
                <td
                    class="admin-empty-table"
                    colspan="6"
                >
                    Loading timetable...
                </td>
            </tr>
        `;

        try {
            const result = await this.apiRequest(
                "/api/timetable" +
                "?route=" +
                encodeURIComponent(route) +
                "&day=" +
                encodeURIComponent(day) +
                "&direction=" +
                encodeURIComponent(direction)
            );

            this.renderTimetable(
                result.departures
            );
        } catch (error) {
            this.showMessage(
                error.message,
                true
            );
        }
    }

    renderTimetable(departures) {
        const route = this.routeSelect.value;
        const day = this.daySelect.value;

        const direction =
            this.directionSelect.value;

        this.timetableTitle.textContent =
            "Line " +
            route +
            " · " +
            (day === "weekday"
                ? "Working days"
                : "Weekends") +
            " · " +
            direction;

        this.departureCount.textContent =
            departures.length +
            (departures.length === 1
                ? " departure"
                : " departures");

        this.timetableBody.innerHTML = "";

        if (departures.length === 0) {
            this.timetableBody.innerHTML = `
                <tr>
                    <td
                        class="admin-empty-table"
                        colspan="6"
                    >
                        No departures in the database.
                    </td>
                </tr>
            `;

            return;
        }

        departures.forEach((departure) => {
            const row =
                document.createElement("tr");

            row.innerHTML = `
                <td>${departure.id}</td>

                <td>
                    <strong>
                        ${departure.route}
                    </strong>
                </td>

                <td>${departure.day_type}</td>

                <td>${departure.direction}</td>

                <td>
                    <input
                        class="admin-time-input"
                        type="time"
                        value="${departure.departure_time}"
                    >
                </td>

                <td>
                    <div
                        class="admin-action-buttons"
                    >
                        <button
                            class="admin-save-button"
                            type="button"
                        >
                            Save
                        </button>

                        <button
                            class="admin-delete-button"
                            type="button"
                        >
                            Delete
                        </button>
                    </div>
                </td>
            `;

            const timeInput =
                row.querySelector(
                    ".admin-time-input"
                );

            const saveButton =
                row.querySelector(
                    ".admin-save-button"
                );

            const deleteButton =
                row.querySelector(
                    ".admin-delete-button"
                );

            saveButton.addEventListener(
                "click",
                () => {
                    this.updateDeparture(
                        departure.id,
                        timeInput.value
                    );
                }
            );

            deleteButton.addEventListener(
                "click",
                () => {
                    this.deleteDeparture(
                        departure.id,
                        departure.departure_time
                    );
                }
            );

            this.timetableBody.appendChild(row);
        });
    }

    async addDeparture(event) {
        event.preventDefault();

        const departureTime =
            this.newTimeInput.value;

        if (!departureTime) {
            this.showMessage(
                "Select a departure time.",
                true
            );

            return;
        }

        try {
            await this.apiRequest(
                "/api/admin/timetable",
                {
                    method: "POST",

                    headers:
                        this.getAuthHeaders(true),

                    body: JSON.stringify({
                        route:
                            this.routeSelect.value,

                        dayType:
                            this.daySelect.value,

                        direction:
                            this.directionSelect.value,

                        departureTime
                    })
                }
            );

            this.newTimeInput.value = "";

            this.showMessage(
                "Departure added to the database."
            );

            await this.loadTimetable();
        } catch (error) {
            this.showMessage(
                error.message,
                true
            );
        }
    }

    async updateDeparture(id, departureTime) {
        if (!departureTime) {
            this.showMessage(
                "Select a valid time.",
                true
            );

            return;
        }

        try {
            await this.apiRequest(
                "/api/admin/timetable/" + id,
                {
                    method: "PUT",

                    headers:
                        this.getAuthHeaders(true),

                    body: JSON.stringify({
                        departureTime
                    })
                }
            );

            this.showMessage(
                "Departure time updated."
            );

            await this.loadTimetable();
        } catch (error) {
            this.showMessage(
                error.message,
                true
            );
        }
    }

    async deleteDeparture(id, time) {
        const confirmed = confirm(
            "Delete departure " +
            time +
            " from the database?"
        );

        if (!confirmed) {
            return;
        }

        try {
            await this.apiRequest(
                "/api/admin/timetable/" + id,
                {
                    method: "DELETE",
                    headers:
                        this.getAuthHeaders()
                }
            );

            this.showMessage(
                "Departure deleted."
            );

            await this.loadTimetable();
        } catch (error) {
            this.showMessage(
                error.message,
                true
            );
        }
    }

    async loadStatuses() {
        this.statusList.innerHTML =
            "Loading line statuses...";

        try {
            const result =
                await this.apiRequest(
                    "/api/status"
                );

            this.renderStatuses(
                result.statuses
            );
        } catch (error) {
            this.showMessage(
                error.message,
                true
            );
        }
    }

    renderStatuses(statuses) {
        this.statusList.innerHTML = "";

        statuses.forEach((status) => {
            const row =
                document.createElement("div");

            row.className =
                "admin-status-row";

            row.innerHTML = `
                <span
                    class="admin-status-number"
                >
                    ${status.route}
                </span>

                <label>
                    Condition

                    <select
                        class="admin-condition"
                    >
                        <option
                            value="ON TIME"
                        >
                            ON TIME
                        </option>

                        <option
                            value="MINOR DELAY"
                        >
                            MINOR DELAY
                        </option>

                        <option
                            value="DISRUPTION"
                        >
                            DISRUPTION
                        </option>

                        <option
                            value="CLOSED"
                        >
                            CLOSED
                        </option>
                    </select>
                </label>

                <label>
                    Passenger message

                    <input
                        class="admin-status-message"
                        type="text"
                        value="${status.message || ""}"
                    >
                </label>

                <button
                    class="admin-status-save"
                    type="button"
                >
                    Save status
                </button>
            `;

            const conditionSelect =
                row.querySelector(
                    ".admin-condition"
                );

            conditionSelect.value =
                status.condition;

            const messageInput =
                row.querySelector(
                    ".admin-status-message"
                );

            const saveButton =
                row.querySelector(
                    ".admin-status-save"
                );

            saveButton.addEventListener(
                "click",
                () => {
                    this.updateStatus(
                        status.route,
                        conditionSelect.value,
                        messageInput.value
                    );
                }
            );

            this.statusList.appendChild(row);
        });
    }

    async updateStatus(
        route,
        condition,
        message
    ) {
        if (!message.trim()) {
            this.showMessage(
                "Passenger message cannot be empty.",
                true
            );

            return;
        }

        try {
            await this.apiRequest(
                "/api/admin/status/" + route,
                {
                    method: "PUT",

                    headers:
                        this.getAuthHeaders(true),

                    body: JSON.stringify({
                        condition,
                        message: message.trim()
                    })
                }
            );

            this.showMessage(
                "Status for Line " +
                route +
                " updated."
            );

            await this.loadStatuses();
        } catch (error) {
            this.showMessage(
                error.message,
                true
            );
        }
    }

    async logout() {
        try {
            await fetch(
                "/api/auth/logout",
                {
                    method: "POST",
                    headers:
                        this.getAuthHeaders()
                }
            );
        } catch (error) {
            console.error(error);
        }

        localStorage.removeItem("metroSession");

        window.location.href =
            "../../index.html";
    }

    showMessage(text, isError = false) {
        this.message.textContent = text;

        this.message.classList.remove(
            "hidden",
            "error"
        );

        if (isError) {
            this.message.classList.add("error");
        }

        clearTimeout(this.messageTimer);

        this.messageTimer = setTimeout(() => {
            this.message.classList.add("hidden");
        }, 3000);
    }
}


document.addEventListener(
    "DOMContentLoaded",
    () => {
        const adminPanel = new AdminPanel();

        adminPanel.start();
    }
);
