const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");


const app = express();
const PORT = 8000;

/*
    Administrator information is loaded from .env.
    The real password is not stored in the source code.
*/

const ADMIN_NAME = process.env.ADMIN_NAME;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (
    !ADMIN_NAME ||
    !ADMIN_EMAIL ||
    !ADMIN_PASSWORD
) {
    console.error(
        "Administrator settings are missing."
    );

    console.error(
        "Start the server using: npm start"
    );

    process.exit(1);
}


/*
    Creates or opens the SQLite database.

    The database file will be created automatically
    in the project folder.
*/

const database = new DatabaseSync(
    path.join(__dirname, "metro.db")
);


app.use(express.json());
/*
    Only public website files can be accessed
    through the browser.

    server.js, metro.db, package.json and node_modules
    are not publicly available.
*/

app.get(
    ["/", "/index.html"],
    (request, response) => {
        response.sendFile(
            path.join(__dirname, "index.html")
        );
    }
);

app.use(
    "/css",
    express.static(
        path.join(__dirname, "css")
    )
);

app.use(
    "/js",
    express.static(
        path.join(__dirname, "js")
    )
);

app.use(
    "/pages",
    express.static(
        path.join(__dirname, "pages")
    )
);


/*
    Active sessions are stored in memory.

    This is suitable for an academic prototype.
*/

const sessions = new Map();


/* ---------- Database tables ---------- */

database.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS timetable (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        route TEXT NOT NULL,
        day_type TEXT NOT NULL,
        direction TEXT NOT NULL,
        departure_time TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS line_status (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        route TEXT NOT NULL UNIQUE,
        condition TEXT NOT NULL,
        message TEXT
    );
`);


/* ---------- Default administrator ---------- */

function createDefaultAdministrator() {
    /*
        Find an existing administrator regardless
        of the previously used email address.
    */

    const existingAdministrator = database
        .prepare(`
            SELECT id
            FROM users
            WHERE role = 'admin'
            LIMIT 1
        `)
        .get();

    const passwordHash = bcrypt.hashSync(
        ADMIN_PASSWORD,
        12
    );

    if (existingAdministrator) {
        /*
            Update the existing administrator using
            the current values from the .env file.
        */

        database
            .prepare(`
                UPDATE users
                SET
                    name = ?,
                    email = ?,
                    password_hash = ?,
                    role = 'admin'
                WHERE id = ?
            `)
            .run(
                ADMIN_NAME,
                ADMIN_EMAIL.trim().toLowerCase(),
                passwordHash,
                existingAdministrator.id
            );

        console.log(
            "Administrator account updated."
        );

        return;
    }

    database
        .prepare(`
            INSERT INTO users (
                name,
                email,
                password_hash,
                role
            )
            VALUES (?, ?, ?, ?)
        `)
        .run(
            ADMIN_NAME,
            ADMIN_EMAIL.trim().toLowerCase(),
            passwordHash,
            "admin"
        );

    console.log(
        "Administrator account created."
    );
}


/* ---------- Initial timetable ---------- */

const routeSettings = {
    "1": {
        weekdayStart: "04:55",
        weekdayInterval: 12,
        weekendStart: "05:20",
        weekendInterval: 18
    },

    "3": {
        weekdayStart: "05:05",
        weekdayInterval: 16,
        weekendStart: "05:35",
        weekendInterval: 22
    },

    "7": {
        weekdayStart: "05:10",
        weekdayInterval: 13,
        weekendStart: "05:40",
        weekendInterval: 19
    },

    "15": {
        weekdayStart: "05:18",
        weekdayInterval: 14,
        weekendStart: "05:42",
        weekendInterval: 20
    },

    "18": {
        weekdayStart: "05:25",
        weekdayInterval: 15,
        weekendStart: "05:55",
        weekendInterval: 21
    },

    "22": {
        weekdayStart: "04:45",
        weekdayInterval: 18,
        weekendStart: "05:15",
        weekendInterval: 25
    }
};


function generateTimes(startTime, interval) {
    const parts = startTime.split(":");

    let hours = Number(parts[0]);
    let minutes = Number(parts[1]);

    const times = [];

    while (
        hours < 23 ||
        (hours === 23 && minutes <= 30)
    ) {
        times.push(
            String(hours).padStart(2, "0") +
            ":" +
            String(minutes).padStart(2, "0")
        );

        minutes += interval;

        if (minutes >= 60) {
            hours += Math.floor(minutes / 60);
            minutes = minutes % 60;
        }
    }

    return times;
}


function createInitialTimetable() {
    const timetableCount = database
        .prepare(`
            SELECT COUNT(*) AS amount
            FROM timetable
        `)
        .get();

    if (timetableCount.amount > 0) {
        return;
    }

    const insertDeparture = database.prepare(`
        INSERT INTO timetable (
            route,
            day_type,
            direction,
            departure_time
        )
        VALUES (?, ?, ?, ?)
    `);

    for (const route in routeSettings) {
        const settings = routeSettings[route];

        const weekdayTimes = generateTimes(
            settings.weekdayStart,
            settings.weekdayInterval
        );

        const weekendTimes = generateTimes(
            settings.weekendStart,
            settings.weekendInterval
        );

        ["forward", "reverse"].forEach(
            (direction) => {
                weekdayTimes.forEach((time) => {
                    insertDeparture.run(
                        route,
                        "weekday",
                        direction,
                        time
                    );
                });

                weekendTimes.forEach((time) => {
                    insertDeparture.run(
                        route,
                        "weekend",
                        direction,
                        time
                    );
                });
            }
        );
    }

    console.log("Initial timetable created.");
}


/* ---------- Initial line statuses ---------- */

function createInitialStatuses() {
    const statusCount = database
        .prepare(`
            SELECT COUNT(*) AS amount
            FROM line_status
        `)
        .get();

    if (statusCount.amount > 0) {
        return;
    }

    const insertStatus = database.prepare(`
        INSERT INTO line_status (
            route,
            condition,
            message
        )
        VALUES (?, ?, ?)
    `);

    ["1", "3", "7", "15", "18", "22"].forEach(
        (route) => {
            const condition =
                route === "15"
                    ? "MINOR DELAY"
                    : "ON TIME";

            const message =
                route === "15"
                    ? "Delay up to 2 minutes"
                    : "Operating normally";

            insertStatus.run(
                route,
                condition,
                message
            );
        }
    );
}


createDefaultAdministrator();
createInitialTimetable();
createInitialStatuses();


/* ---------- Authentication helpers ---------- */

function createSession(user) {
    const token = crypto.randomUUID();

    sessions.set(token, {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    });

    return token;
}


function requireAuthentication(
    request,
    response,
    next
) {
    const authorization =
        request.headers.authorization;

    if (
        !authorization ||
        !authorization.startsWith("Bearer ")
    ) {
        return response.status(401).json({
            message: "Authentication required."
        });
    }

    const token = authorization.substring(7);
    const user = sessions.get(token);

    if (!user) {
        return response.status(401).json({
            message: "Invalid or expired session."
        });
    }

    request.user = user;
    request.token = token;

    next();
}


function requireAdministrator(
    request,
    response,
    next
) {
    requireAuthentication(
        request,
        response,
        () => {
            if (request.user.role !== "admin") {
                return response.status(403).json({
                    message:
                        "Administrator access required."
                });
            }

            next();
        }
    );
}


/* ---------- Registration ---------- */

app.post("/api/auth/register", (request, response) => {
    const { name, email, password } = request.body;

    if (
        !name ||
        !email ||
        !password ||
        password.length < 4
    ) {
        return response.status(400).json({
            message:
                "Name, valid email and password are required."
        });
    }

    const normalizedEmail =
        email.trim().toLowerCase();

    const existingUser = database
        .prepare(`
            SELECT id
            FROM users
            WHERE email = ?
        `)
        .get(normalizedEmail);

    if (existingUser) {
        return response.status(409).json({
            message:
                "An account with this email already exists."
        });
    }

    const passwordHash = bcrypt.hashSync(
        password,
        12
    );

    const result = database
        .prepare(`
            INSERT INTO users (
                name,
                email,
                password_hash,
                role
            )
            VALUES (?, ?, ?, 'user')
        `)
        .run(
            name.trim(),
            normalizedEmail,
            passwordHash
        );

    const user = {
        id: Number(result.lastInsertRowid),
        name: name.trim(),
        email: normalizedEmail,
        role: "user"
    };

    const token = createSession(user);

    response.status(201).json({
        token,
        user
    });
});


/* ---------- Login ---------- */

app.post("/api/auth/login", (request, response) => {
    const { email, password } = request.body;

    if (!email || !password) {
        return response.status(400).json({
            message: "Email and password are required."
        });
    }

    const user = database
        .prepare(`
            SELECT
                id,
                name,
                email,
                password_hash,
                role
            FROM users
            WHERE email = ?
        `)
        .get(email.trim().toLowerCase());

    if (
        !user ||
        !bcrypt.compareSync(
            password,
            user.password_hash
        )
    ) {
        return response.status(401).json({
            message: "Incorrect email or password."
        });
    }

    const publicUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    };

    const token = createSession(publicUser);

    response.json({
        token,
        user: publicUser
    });
});


/* ---------- Logout ---------- */

app.post(
    "/api/auth/logout",
    requireAuthentication,
    (request, response) => {
        sessions.delete(request.token);

        response.json({
            message: "Logged out successfully."
        });
    }
);


/* ---------- Current user ---------- */

app.get(
    "/api/auth/me",
    requireAuthentication,
    (request, response) => {
        response.json({
            user: request.user
        });
    }
);


/* ---------- Public timetable ---------- */

app.get("/api/timetable", (request, response) => {
    const route = request.query.route;
    const dayType = request.query.day;
    const direction = request.query.direction;

    if (!route || !dayType || !direction) {
        return response.status(400).json({
            message:
                "Route, day and direction are required."
        });
    }

    const departures = database
        .prepare(`
            SELECT
                id,
                route,
                day_type,
                direction,
                departure_time
            FROM timetable
            WHERE route = ?
              AND day_type = ?
              AND direction = ?
            ORDER BY departure_time
        `)
        .all(route, dayType, direction);

    response.json({
        departures
    });
});


/* ---------- Administrator: add departure ---------- */

app.post(
    "/api/admin/timetable",
    requireAdministrator,
    (request, response) => {
        const {
            route,
            dayType,
            direction,
            departureTime
        } = request.body;

        if (
            !route ||
            !dayType ||
            !direction ||
            !departureTime
        ) {
            return response.status(400).json({
                message: "All timetable fields are required."
            });
        }

        const result = database
            .prepare(`
                INSERT INTO timetable (
                    route,
                    day_type,
                    direction,
                    departure_time
                )
                VALUES (?, ?, ?, ?)
            `)
            .run(
                route,
                dayType,
                direction,
                departureTime
            );

        response.status(201).json({
            id: Number(result.lastInsertRowid),
            message: "Departure added."
        });
    }
);


/* ---------- Administrator: edit departure ---------- */

app.put(
    "/api/admin/timetable/:id",
    requireAdministrator,
    (request, response) => {
        const { departureTime } = request.body;

        if (!departureTime) {
            return response.status(400).json({
                message: "Departure time is required."
            });
        }

        database
            .prepare(`
                UPDATE timetable
                SET departure_time = ?
                WHERE id = ?
            `)
            .run(
                departureTime,
                request.params.id
            );

        response.json({
            message: "Departure updated."
        });
    }
);


/* ---------- Administrator: delete departure ---------- */

app.delete(
    "/api/admin/timetable/:id",
    requireAdministrator,
    (request, response) => {
        database
            .prepare(`
                DELETE FROM timetable
                WHERE id = ?
            `)
            .run(request.params.id);

        response.json({
            message: "Departure deleted."
        });
    }
);


/* ---------- Public service status ---------- */

app.get("/api/status", (request, response) => {
    const statuses = database
        .prepare(`
            SELECT
                route,
                condition,
                message
            FROM line_status
            ORDER BY CAST(route AS INTEGER)
        `)
        .all();

    response.json({
        statuses
    });
});


/* ---------- Administrator: edit line status ---------- */

app.put(
    "/api/admin/status/:route",
    requireAdministrator,
    (request, response) => {
        const { condition, message } = request.body;

        if (!condition || !message) {
            return response.status(400).json({
                message:
                    "Condition and message are required."
            });
        }

        database
            .prepare(`
                UPDATE line_status
                SET condition = ?, message = ?
                WHERE route = ?
            `)
            .run(
                condition,
                message,
                request.params.route
            );

        response.json({
            message: "Line status updated."
        });
    }
);


/* ---------- Start server ---------- */

app.listen(PORT, () => {
    console.log("");
    console.log("Rīga Metro server is running.");
    console.log(
        `Open: http://localhost:${PORT}`
    );
    console.log("");
});
