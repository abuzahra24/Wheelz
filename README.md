# Wheelz — Car Rental Website Demo

Wheelz is a responsive car-rental website concept for exploring vehicle listings around Alexandria, Egypt. This repository is published as a **portfolio demonstration**, not as a real car-rental or booking service.

> **Demo notice:** Vehicle listings and sample reviews are fictional. Booking, customer-account, payment, and fleet-management actions are not real services. Do not submit real personal information or payment details.

## Live Demo

Deployment URL: _Add your Render URL after deployment._

## Screenshots

### Home
![Wheelz home — light theme](screenshots/home-light.png)
![Wheelz home — dark theme](screenshots/home-dark.png)

### Vehicle listings
![Vehicle listings — light theme](screenshots/results-light.png)
![Vehicle listings — dark theme](screenshots/results-dark.png)

### Vehicle details
![Vehicle details — light theme](screenshots/vehicle-light.png)
![Vehicle details — dark theme](screenshots/vehicle-dark.png)

### Fleet interface concept
![Fleet interface — light theme](screenshots/manage-light.png)
![Fleet interface — dark theme](screenshots/manage-dark.png)

## Features

- Responsive landing page with light and dark themes.
- Vehicle catalogue with filtering and sorting.
- Individual vehicle detail pages.
- Rental quote and booking-flow interface for UI demonstration.
- Browser-local prototype interactions for selected account and saved-car screens.
- Express API providing read-only vehicle catalogue data from MongoDB.
- Fictional sample vehicle dataset for demonstration.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Hosting | Render |
| Environment | dotenv |

## Project Structure

```text
Wheelz/
├── backend/
│   ├── models/
│   │   └── Vehicle.js
│   ├── data.js
│   ├── seed.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   └── *.html
├── screenshots/
├── render.yaml
├── .gitignore
└── README.md
```

## Run Locally

### Requirements

- Node.js 18 or newer
- npm
- MongoDB local instance or MongoDB Atlas database

### 1. Install dependencies

```bash
npm install
```

### 2. Configure MongoDB

Create `backend/.env` from the example file.

**Windows PowerShell**
```powershell
Copy-Item backend/.env.example backend/.env
```

**macOS / Linux**
```bash
cp backend/.env.example backend/.env
```

Set `MONGO_URI` to your own MongoDB connection string. Never commit `.env` or share database credentials.

### 3. Seed fictional vehicle listings

```bash
npm run seed
```

**Important:** The seed script replaces the contents of the `vehicles` collection. Use a dedicated demo database only. It does not seed customer or booking records.

### 4. Start the server

```bash
npm run dev
```

Open `http://localhost:5000`. The health endpoint is `http://localhost:5000/health`.

## Read-only API

Base URL: `/api`

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/vehicles` | List fictional vehicles; supports category, pickup, gearbox, type, and maxRate filters |
| GET | `/vehicles/:id` | Get one vehicle by slug or MongoDB ID |

All write operations are intentionally blocked in this public portfolio build. Booking endpoints are disabled, and the fleet-management page is not publicly accessible.

## Deploy on Render + MongoDB Atlas

1. Create a dedicated MongoDB Atlas database for this demo.
2. Create a database user with access only to that database.
3. Restrict Atlas network access to the hosting provider's supported outbound IPs where practical. Avoid opening database access broadly unless required by the provider's documented setup.
4. Push this repository to GitHub.
5. In Render, create a **Web Service** from the GitHub repository. The included `render.yaml` can be used as the deployment blueprint.
6. Set the `MONGO_URI` environment variable in Render. Do not put it in source code or commit it.
7. Deploy, then check `/health` and `/api/vehicles`.
8. Run `npm run seed` once against the demo database to add the fictional vehicle catalogue.

Render configuration: `buildCommand: npm install`, `startCommand: npm start`, health check: `/health`.

## Security Scope

This repository is deliberately restricted to a read-only public showcase:

- Only vehicle catalogue reads are exposed by the backend.
- Booking API routes are disabled; no customer booking records are seeded.
- Vehicle create, update, and delete operations are disabled.
- The fleet-management HTML page is blocked by the server.
- Database credentials are read from environment variables.
- The sample dataset contains fictional listings.
- Sign-in and account screens are UI prototypes using browser-local storage, not production authentication.

Do not use this code to accept real bookings, identity documents, payments, or customer data. A production service would need server-side authentication, role-based authorization, secure booking ownership checks, input validation, CSRF protections where applicable, rate limiting, audit logging, and a payment provider integration.

## License

No open-source license has been added. All rights are reserved by default.
