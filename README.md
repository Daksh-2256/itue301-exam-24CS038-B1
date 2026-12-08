# MediSlot Clinic Appointment Booking System

A full-stack clinic appointment booking platform built with React (Vite), Express.js, and MongoDB (Mongoose).

## Prerequisites

- Node.js (v18+ recommended)
- MongoDB running locally (default `mongodb://127.0.0.1:27017/medislot`)

## Setup & Run Instructions

### 1. MongoDB Setup

Start your local MongoDB server (macOS Homebrew example):

```bash
/opt/homebrew/opt/mongodb-community/bin/mongod --config /opt/homebrew/etc/mongod.conf
```

Verify connection:

```bash
mongosh --quiet --eval "db.runCommand({ ping: 1 })"
```

### 2. Backend Setup

1. Navigate to the backend folder and install dependencies:

   ```bash
   cd backend
   npm install
   ```

2. Create `backend/.env` from `backend/.env.example`:

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_jwt_secret_key
   PORT=5001
   ```

   > Note: Port `5001` is used instead of `5000` to avoid colliding with macOS AirPlay Receiver.

3. Seed the `doctors` collection (4 doctors, 1 marked unavailable):

   ```bash
   node seed.js
   ```

4. Start the Express backend:

   ```bash
   node server.js
   ```

   Or using npm:

   ```bash
   npm start
   ```

### 3. Frontend Setup

1. Navigate to the frontend folder and install dependencies:

   ```bash
   cd frontend
   npm install
   ```

2. Create `frontend/.env` from `frontend/.env.example`:

   ```env
   VITE_API_URL=http://localhost:5001/api/v1
   ```

3. Start the Vite development server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:5173` in your browser.

---

## Richardson Maturity Model (Task 3)

This API reaches **Level 2** of the Richardson Maturity Model. It uses distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`), proper HTTP methods (`GET`, `POST`, `PATCH`) matching action semantics, and meaningful HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without HATEOAS hypermedia links (Level 3).

---

## Lazy Loading Bundle Size Comparison (Task 2)

Measured from `npm run build` (`vite build`) inside `/frontend`:

| Build Configuration | Main JS Bundle (`dist/assets/index-*.js`) | Separate `DoctorPanel` Chunk |
| --- | --- | --- |
| Before `React.lazy` (static import) | `176.00 kB` (gzip: `56.78 kB`) | None |
| After `React.lazy` + `Suspense` | `176.51 kB` (gzip: `57.13 kB`) | `DoctorPanel-Bp3JntnO.js` (`0.78 kB`, gzip: `0.47 kB`) |

`DoctorPanel` is split into its own chunk so patients never download doctor-only code unless `/doctor` is opened.

---

## Cache Response-Time Measurement (Task 5)

Measured against `GET /api/v1/doctors` (`node-cache`, 60-second TTL):

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | 45.21 | 3.77 |
| 2 | 27.08 | 1.99 |
| 3 | 8.70 | 10.31 |
| **Average** | **27.00 ms** | **5.36 ms** |

Serving from in-memory `node-cache` eliminated the MongoDB round-trip and reduced average response latency from `27.00 ms` to `5.36 ms` (~5× faster).

---

## Scaling Analysis (Task 5)

If MediSlot runs 3 backend instances behind a load balancer, in-memory `node-cache` diverges across instances (an invalidation on one instance leaves stale doctors cached on the other two), an in-process `EventEmitter` cannot share or retry background jobs across instances or survive restarts, and a read-then-insert slot-clash check has a race condition where two concurrent requests on different instances both pass `findOne` and double-book the slot. To keep the API stateless, replace `node-cache` with a shared Redis cache, replace the local `EventEmitter` with a persistent message queue/broker (e.g., BullMQ on Redis or RabbitMQ), and enforce slot uniqueness atomically in MongoDB using a partial unique index on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }`.
