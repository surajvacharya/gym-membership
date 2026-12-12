# Form Fitness Club — Gym Membership Management System

A small React client and separate Express REST API, following the supplied sample's client/server structure, middleware, JWT authentication, role permissions, JSON responses, and test cases.

## Requirements

- Node.js 18 or newer
- Two terminals

## Run the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Before starting the API, open `backend/.env` and replace `ADMIN_PASSWORD` with a private password of at least 12 characters. Then run:

```powershell
npm run dev
```

API base URL: `http://localhost:5000/api`  
Health check: `GET http://localhost:5000/api/health`

The seeded admin email defaults to `admin@gym.local`; use the password you set in `backend/.env`. The API will not start until an admin password of at least 12 characters is configured. Also replace `JWT_SECRET` in `backend/.env` with a long random value.

## Run the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). To point the client at a different API URL, copy `frontend/.env.example` to `frontend/.env` and change `VITE_API_URL`.

## API routes

| Method | URL | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Check server |
| GET | `/api/plans` | Public | List membership plans |
| POST | `/api/auth/register` | Public | Register a member |
| POST | `/api/auth/login` | Public | Sign in; returns JWT |
| GET | `/api/auth/me` | Member/Admin | Get current account profile |
| PATCH | `/api/auth/me` | Member/Admin | Update current account name |
| GET | `/api/memberships` | Member/Admin | Own memberships / all memberships |
| POST | `/api/memberships` | Member/Admin | Request a membership |
| GET | `/api/memberships/:id` | Owner/Admin | Read one membership |
| PUT | `/api/memberships/:id` | Owner/Admin | Change plan while membership is pending |
| POST | `/api/memberships/:id/renew` | Owner/Admin | Create a pending renewal request |
| PATCH | `/api/memberships/:id/status` | Admin | Set active, rejected or expired |
| DELETE | `/api/memberships/:id` | Owner/Admin | Cancel a membership |
| GET | `/api/admin/members` | Admin | List member accounts |
| GET | `/api/admin/stats` | Admin | Get member and membership counts |

Membership plans: `monthly` (₹2,999), `quarterly` (₹7,999), and `annual` (₹24,999). New membership requests start with `pending` status.

## Test APIs with Postman

1. Start the backend. In Postman, send `GET http://localhost:5000/api/health`; expect `200` and `{ "status": "ok", ... }`.
2. Register a member using `POST http://localhost:5000/api/auth/register`, Body → raw → JSON:

   ```json
   { "name": "Alex Morgan", "email": "alex@example.com", "password": "example123" }
   ```

   Save the returned `token`.
3. Create a membership using `POST http://localhost:5000/api/memberships`, JSON body:

   ```json
   { "planId": "monthly" }
   ```

   Add header `Authorization: Bearer <member-token>`. Expect `201` and `pending` status.
4. Retrieve it with `GET http://localhost:5000/api/memberships`; include the same bearer header. Expect the member's list.
5. For admin checks, sign in at `POST http://localhost:5000/api/auth/login` with `{"email":"admin@gym.local","password":"<the password you set in backend/.env>"}` and copy its token. Use that token for `GET /api/memberships` to see all members and `PATCH /api/memberships/1/status` with JSON `{"status":"active"}` to approve one. Replace `1` with the returned membership ID.
6. Try a protected route without `Authorization` (expect `401`) or the admin status route with a member token (expect `403`).
7. With a member token, send `GET /api/auth/me` to read your profile, then `PATCH /api/auth/me` with `{"name":"Alex M."}` to change its name.
8. While a membership is pending, `PUT /api/memberships/1` with `{"planId":"annual"}` changes its plan. `POST /api/memberships/1/renew` creates a new pending renewal request from that membership.
9. With the admin token, `GET /api/admin/members` lists registered accounts and `GET /api/admin/stats` returns counts for members and membership statuses.

For JSON requests, set `Content-Type: application/json`. Postman can store the JWT in an environment variable and send it as `Bearer {{token}}`.

## Notes

The demo stores users and memberships in memory so it needs no database setup. Data resets when the API process restarts. Passwords are hashed with bcryptjs; authenticated requests use one-day JWTs. CORS allows the frontend URL `http://localhost:5173` by default.
