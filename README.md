# Rīga Metro Information Board Management System

A web-based academic project that represents Riga public transport routes as a metro-style information system.

## Main Features

- Live information board
- Search by line, destination and station
- Relative and exact arrival times
- Working-day and weekend timetables
- Multiple Metro lines and directions
- Metro-style network overview
- Service status notifications
- User registration and login
- Password hashing
- Administrator role
- Timetable management
- Line status management
- SQLite database
- Responsive interface

## Technologies

- HTML5
- CSS3
- JavaScript
- Node.js
- Express.js
- SQLite
- bcryptjs

## Project Structure

```text
metro-information-board/
├── css/
│   └── style.css
├── js/
│   ├── admin.js
│   ├── app-database.js
│   ├── data.js
│   ├── network.js
│   ├── service.js
│   └── timetable.js
├── pages/
│   ├── admin/
│   │   └── index.html
│   ├── network.html
│   ├── service.html
│   └── timetable.html
├── .env.example
├── .gitignore
├── index.html
├── package.json
└── server.js
## Clone Repository

```bash
git clone https://github.com/bebrraa/metro-information-board.git
cd metro-information-board
npm install
cp .env.example .env
npm start
