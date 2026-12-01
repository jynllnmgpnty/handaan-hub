# Handaan Hub

**Tagline:** *Everything your handaan needs, from your barangay.*

Handaan Hub is a barangay-level celebration equipment rental marketplace built for **IT 412 – Platform Technologies Final Project**. It connects **Hosts** (people or organizations planning fiestas, birthdays, weddings, wakes, school activities, or church events) with **Lenders** (households and local rental businesses) under **Admin** oversight.

---

## 1. Technology Stack

- **Backend:** Node.js, Express.js
- **Frontend:** HTML5, CSS3, JavaScript (ES6+), Bootstrap 5
- **Database:** Supabase PostgreSQL (`pg` driver with ACID transactions + Row Level Security)
- **Authentication & Security:** `bcryptjs`, `jsonwebtoken` (HTTP-only cookies + Bearer token), `helmet`, `cors`, `express-rate-limit`, `multer`
- **Deployment & Testing:** Render (PaaS), GitHub, Postman, Node.js Test Runner + Supertest

---

## 2. System Architecture

```mermaid
flowchart LR
  Browser["Web Browser / Postman"] -->|"HTTPS / REST JSON"| Express["Express.js Server (Render PaaS)"]
  Express -->|"Auth & RBAC Middleware"| Controllers["Controllers & Services"]
  Controllers -->|"Parameterized SQL + Transactions"| Supabase["Supabase PostgreSQL (Cloud DB)"]
  Express -->|"Static Views & Assets"| Views["Bootstrap 5 UI (Public, Host, Lender, Admin)"]
```

---

## 3. Database ERD (Supabase PostgreSQL)

```mermaid
erDiagram
  users ||--o{ equipment : "owns (lender_id)"
  equipment_categories ||--o{ equipment : "categorizes"
  users ||--o{ bookings : "requests (host_id)"
  equipment ||--o{ bookings : "reserved in"
  bookings ||--o| payments : "paid via"
  bookings ||--o| reviews : "reviewed in"
  users ||--o{ notifications : "receives"
  users ||--o{ audit_logs : "performs"
  users ||--o{ reports : "submits"
```

---

## 4. Demo Accounts (Sample Data)

All seeded accounts in `database/seed.sql` use the password: **`Handaan2026!`**

| Role | Name | Email | Barangay (Tanauan City, Batangas) |
| :--- | :--- | :--- | :--- |
| **Admin** | Barangay Admin Cruz | `admin@handaanhub.ph` | Brgy. Poblacion |
| **Host** | Maria Santos | `maria.host@handaanhub.ph` | Brgy. Darasa |
| **Host** | Juan Dela Cruz | `juan.host@handaanhub.ph` | Brgy. Trapiche |
| **Lender** | Reyes Family Party Rentals | `reyes.rentals@handaanhub.ph` | Brgy. Sambat |
| **Lender** | Liza Barangay Events & Gear | `liza.party@handaanhub.ph` | Brgy. Ambulong |

---

## 5. Local Setup Instructions

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```
2. **Create a Supabase PostgreSQL project:**
   - Go to [Supabase](https://supabase.com/), create a project, and copy the PostgreSQL Connection String (URI) from **Project Settings → Database**.
3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Set `DATABASE_URL` to your Supabase connection string and set a strong `JWT_SECRET`.
4. **Apply database schema and seed data:**
   You can run the SQL scripts directly in the Supabase SQL Editor (`database/schema.sql` followed by `database/seed.sql`), OR run:
   ```bash
   npm run seed
   ```
5. **Start the server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser. Verify health check at `http://localhost:3000/health`.

---

## 6. REST API Endpoints

All API responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Booking created successfully.",
  "data": {}
}
```

### Health & Auth
- `GET /health` — Server and Supabase PostgreSQL connectivity check
- `POST /api/auth/register` — Register Host or Lender (`201 Created`)
- `POST /api/auth/login` — Authenticate and receive JWT (`200 OK`)
- `POST /api/auth/logout` — Clear session cookie (`200 OK`)
- `GET /api/auth/me` — Current authenticated user (`200 OK`)

### Equipment
- `GET /api/equipment/categories` — List equipment categories
- `GET /api/equipment` — Search, filter (`search`, `category`, `barangay`, `sort`, `availableOnly`)
- `GET /api/equipment/:id` — Equipment details, reviews, and reserved dates
- `POST /api/equipment` — Create listing (Lender/Admin, multipart image supported)
- `PATCH /api/equipment/:id` — Update or deactivate listing (Owner/Admin)
- `DELETE /api/equipment/:id` — Deactivate listing if no active bookings

### Bookings
- `GET /api/bookings` — Role-scoped bookings list
- `POST /api/bookings` — Create booking with server-side cost calculation and overlap/quantity locking (`201 Created`, `409 Conflict` if overbooked)
- `GET /api/bookings/:id` — Booking details with ownership check
- `PATCH /api/bookings/:id/status` — Role-checked booking status transitions

### Payments, Reviews, Users & Admin
- `GET /api/payments`, `POST /api/payments`, `PATCH /api/payments/:id/verify`
- `GET /api/reviews`, `POST /api/reviews`
- `GET /api/users/profile`, `PATCH /api/users/profile`
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `PATCH /api/admin/equipment/:id/status`, `POST /api/admin/categories`, `GET /api/admin/audit-logs`, `GET /api/admin/reports`, `PATCH /api/admin/reports/:id`

---

## 7. Testing & Postman

- **Automated Tests:** Run `npm test` to execute unit tests (`tests/validators.test.js`) and HTTP/RBAC contract tests (`tests/api.test.js`).
- **Postman Collection:** Import `docs/handaan-hub.postman_collection.json` into Postman, run **3. Auth - Login** to auto-populate `{{token}}`, and test all GET/POST/PATCH workflows.

---

## 8. Render Deployment Instructions

1. Push the repository to **GitHub** (ensure `.env` is ignored via `.gitignore`).
2. Create a new **Web Service** on [Render](https://render.com/) connected to your GitHub repository (or use the included `render.yaml` Blueprint).
3. Configure Build & Start commands:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
4. Add Environment Variables in Render:
   - `NODE_ENV=production`
   - `DB_SSL=true`
   - `DATABASE_URL=<your-supabase-postgresql-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `CORS_ORIGIN=https://<your-render-app>.onrender.com`
5. Deploy and verify `https://<your-render-app>.onrender.com/health` returns `200 OK` with `"database": "connected"`.

---

## 9. PaaS vs. IaaS (Shared Responsibility Model)

Handaan Hub is deployed using **Platform as a Service (PaaS)**—specifically **Render** for Node.js application hosting and **Supabase** for managed PostgreSQL—rather than **Infrastructure as a Service (IaaS)** such as raw AWS EC2 or Google Compute Engine VMs.

| Layer | IaaS (e.g., Raw VM) | PaaS (Render + Supabase) |
| :--- | :--- | :--- |
| **Physical Hardware, Network, Hypervisor** | Cloud Provider | Cloud Provider |
| **Operating System, Patching, Firewall** | **Application Team** | Cloud Provider (Render / Supabase) |
| **Runtime (Node.js) & PostgreSQL Engine** | **Application Team** | Cloud Provider (Managed) |
| **Automated Backups, TLS Certificates, Scaling** | **Application Team** | Cloud Provider (Managed) |
| **Application Code, REST API, Input Validation** | **Application Team** | **Application Team** |
| **Database Schema, RBAC, Secrets (`.env`), Data** | **Application Team** | **Application Team** |

Under the **Shared Responsibility Model**, PaaS shifts OS patching, database engine maintenance, TLS termination, and server provisioning to Render and Supabase, allowing our development team to focus on application logic, secure authentication (`bcryptjs`, JWT), parameterized queries, and role-based access control.
