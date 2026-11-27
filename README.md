# User Management with Authentication

A secure, full-stack **User Management Application** featuring user registration, JWT-based authentication, administrative batch user controls (block, unblock, and delete), profile & security management, and comprehensive UX enhancements. Built with **React** (frontend) and **Node.js/Express** (backend), backed by a **PostgreSQL** database.

---

## 🚀 Features

### 🔐 Authentication & Security
- **User Registration & Login:** Form validation with `express-validator` and password hashing with `bcryptjs` (salt rounds = 10).
- **JWT-Based Session Handling:** Signed JSON Web Tokens with a 24-hour expiration window.
- **Route Protection:** Frontend `<PrivateRoute>` component ensures unauthorized users cannot access `/dashboard`.
- **Rate Limiting & Brute-Force Protection:** Powered by `express-rate-limit`:
  - **Login:** Max 10 attempts per 15 minutes per IP.
  - **Registration:** Max 10 account creations per 15 minutes per IP.
  - **Password Change:** Max 5 attempts per 15 minutes per IP.
- **Database-Level Integrity:** Enforces unique email constraints directly in PostgreSQL (error code `23505`), preventing duplicate registrations at the database level.
- **Case-Insensitive Email Normalization:** Trims whitespace and converts emails to lowercase during registration and authentication.

### 👥 User Management & Administration
- **Live User Dashboard:** Displays registered users with Name, Email, Status (`active` / `blocked`), Last Login timestamp, and Registration Time.
- **Real-Time Search & Status Filtering:** Instant search by name or email, accompanied by status filtering (`All Status`, `Active Only`, `Blocked Only`).
- **Responsive Pagination:** Clean page navigation (Prev, Next, Page numbers) with customizable page sizes (5, 10, or 20 users per page) and dynamic user counters.
- **Smart Action Buttons (Context-Aware States):**
  - **Block Button:** Automatically deactivates (disables) when all selected users are already blocked, with helpful hover tooltips.
  - **Unblock Button:** Automatically deactivates (disables) when all selected users are already active.
  - **Delete Button:** Enables whenever any user is selected.
- **Self-Action Guard (Accidental Lockout Prevention):**
  - Displays a prominent `You` badge next to the currently authenticated user's name in the table.
  - Triggers dedicated warning modals if the user selects their own account for blocking or deletion, warning them of immediate session termination.
- **Custom Confirmation Modals:** Replaced standard browser alerts with modern, responsive React-Bootstrap modals for account deletion and self-action warnings.
- **Active Session Invalidation (Immediate Block Enforcement):**
  - Blocked users cannot log in (`403 Account is blocked`).
  - If a user is blocked while logged in, the auth middleware rejects subsequent API calls (`403 User account is blocked`).
  - Axios response interceptors immediately wipe local tokens and redirect blocked or expired users back to the login page.
- **Smart Profile & Security Modal:**
  - **Edit Profile:** Update full name with duplicate-change detection (save button is disabled unless a genuine change is typed).
  - **Change Password:** In-app password updates with current password verification, minimum length requirements, and mismatch detection.
- **Real-Time UI Feedback:** Non-intrusive notifications positioned in the bottom-right corner powered by `react-toastify`.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, React Router v6, React-Bootstrap, Bootstrap 5, Bootstrap Icons, Axios, React-Toastify |
| **Backend** | Node.js, Express.js, PostgreSQL (`pg` pool), JSON Web Token (`jsonwebtoken`), Bcrypt (`bcryptjs`), `express-validator`, `express-rate-limit`, `dotenv`, `cors` |
| **Dev Tools** | `concurrently`, `nodemon` |

---

## 📂 Project Structure

```text
.
├── client/                               # React frontend
│   ├── public/
│   │   └── index.html                    # Root HTML file with Bootstrap Icons CDN
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.js              # Main dashboard view with header, controls & profile modal
│   │   │   ├── Login.js                  # Login form component with error handling
│   │   │   ├── PrivateRoute.js           # Route protection guard
│   │   │   ├── Register.js               # Registration form component
│   │   │   └── UserTable.js              # Table view with search, filter, pagination, modals & bulk actions
│   │   ├── contexts/
│   │   │   └── AuthContext.js            # Global authentication state (Context API)
│   │   ├── services/
│   │   │   └── api.js                    # Axios instance, interceptors & API helpers
│   │   ├── App.css                       # Application styling & spacious layouts
│   │   ├── App.js                        # App routing & toast container configuration
│   │   └── index.js                      # React application entry point
│   └── package.json                      # Client dependencies & scripts
│
├── server/                               # Node.js Express backend
│   ├── middleware/
│   │   └── auth.js                       # JWT authentication & blocked status middleware
│   ├── routes/
│   │   ├── auth.js                       # Auth endpoints (/register, /login) with rate limiting
│   │   └── users.js                      # User endpoints (get, block, unblock, delete, profile, change-password)
│   ├── database.js                       # PostgreSQL connection pool with auto SSL & local fallback
│   ├── demo-unique-constraint.js         # Script testing database-level unique constraints
│   ├── env.example                       # Example environment variables template
│   ├── index.js                          # Express server entry point
│   └── package.json                      # Server dependencies & scripts
│
├── package.json                          # Root package.json with concurrent dev scripts
└── README.md                             # Project documentation
```

---

## 🔌 API Endpoints

### Authentication (`/api/auth`)
| Method | Endpoint | Protected | Rate Limit | Description | Request Body |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `POST` | `/api/auth/register` | No | 10 / 15m | Registers a new user | `{ "name": "...", "email": "...", "password": "..." }` |
| `POST` | `/api/auth/login` | No | 10 / 15m | Authenticates user & returns JWT | `{ "email": "...", "password": "..." }` |

### User Management & Profile (`/api/users`)
| Method | Endpoint | Protected | Rate Limit | Description | Request Body |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `GET` | `/api/users` | **Yes** | Standard | Fetches all users (sorted by recent login) | *None* |
| `PATCH` | `/api/users/block` | **Yes** | Standard | Sets status of selected users to `blocked` | `{ "userIds": [1, 2, ...] }` |
| `PATCH` | `/api/users/unblock` | **Yes** | Standard | Sets status of selected users to `active` | `{ "userIds": [1, 2, ...] }` |
| `DELETE` | `/api/users/delete` | **Yes** | Standard | Permanently deletes selected users | `{ "userIds": [1, 2, ...] }` |
| `PATCH` | `/api/users/profile` | **Yes** | Standard | Updates current user's full name | `{ "name": "New Name" }` |
| `PATCH` | `/api/users/change-password` | **Yes** | 5 / 15m | Verifies current and sets new password | `{ "currentPassword": "...", "newPassword": "..." }` |

### System (`/api`)
| Method | Endpoint | Protected | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | No | Basic health check endpoint |

---

## ⚙️ Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+ recommended)
- [PostgreSQL](https://www.postgresql.org/) database (local instance or cloud-hosted, e.g., Neon, Supabase, Render)
- npm or yarn

---

### 1️⃣ Clone and Install Dependencies

You can install all dependencies (root, server, and client) at once from the root directory:

```bash
git clone <repo-url>
cd User-management-with-authentication

# Install dependencies across all packages
npm run install-all
```

---

### 2️⃣ Configure Environment Variables

Create a `.env` file in the `server` directory:

```bash
cp server/env.example server/.env
```

Open `server/.env` and configure your database and JWT secret:

```env
# PostgreSQL connection string (supports local Postgres or cloud DBs like Neon/Supabase/Render)
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/user_management_db

# Secret key used for signing JWTs
JWT_SECRET=your_super_secret_jwt_key_here

# Backend server port (default: 5000)
PORT=5000
```

> [!NOTE]
> `server/database.js` automatically detects whether you are using a local instance (`localhost` / `127.0.0.1`) without SSL, or a cloud-hosted PostgreSQL with SSL enabled.

---

### 3️⃣ Running the Application

#### Option A: Run Both Client & Server Concurrently (Recommended)
From the **root directory**, execute:

```bash
npm run dev
```
This runs the Express backend (`http://localhost:5000`) and React frontend (`http://localhost:3000`) concurrently in a single terminal.

#### Option B: Run Server and Client Separately

1. **Start backend server:**
   ```bash
   cd server
   npm run dev    # runs with nodemon for hot-reloading
   ```

2. **Start frontend client:**
   ```bash
   cd client
   npm start      # starts React dev server on http://localhost:3000
   ```

---

### 4️⃣ Database Constraint Demonstration

To verify that the unique email constraint is enforced strictly at the database level:

```bash
node server/demo-unique-constraint.js
```

This script connects to your PostgreSQL database, inspects `information_schema` and `pg_indexes`, and demonstrates PostgreSQL throwing constraint violation error code `23505`.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
