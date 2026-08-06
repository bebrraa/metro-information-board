/*
    Service monitoring system for Rīga Metro.
*/


class LineStatus {
    constructor(
        number,
        firstStation,
        lastStation,
        condition,
        colour
    ) {
        this.number = number;
        this.firstStation = firstStation;
        this.lastStation = lastStation;
        this.condition = condition;
        this.colour = colour;
    }

    hasDelay() {
        return this.condition === "MINOR DELAY";
    }
}


class ServiceNotice {
    constructor(label, title, description, type) {
        this.label = label;
        this.title = title;
        this.description = description;
        this.type = type;
    }
}


/*
    Current line conditions.
*/

const lineStatuses = [
    new LineStatus(
        "15",
        "Latvijas Universitāte",
        "Ķengarags",
        "MINOR DELAY",
        ""
    ),

    new LineStatus(
        "1",
        "Imanta",
        "Jugla",
        "ON TIME",
        "red"
    ),

    new LineStatus(
        "3",
        "Daugavgrīva",
        "Pļavnieki",
        "ON TIME",
        "green"
    ),

    new LineStatus(
        "7",
        "Ausekļa iela",
        "Ķengarags",
        "ON TIME",
        "orange"
    ),

    new LineStatus(
        "18",
        "Centrālā stacija",
        "Mežciems",
        "ON TIME",
        ""
    ),

    new LineStatus(
        "22",
        "Abrenes iela",
        "Lidosta",
        "ON TIME",
        "green"
    )
];


/*
    Passenger service notifications.
*/

const serviceNotices = [
    new ServiceNotice(
        "LINE 15",
        "Minor traffic delay",
        "Metro Line 15 may arrive up to two minutes later near Centrāltirgus.",
        "warning"
    ),

    new ServiceNotice(
        "WEEKEND",
        "Weekend timetable",
        "Longer departure intervals apply on Saturday and Sunday.",
        ""
    ),

    new ServiceNotice(
        "UPDATE",
        "Information board update",
        "Live information screens are operating normally at all displayed stations.",
        "update"
    )
];


class ServiceController {
    constructor(statuses, notices) {
        this.statuses = statuses;
        this.notices = notices;

        this.statusList =
            document.getElementById("line-status-list");

        this.noticeList =
            document.getElementById("service-notices");

        this.refreshButton =
            document.getElementById("refresh-status");

        this.lastUpdate =
            document.getElementById("last-update");

        this.connectEvents();
        this.render();
    }

    connectEvents() {
        this.refreshButton.addEventListener(
            "click",
            () => {
                this.refresh();
            }
        );
    }

    createStatusCard(status) {
        const card = document.createElement("article");

        card.className = "line-status-card";

        card.innerHTML = `
            <span
                class="status-line-number ${status.colour}"
            >
                ${status.number}
            </span>

            <div class="status-route">
                <strong>
                    ${status.firstStation}
                    →
                    ${status.lastStation}
                </strong>

                <small>
                    Metro Line ${status.number}
                </small>
            </div>

            <span
                class="line-condition
                ${status.hasDelay() ? "minor-delay" : ""}"
            >
                ${status.condition}
            </span>
        `;

        return card;
    }

    renderStatuses() {
        this.statusList.innerHTML = "";

        this.statuses.forEach((status) => {
            const card = this.createStatusCard(status);

            this.statusList.appendChild(card);
        });
    }

    createNotice(notice) {
        const noticeElement =
            document.createElement("article");

        noticeElement.className = "service-notice";

        noticeElement.innerHTML = `
            <span
                class="notice-label ${notice.type}"
            >
                ${notice.label}
            </span>

            <div class="notice-content">
                <strong>${notice.title}</strong>

                <p>${notice.description}</p>
            </div>
        `;

        return noticeElement;
    }

    renderNotices() {
        this.noticeList.innerHTML = "";

        this.notices.forEach((notice) => {
            const noticeElement =
                this.createNotice(notice);

            this.noticeList.appendChild(
                noticeElement
            );
        });
    }

    updateTime() {
        const currentTime =
            new Date().toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit"
            });

        this.lastUpdate.textContent =
            "Last updated: " + currentTime;
    }

    refresh() {
        this.refreshButton.textContent =
            "↻ Updating...";

        this.refreshButton.disabled = true;

        setTimeout(() => {
            this.updateTime();

            this.refreshButton.textContent =
                "✓ Status updated";

            setTimeout(() => {
                this.refreshButton.textContent =
                    "↻ Refresh status";

                this.refreshButton.disabled = false;
            }, 1200);
        }, 700);
    }

    render() {
        this.renderStatuses();
        this.renderNotices();
        this.updateTime();
    }
}


class ServiceClock {
    constructor(elementId) {
        this.element = document.getElementById(elementId);

        this.update();

        setInterval(() => {
            this.update();
        }, 1000);
    }

    update() {
        const currentTime = new Date();

        this.element.textContent =
            currentTime.toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit"
            });
    }
}


document.addEventListener("DOMContentLoaded", () => {
    new ServiceController(
        lineStatuses,
        serviceNotices
    );

    new ServiceClock("current-time");
});
