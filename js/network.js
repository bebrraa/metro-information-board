/*
    Rīga Metro network management.
*/


class NetworkLine {
    constructor(
        number,
        firstStation,
        lastStation,
        stations,
        colour
    ) {
        this.number = number;
        this.firstStation = firstStation;
        this.lastStation = lastStation;
        this.stations = stations;
        this.colour = colour;
    }

    /*
        Checks whether a line matches the search.
    */
    matchesSearch(searchText) {
        const information = `
            ${this.number}
            ${this.firstStation}
            ${this.lastStation}
            ${this.stations.join(" ")}
        `.toLowerCase();

        return information.includes(
            searchText.toLowerCase()
        );
    }
}


/*
    Network lines and stations.
*/

const networkLines = [
    new NetworkLine(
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
        "line-blue"
    ),

    new NetworkLine(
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
        "line-red"
    ),

    new NetworkLine(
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
        "line-green"
    ),

    new NetworkLine(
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
        "line-orange"
    ),

    new NetworkLine(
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
        "line-blue"
    ),

    new NetworkLine(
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
        "line-green"
    )
];


class NetworkController {
    constructor(lines) {
        this.lines = lines;
        this.searchText = "";

        this.linesContainer =
            document.getElementById("network-lines");

        this.searchInput =
            document.getElementById(
                "network-search-input"
            );

        this.stationCount =
            document.getElementById("station-count");

        this.lineCount =
            document.getElementById("line-count");

        this.selectedRoute =
            document.getElementById("selected-route");

        this.selectedRouteTitle =
            document.getElementById(
                "selected-route-title"
            );

        this.selectedRouteStations =
            document.getElementById(
                "selected-route-stations"
            );

        this.closeRouteButton =
            document.getElementById("close-route");

        this.openTimetable =
            document.getElementById("open-timetable");

        this.connectEvents();
        this.updateStatistics();
        this.renderLines();
    }

    connectEvents() {
        this.searchInput.addEventListener("input", () => {
            this.searchText =
                this.searchInput.value.trim();

            this.renderLines();
        });

        this.closeRouteButton.addEventListener(
            "click",
            () => {
                this.selectedRoute.classList.add(
                    "hidden"
                );
            }
        );
    }

    /*
        Counts all unique station names.
    */
    updateStatistics() {
        const uniqueStations = new Set();

        this.lines.forEach((line) => {
            line.stations.forEach((station) => {
                uniqueStations.add(station);
            });
        });

        this.lineCount.textContent =
            this.lines.length;

        this.stationCount.textContent =
            uniqueStations.size;
    }

    createLineCard(line) {
        const card = document.createElement("button");

        card.type = "button";
        card.className = "network-line-card";

        card.innerHTML = `
            <span
                class="network-line-number ${line.colour}"
            >
                ${line.number}
            </span>

            <span class="network-line-information">
                <small>Metro line</small>

                <strong>
                    ${line.firstStation}
                    <em>→</em>
                    ${line.lastStation}
                </strong>
            </span>

            <span class="station-amount">
                ${line.stations.length} stations ›
            </span>
        `;

        card.addEventListener("click", () => {
            this.showRoute(line);
        });

        return card;
    }

    renderLines() {
        this.linesContainer.innerHTML = "";

        const filteredLines = this.lines.filter(
            (line) => line.matchesSearch(this.searchText)
        );

        if (filteredLines.length === 0) {
            this.linesContainer.innerHTML = `
                <div class="no-network-results">
                    No Metro lines or stations were found.
                </div>
            `;

            return;
        }

        filteredLines.forEach((line) => {
            const card = this.createLineCard(line);

            this.linesContainer.appendChild(card);
        });
    }

    showRoute(line) {
        this.selectedRoute.classList.remove("hidden");

        this.selectedRouteTitle.textContent =
            "Metro Line " +
            line.number +
            ": " +
            line.firstStation +
            " — " +
            line.lastStation;

        this.selectedRouteStations.innerHTML = "";

        line.stations.forEach((station) => {
            const stationElement =
                document.createElement("div");

            stationElement.className =
                "horizontal-station";

            stationElement.innerHTML = `
                <span
                    class="horizontal-station-point"
                ></span>

                <span
                    class="horizontal-station-name"
                >
                    ${station}
                </span>
            `;

            this.selectedRouteStations.appendChild(
                stationElement
            );
        });

        /*
            The selected line number is added to
            the timetable page address.
        */
        this.openTimetable.href =
            "timetable.html?route=" + line.number;

        this.selectedRoute.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }
}


class NetworkClock {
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
    new NetworkController(networkLines);
    new NetworkClock("current-time");
});
