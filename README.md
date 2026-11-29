# AbsonTech — Enterprise Library Management System (MERN Stack)

A production-quality, full-stack Library Management System built with React, Vite, Node.js, Express, and document-oriented MongoDB persistence with automated stock control, student eligibility checks, 14-day loan schedules, ₹5/day overdue penalty calculation, and visual analytics.

---

## 🚀 Key Features

### 1. Admin Authentication & Role Security
- **JWT Authentication** (`/api/auth/login`, `/api/auth/me`, `/api/auth/profile`, `/api/auth/change-password`).
- **Bcrypt Password Hashing** (secure salt generation).
- **Default Admin Credentials**:
  - **Email**: `admin@library.com`
  - **Password**: `admin123`
- Instant 1-click **Quick Fill Demo Credentials** on the login portal.

### 2. Interactive Admin Dashboard
- **6 Key Metrics**:
  1. Total Book Copies (all copies registered across catalog).
  2. Total Students (registered active/inactive students).
  3. Issued Books (currently in active possession of students).
  4. Overdue Books (loans exceeding scheduled due date).
  5. Available Stock (copies ready for immediate loan).
  6. Total Fines Collected (all-time collected fines in ₹).
- **Recharts Visualizations**:
  - Monthly Circulation Trends (Bar Chart comparing issues vs. returns).
  - Book Return Statistics (Donut/Pie Chart distribution).
  - Most Borrowed Titles (Top 5 leaderboard with book covers).
  - Real-time Audit Timeline (Latest issues, returns, and student registrations).
  - Urgent Overdue Alerts Panel with direct action triggers.

### 3. Book Management Module
- Full CRUD operations with strict inventory consistency:
  - Add, Edit, and Delete books.
  - Safeguard preventing deletion of titles currently checked out.
  - Automatic status tagging: *Available*, *Partially Available*, and *Out of Stock*.
  - Search by Title, Author, ISBN, Publisher, and Category.
  - Filter by Category and Stock Availability.
  - Table View and Responsive Grid Card View.
  - Copy breakdown drawer detailing all current active borrowers.

### 4. Student Management Module
- Complete student lifecycle management:
  - Register student with Roll Number / Student ID, Email, Phone, Department, Course, Year, and Photo.
  - Student borrowing limit verification (default 3 books).
  - Safeguard preventing deletion of students with active loans.
  - Comprehensive **Student Profile Card** showing total lifetime borrows, currently held books, returned books, overdue count, and outstanding fines.

### 5. Book Issue Management
- Automated 3-step check-out flow:
  1. Student Selection with real-time borrowing capacity indicator.
  2. Book Selection displaying remaining stack copies.
  3. 14-day loan period scheduling with automated due date calculation.
- Decrements available inventory atomically upon dispatch.
- Blocks issuing to suspended/inactive students or when copies reach zero.

### 6. Book Return & Fine Management
- Centralized check-in desk for all currently active loans:
  - Search by student name, roll number, or book title.
  - Automated calendar-day difference calculation:
    $$\text{Overdue Days} = \max(0, \text{Return Date} - \text{Due Date})$$
    $$\text{Fine Amount} = \text{Overdue Days} \times ₹5/\text{day}$$
  - No fine charged if returned on or before due date.
  - Settlement modes: *Paid Now* (Cash, UPI, Card, NetBanking), *Leave Unpaid*, or *Waive Fine*.
  - Restores stack inventory immediately upon confirmation.

### 7. Transaction Audit Log & Overdue Watch
- Full chronological history of all circulation transactions.
- Filter tabs: *All Records*, *Currently Issued*, *Returned*, *Overdue Loans*, *Fine Paid*, and *Fine Unpaid*.
- **Export to CSV**: 1-click download of `library_transactions.csv`.
- Dedicated Overdue Watch page with overdue counters and email notification dispatch.

### 8. Analytics & Formal Reports
- **Report 1: Most Borrowed Books** (Top 10 leaderboard with bar chart).
- **Report 2: Monthly Statistics** (Volume area chart of issues and returns).
- **Report 3: Overdue Book Summary** (List of delayed loans and penalty totals).
- **Report 4: Fine Collection Audit** (Generated, collected, and outstanding fines breakdown).
- **Report 5: Student Borrowing Ranking** (Student reading health and activity).
- **Print / Save PDF Mode**: Clean print-optimized layout.

### 9. Categories & Shelves
- Manage academic subject categories (Computer Science, Artificial Intelligence, Database Systems, Software Engineering, etc.).
- Displays live book counts per category.
- Deletion protection preventing removal of categories with active books.

### 10. System Settings & Demo Seeder
- Configure library fine rate (₹ per day), borrowing period (days), and maximum borrowing limit.
- Admin profile photo, name, email, and password updates.
- 1-click **Reset & Reseed Demo Data** button.

---

## 🛠 Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4, Lucide React Icons, Recharts, Context API |
| **Backend** | Node.js, Express.js, TypeScript (`tsx`), REST API architecture |
| **Authentication** | JSON Web Tokens (JWT), Bcrypt password hashing, Bearer auth headers |
| **Database** | Document-oriented Mongoose-style persistence in `/data/library_db.json` with atomicity, indexing, and seeders |

---

## 💻 Local Installation & Setup

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### 1. Clone & Install Dependencies
```bash
git clone <repository-url>
cd library-management-system
npm install
```

### 2. Environment Configuration
Create a `.env` file based on `.env.example`:
```env
PORT=3000
JWT_SECRET=absontech_super_secret_jwt_key_2026
```

### 3. Run Development Server
```bash
npm run dev
```
The application will launch at `http://localhost:3000`.

### 4. Build & Run Production Bundle
```bash
npm run build
npm start
```

---

## ☁️ Deploying on Free Platforms (Render, Koyeb, Railway)

This repository includes a production build script (`vite build` + `esbuild server.ts`), a `/api/health` endpoint, and a `render.yaml` Blueprint for zero-config deployment.

### Option A: Render.com (100% Free Web Service)
1. Push this project to a GitHub repository.
2. Sign in to [Render](https://render.com) → **New +** → **Blueprint** (or **Web Service**).
3. Connect your GitHub repo (`render.yaml` will auto-configure everything, or enter manually):
   - **Build Command**: `npm install --include=dev && npm run build` (or `npm install && npm run build`)
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
   - **Environment Variables**: `NODE_ENV=production`, `JWT_SECRET=<any-long-random-string>`
4. Note: Free tiers spin down after 15 minutes of inactivity and use an ephemeral filesystem. Use **Settings → Backup & Restore** to download/upload JSON snapshots whenever needed.

### Option B: Koyeb / Railway / Fly.io
- **Build Command**: `npm install --include=dev && npm run build`
- **Start Command**: `npm start`
- **Port**: Uses `process.env.PORT` automatically (defaults to `3000`).

---

## 🔑 Default Credentials
- **Admin Email**: `admin@library.com`
- **Password**: `admin123`
