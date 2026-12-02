# GreenCart — Eco-Friendly Online Grocery Portal

A full-stack, production-quality **Online Grocery Portal** built with a nature-inspired eco identity, real MongoDB Atlas persistence (zero mock/dummy data), role-based access control (`ADMIN`, `STORE_MANAGER`, `CUSTOMER`), live Socket.IO + polling updates, and rich Framer Motion animations.

---

## Folder Structure

```text
GROCERY PORTAL/
├── README.md
├── server/                         # Node.js + Express + TypeScript API
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   ├── uploads/                    # Multer product image uploads (auto-created)
│   └── src/
│       ├── app.ts                  # Express app, Helmet, CORS, Rate Limit, Routes
│       ├── server.ts               # HTTP + Socket.IO bootstrap, DB connect & seed
│       ├── config/
│       │   ├── db.ts
│       │   └── env.ts
│       ├── middleware/
│       │   ├── auth.ts             # JWT verify & RBAC (Admin inherits all permissions)
│       │   ├── errorHandler.ts
│       │   ├── upload.ts           # Multer image upload handler
│       │   └── validate.ts         # Zod validation helper
│       ├── models/                 # Mongoose schemas (zero mock data)
│       │   ├── AuditLog.ts
│       │   ├── Cart.ts
│       │   ├── Category.ts
│       │   ├── Coupon.ts
│       │   ├── Inventory.ts
│       │   ├── Newsletter.ts
│       │   ├── Notification.ts
│       │   ├── Order.ts
│       │   ├── Product.ts
│       │   ├── Review.ts
│       │   ├── StoreSettings.ts
│       │   ├── Subscription.ts
│       │   ├── Ticket.ts
│       │   ├── User.ts
│       │   └── Wishlist.ts
│       ├── routes/                 # Modular REST API endpoints
│       ├── scripts/seed.ts
│       ├── services/seedService.ts # Seeds ONLY default Admin, Categories & Settings
│       └── utils/                  # AppError, socket emitter, PDFKit invoice, audit, email
└── client/                         # React + Vite + TypeScript + Tailwind CSS
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── index.css
        ├── types/index.ts
        ├── services/
        │   ├── api.ts              # Axios instance + JWT interceptors
        │   └── socket.ts           # Socket.IO live sync client
        ├── context/
        │   ├── AuthContext.tsx
        │   ├── CartContext.tsx
        │   ├── ProductContext.tsx  # Real-time Socket.IO + polling product sync
        │   └── ThemeContext.tsx    # Light / Dark mode toggle
        ├── components/
        │   ├── EcoDecorations.tsx
        │   ├── Footer.tsx
        │   ├── Header.tsx
        │   ├── ProductCard.tsx
        │   ├── ProtectedRoute.tsx
        │   └── QuickViewModal.tsx
        └── pages/
            ├── HomePage.tsx
            ├── RegisterPage.tsx    # Customer-only registration + basket animation
            ├── LoginPage.tsx       # Unified login + Access Granted animation + OTP reset
            ├── CustomerDashboard.tsx
            ├── ManagerDashboard.tsx
            └── AdminDashboard.tsx  # Full Admin suite + Manager/Customer view switchers
```

---

## Role-Based Access Rules

1. **CUSTOMER (`customer`)**:
   - Can publicly self-register via `/register` (backend rejects any non-customer role with HTTP `403`).
   - Can browse live groceries, manage cart/wishlist, apply coupons, checkout (COD, Stripe test, Razorpay test, Wallet), download PDF invoices, manage recurring subscriptions, earn Green Points, and raise support tickets.
2. **STORE MANAGER (`store_manager`)**:
   - Cannot self-register; created and managed by Admin in the Admin Dashboard.
   - Can update stock, price, discount, and active status of existing products, manage orders, run the delivery Kanban board, log inventory/wastage, request restocks from Admin, and reply to tickets/reviews.
   - **Receives HTTP `403`** if attempting to create or delete grocery products or categories.
3. **ADMIN (`admin`)**:
   - Seeded automatically on first server start from `server/.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
   - Inherits **all** Store Manager and Customer permissions, plus exclusive powers: create/edit/delete/bulk-CSV-import products, manage categories, create/deactivate store managers, block/delete users, issue wallet refunds, manage coupons, view audit logs, and configure store settings.
   - Includes **Switch View** tabs (`Admin Suite`, `Store Manager View`, `Customer View`) directly in the Admin Dashboard.

---

## Setup & Run Instructions

### 1. Prerequisites
- **Node.js** v18+ (tested with v24)
- **MongoDB Atlas** cluster (or local MongoDB URI)

### 2. Configure Backend (`/server`)
```bash
cd server
cp .env.example .env
```
Edit `server/.env` and set your real `MONGODB_URI`, `JWT_SECRET`, and default Admin credentials (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).

Install dependencies and start the server:
```bash
npm install
npm run dev
```
On startup, the server automatically connects to MongoDB, seeds the default Admin account (if none exists), seeds the 9 eco grocery categories, and initializes default store settings. **No fake products are seeded.**

### 3. Configure Frontend (`/client`)
Open a second terminal:
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Visit **`http://localhost:5173`** in your browser.

---

## Live End-to-End Verification Checklist
1. Open `http://localhost:5173` — the Home Page displays a friendly empty state in the Products section until the Admin creates real items.
2. Log in at `/login` using the Admin credentials configured in `server/.env`.
3. In the **Admin Dashboard → Groceries (Create)** tab, create a new grocery item (with uploaded image or image URL).
4. Immediately observe the newly created product appear **live without manual refresh** in both:
   - The **Home Page** Products section (`/#products`)
   - The **Customer Dashboard → Shop Groceries** tab (`/customer?tab=shop`)
5. Register a new Customer at `/register` (observe the basket + leaf confetti animation and auto-redirect to `/login`), place an order, and download the generated PDF invoice.
