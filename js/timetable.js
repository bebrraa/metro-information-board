/*
    Rīga Metro timetable management system.
*/


class MetroRoute {
    constructor(
        number,
        firstStation,
        lastStation,
        stations,
        weekdayStart,
        weekdayInterval,
        weekendStart,
        weekendInterval
    ) {
        this.number = number;
        this.firstStation = firstStation;
        this.lastStation = lastStation;
        this.stations = stations;

        this.weekdayStart = weekdayStart;
        this.weekdayInterval = weekdayInterval;

        this.weekendStart = weekendStart;
        this.weekendInterval = weekendInterval;
    }

    getStations(direction) {
        if (direction === "reverse") {
            return [...this.stations].reverse();
        }

        return this.stations;
    }

    getDepartureStation(direction) {
        if (direction === "reverse") {
            return this.lastStation;
        }

        return this.firstStation;
    }

    getDestination(direction) {
        if (direction === "reverse") {
            return this.firstStation;
        }

        return this.lastStation;
    }

    /*
        Generates a full timetable from the first
        departure until 23:30.
    */
    generateTimes(dayType) {
        let startTime;
        let interval;

        if (dayType === "weekend") {
            startTime = this.weekendStart;
            interval = this.weekendInterval;
        } else {
            startTime = this.weekdayStart;
            interval = this.weekdayInterval;
        }

        const timeParts = startTime.split(":");

        let hours = Number(timeParts[0]);
        let minutes = Number(timeParts[1]);

        const times = [];

        while (hours < 23 || (hours === 23 && minutes <= 30)) {
            const formattedHours =
                String(hours).padStart(2, "0");

            const formattedMinutes =
                String(minutes).padStart(2, "0");

            times.push(
                formattedHours + ":" + formattedMinutes
            );

            minutes += interval;

            if (minutes >= 60) {
                hours += Math.floor(minutes / 60);
                minutes = minutes % 60;
            }
        }

        return times;
    }
}


/*
    Metro routes and Latvian station names.
*/

const metroRoutes = {
    "15": new MetroRoute(
        "15",
        "Latvijas Universitāte",
        "Ķengarags",
        [
            "Latvijas Universitāte",
            "Centrālā stacija",
            "Centrāltirgus",
            "Katoļu iela",
            "Mazā Kalna iela",
            "Lomonosova iela",
            "Atpūtas centrs LIDO",
            "Dienvidu tilts",
            "Ķengaraga iela",
            "Prūšu iela",
            "Rušonu iela",
            "Višķu iela",
            "Ķengarags"
        ],
        "05:18",
        14,
        "05:42",
        20
    ),

    "1": new MetroRoute(
        "1",
        "Imanta",
        "Jugla",
        [
            "Imanta",
            "Kleistu iela",
            "Kurzemes prospekts",
            "Botāniskais dārzs",
            "Dzirciema iela",
            "Nacionālais teātris",
            "Centrālā stacija",
            "Tallinas iela",
            "Zemitāna laukums",
            "Teika",
            "Alfa",
            "Jugla"
        ],
        "04:55",
        12,
        "05:20",
        18
    ),

    "3": new MetroRoute(
        "3",
        "Daugavgrīva",
        "Pļavnieki",
        [
            "Daugavgrīva",
            "Bolderāja",
            "Dzirciema iela",
            "Botāniskais dārzs",
            "Nacionālais teātris",
            "Centrālā stacija",
            "Avotu iela",
            "Dārzciema iela",
            "Ilūkstes iela",
            "Pļavnieki"
        ],
        "05:05",
        16,
        "05:35",
        22
    ),

    "7": new MetroRoute(
        "7",
        "Ausekļa iela",
        "Ķengarags",
        [
            "Ausekļa iela",
            "Nacionālais teātris",
            "Aspazijas bulvāris",
            "Autoosta",
            "Centrāltirgus",
            "Mazā Kalna iela",
            "Lomonosova iela",
            "Atpūtas centrs LIDO",
            "Dienvidu tilts",
            "Ķengaraga iela",
            "Prūšu iela",
            "Ķengarags"
        ],
        "05:10",
        13,
        "05:40",
        19
    ),

    "18": new MetroRoute(
        "18",
        "Centrālā stacija",
        "Mežciems",
        [
            "Centrālā stacija",
            "Merķeļa iela",
            "Brīvības iela",
            "Matīsa iela",
            "Purvciems",
            "Mēbeļu nams",
            "Dzelzavas iela",
            "Gaiļezera slimnīca",
            "Mežciems"
        ],
        "05:25",
        15,
        "05:55",
        21
    ),

    "22": new MetroRoute(
        "22",
        "Abrenes iela",
        "Lidosta",
        [
            "Abrenes iela",
            "Centrālā stacija",
            "Autoosta",
            "11. novembra krastmala",
            "Nacionālā bibliotēka",
            "Āgenskalna tirgus",
            "Kalnciema iela",
            "Zolitūdes iela",
            "Lidosta Rīga",
            "Lidosta"
        ],
        "04:45",
        18,
        "05:15",
        25
    )
};


class TimetableController {
    constructor(routes) {
        this.routes = routes;

        this.selectedRoute = "15";
        this.selectedDay = "weekday";
        this.selectedDirection = "forward";

        this.routeSelect =
            document.getElementById("route-select");

        this.directionSelect =
            document.getElementById("direction-select");

        this.weekdayButton =
            document.getElementById("weekday-button");

        this.weekendButton =
            document.getElementById("weekend-button");

        this.stationList =
            document.getElementById("station-list");

        this.stationListTitle =
            document.getElementById("station-list-title");

        this.departureTimes =
            document.getElementById("departure-times");

        this.departureTitle =
            document.getElementById("departure-title");

        this.selectedDayText =
            document.getElementById("selected-day-text");

        this.lineBadge =
            document.querySelector(".line-badge");

        this.pageHeading =
            document.querySelector(".page-title h1");

        this.pageDescription =
            document.querySelector(".page-title p");

        this.connectEvents();
        this.render();
    }

    getCurrentRoute() {
        return this.routes[this.selectedRoute];
    }

    connectEvents() {
        this.routeSelect.addEventListener("change", () => {
            this.selectedRoute = this.routeSelect.value;
            this.selectedDirection = "forward";

            this.render();
        });

        this.directionSelect.addEventListener("change", () => {
            this.selectedDirection =
                this.directionSelect.value;

            this.render();
        });

        this.weekdayButton.addEventListener("click", () => {
            this.selectedDay = "weekday";
            this.render();
        });

        this.weekendButton.addEventListener("click", () => {
            this.selectedDay = "weekend";
            this.render();
        });
    }

    updateDirectionOptions() {
        const route = this.getCurrentRoute();

        this.directionSelect.innerHTML = `
            <option value="forward">
                To ${route.lastStation}
            </option>

            <option value="reverse">
                To ${route.firstStation}
            </option>
        `;

        this.directionSelect.value =
            this.selectedDirection;
    }

    updateDayButtons() {
        if (this.selectedDay === "weekday") {
            this.weekdayButton.classList.add("selected");
            this.weekendButton.classList.remove("selected");
        } else {
            this.weekdayButton.classList.remove("selected");
            this.weekendButton.classList.add("selected");
        }
    }

    updatePageInformation() {
        const route = this.getCurrentRoute();

        this.pageHeading.textContent =
            "Metro Line " + route.number;

        this.pageDescription.textContent =
            route.firstStation + " — " + route.lastStation;

        this.lineBadge.textContent = route.number;

        this.departureTitle.textContent =
            "Departures from " +
            route.getDepartureStation(
                this.selectedDirection
            );

        if (this.selectedDay === "weekday") {
            this.selectedDayText.textContent =
                "Monday–Friday";
        } else {
            this.selectedDayText.textContent =
                "Saturday–Sunday";
        }
    }

    renderStations() {
        const route = this.getCurrentRoute();

        const stations =
            route.getStations(this.selectedDirection);

        const destination =
            route.getDestination(this.selectedDirection);

        this.stationListTitle.textContent =
            "Stations to " + destination;

        this.stationList.innerHTML = "";

        stations.forEach((station, index) => {
            const stationElement =
                document.createElement("div");

            stationElement.className = "metro-station";

            const isTerminal =
                index === 0 ||
                index === stations.length - 1;

            stationElement.innerHTML = `
                <span
                    class="station-point
                    ${isTerminal ? "terminal" : ""}"
                ></span>

                <span class="station-name">
                    ${station}
                </span>
            `;

            this.stationList.appendChild(stationElement);
        });
    }

    renderTimes() {
        const route = this.getCurrentRoute();

        const times =
            route.generateTimes(this.selectedDay);

        this.departureTimes.innerHTML = "";

        times.forEach((time, index) => {
            const timeElement =
                document.createElement("button");

            timeElement.type = "button";
            timeElement.className = "departure-time";
            timeElement.textContent = time;

            if (index < 3) {
                timeElement.classList.add("first");
            }

            this.departureTimes.appendChild(timeElement);
        });
    }

    render() {
        this.updateDirectionOptions();
        this.updateDayButtons();
        this.updatePageInformation();
        this.renderStations();
        this.renderTimes();
    }
}


class PageClock {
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
    const controller =
        new TimetableController(metroRoutes);

    const pageParameters =
        new URLSearchParams(window.location.search);

    const requestedRoute =
        pageParameters.get("route");

    if (requestedRoute && metroRoutes[requestedRoute]) {
        controller.selectedRoute = requestedRoute;
        controller.routeSelect.value = requestedRoute;
        controller.selectedDirection = "forward";
        controller.render();
    }

    new PageClock("current-time");
});


/*
    Database connection for the public timetable.

    This method replaces the original generated timetable
    and loads current departure records from SQLite.
*/

TimetableController.prototype.renderTimes =
    async function () {
        const route = this.getCurrentRoute();

        this.departureTimes.innerHTML = `
            <div class="timetable-loading">
                Loading timetable from database...
            </div>
        `;

        const requestAddress =
            "/api/timetable" +
            "?route=" +
            encodeURIComponent(route.number) +
            "&day=" +
            encodeURIComponent(this.selectedDay) +
            "&direction=" +
            encodeURIComponent(
                this.selectedDirection
            );

        try {
            const response =
                await fetch(requestAddress);

            const result =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    "Could not load timetable."
                );
            }

            this.departureTimes.innerHTML = "";

            if (result.departures.length === 0) {
                this.departureTimes.innerHTML = `
                    <div class="timetable-loading">
                        No departures are available.
                    </div>
                `;

                return;
            }

            result.departures.forEach(
                (departure, index) => {
                    const timeElement =
                        document.createElement(
                            "button"
                        );

                    timeElement.type = "button";

                    timeElement.className =
                        "departure-time";

                    timeElement.textContent =
                        departure.departure_time;

                    if (index < 3) {
                        timeElement.classList.add(
                            "first"
                        );
                    }

                    this.departureTimes.appendChild(
                        timeElement
                    );
                }
            );
        } catch (error) {
            this.departureTimes.innerHTML = `
                <div class="timetable-loading error">
                    ${error.message}
                </div>
            `;
        }
    };
