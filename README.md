# User Management with Authentication

A secure, full-stack **User Management Application** featuring user registration, JWT-based authentication, and administrative batch user controls (block, unblock, and delete). Built with **React** (frontend) and **Node.js/Express** (backend), backed by a **PostgreSQL** database.

---

## 🚀 Features

### 🔐 Authentication & Security
- **User Registration & Login:** Form validation with `express-validator` and password hashing with `bcryptjs` (salt rounds = 10).
- **JWT-Based Session Handling:** Signed JSON Web Tokens with a 24-hour expiration window.
- **Route Protection:** Frontend `<PrivateRoute>` component ensures unauthorized users cannot access `/dashboard`.
- **Database-Level Integrity:** Enforces unique email constraints directly in PostgreSQL (error code `23505`), preventing duplicate registrations at the database level.

### 👥 User Management & Administration
- **User Dashboard Table:** View all registered users with their Name, Email, Status (`active` / `blocked`), Last Login timestamp, and Registration Time.
- **Smart Sorting:** Automatically sorts users by the most recent login first (`ORDER BY last_login DESC NULLS LAST, registration_time ASC`).
- **Batch Selection:** Global "Select All" checkbox and individual checkboxes to perform bulk actions on multiple users simultaneously.
- **Batch Actions:**
  - **Block Users:** Sets status to `blocked` for selected accounts.
  - **Unblock Users:** Restores status to `active` for selected accounts.
  - **Delete Users:** Permanently removes selected accounts from the database (with client-side confirmation prompt).
- **Active Session Invalidation (Immediate Block Enforcement):**
  - Blocked users cannot log in (`403 Account is blocked`).
  - If a user is blocked while logged in, the auth middleware rejects subsequent API calls (`403 User account is blocked`).
  - Axios response interceptors immediately wipe local tokens and redirect blocked or expired users back to the login page.
- **Real-Time UI Feedback:** Responsive notifications powered by `react-toastify`.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, React Router v6, React-Bootstrap, Bootstrap 5, Axios, React-Toastify |
| **Backend** | Node.js, Express.js, PostgreSQL (`pg` pool), JSON Web Token (`jsonwebtoken`), Bcrypt (`bcryptjs`), `express-validator`, `dotenv`, `cors` |
| **Dev Tools** | `concurrently`, `nodemon` |

---

## 📂 Project Structure

```text
.
├── client/                               # React frontend
│   ├── public/
│   │   └── index.html                    # Root HTML file
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.js              # Main dashboard view with header & controls
│   │   │   ├── Login.js                  # Login form component
│   │   │   ├── PrivateRoute.js           # Route protection guard
│   │   │   ├── Register.js               # Registration form component
│   │   │   └── UserTable.js              # Table view with multi-select & batch actions
│   │   ├── contexts/
│   │   │   └── AuthContext.js            # Global authentication state (Context API)
│   │   ├── services/
│   │   │   └── api.js                    # Axios instance, interceptors & API helpers
│   │   ├── App.css                       # Application styling
│   │   ├── App.js                        # App routing & toast container configuration
│   │   └── index.js                      # React application entry point
│   └── package.json                      # Client dependencies & scripts
│
├── server/                               # Node.js Express backend
│   ├── middleware/
│   │   └── auth.js                       # JWT authentication & blocked status middleware
│   ├── routes/
│   │   ├── auth.js                       # Auth endpoints (/register, /login)
│   │   └── users.js                      # User endpoints (get, block, unblock, delete)
│   ├── database.js                       # PostgreSQL connection pool & schema migration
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
| Method | Endpoint | Protected | Description | Request Body |
| :--- | :--- | :---: | :--- | :--- |
| `POST` | `/api/auth/register` | No | Registers a new user | `{ "name": "...", "email": "...", "password": "..." }` |
| `POST` | `/api/auth/login` | No | Authenticates user & returns JWT | `{ "email": "...", "password": "..." }` |

### User Management (`/api/users`)
| Method | Endpoint | Protected | Description | Request Body |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/users` | **Yes** | Fetches all users (sorted by recent login) | *None* |
| `PATCH` | `/api/users/block` | **Yes** | Sets status of selected users to `blocked` | `{ "userIds": [1, 2, ...] }` |
| `PATCH` | `/api/users/unblock` | **Yes** | Sets status of selected users to `active` | `{ "userIds": [1, 2, ...] }` |
| `DELETE` | `/api/users/delete` | **Yes** | Permanently deletes selected users | `{ "userIds": [1, 2, ...] }` |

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

*(Alternatively, run `npm install` inside root, `server/`, and `client/` individually).*

---

### 2️⃣ Configure Environment Variables

Create a `.env` file in the `server` directory:

```bash
cp server/env.example server/.env
```

Open `server/.env` and configure the following variables:

```env
# PostgreSQL connection string (supports hosted DBs like Neon/Supabase/Render)
DATABASE_URL=postgresql://username:password@localhost:5432/user_management_db

# Secret key used for signing JWTs
JWT_SECRET=your_super_secret_jwt_key_here

# Backend server port (default: 5000)
PORT=5000
```

> [!NOTE]
> `server/database.js` connects using `DATABASE_URL` with SSL enabled (`ssl: { rejectUnauthorized: false }`). If you are running a local PostgreSQL instance without SSL, adjust the pool options in `server/database.js` accordingly.

Optional frontend configuration (`client/.env`):
```env
REACT_APP_API_URL=http://localhost:5000/api
```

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
