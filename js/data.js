/*
    TransportArrival represents one transport arrival.

    The class stores:
    - route number;
    - transport type;
    - destination;
    - departure stop;
    - platform;
    - minutes before arrival;
    - transport status.
*/

class TransportArrival {
    constructor(
        route,
        type,
        destination,
        stop,
        platform,
        minutes,
        status = "ON TIME"
    ) {
        this.route = route;
        this.type = type;
        this.destination = destination;
        this.stop = stop;
        this.platform = platform;
        this.minutes = minutes;
        this.status = status;
    }

    /*
        Calculates the exact arrival time
        using the current system time.
    */
    getExactTime() {
        const arrivalDate = new Date();

        arrivalDate.setMinutes(
            arrivalDate.getMinutes() + this.minutes
        );

        return arrivalDate.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    /*
        Returns the text displayed in
        the relative arrival-time column.
    */
    getArrivalText() {
        if (this.minutes <= 2) {
            return "SOON";
        }

        return String(this.minutes);
    }

    /*
        Checks whether this transport matches
        the text entered into the search field.
    */
    matchesSearch(searchText) {
        const searchableInformation = `
            ${this.route}
            ${this.type}
            ${this.destination}
            ${this.stop}
            ${this.platform}
        `.toLowerCase();

        return searchableInformation.includes(
            searchText.toLowerCase()
        );
    }
}


/*
    Demonstration transport information.

    Route 15 is the main route of the project:
    Latvijas Universitāte — Ķengarags.
*/

const transportArrivals = [
    new TransportArrival(
        "15",
        "Trolleybus",
        "Ķengarags",
        "Latvijas Universitāte",
        "A",
        2,
        "ON TIME"
    ),

    new TransportArrival(
        "7",
        "Tram",
        "Ķengarags",
        "Centrāltirgus",
        "C",
        5,
        "ON TIME"
    ),

    new TransportArrival(
        "3",
        "Bus",
        "Daugavgrīva",
        "Centrālā stacija",
        "B",
        8,
        "ON TIME"
    ),

    new TransportArrival(
        "15",
        "Trolleybus",
        "Latvijas Universitāte",
        "Višķu iela",
        "A",
        11,
        "DELAY +2"
    ),

    new TransportArrival(
        "1",
        "Tram",
        "Jugla",
        "Merķeļa iela",
        "D",
        14,
        "ON TIME"
    ),

    new TransportArrival(
        "18",
        "Trolleybus",
        "Mežciems",
        "Centrālā stacija",
        "B",
        17,
        "ON TIME"
    ),

    new TransportArrival(
        "22",
        "Bus",
        "Lidosta",
        "Abrenes iela",
        "E",
        21,
        "ON TIME"
    ),

    new TransportArrival(
        "11",
        "Tram",
        "Mežaparks",
        "Centrāltirgus",
        "C",
        26,
        "ON TIME"
    )
];
