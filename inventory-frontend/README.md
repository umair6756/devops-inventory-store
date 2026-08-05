# 🖥️ InventoryMS — Frontend (Admin Dashboard)

A modern, dark-themed React admin dashboard for the Inventory Management System backend (8-microservice Node.js/Express/MySQL API).

## Tech Stack
- **React 18** + **Vite 5**
- **React Router v6** — routing & protected routes
- **TanStack React Query v5** — server-state, caching, auto-refetch
- **Zustand** (persisted) — auth & UI state
- **React Hook Form** — forms & validation
- **Axios** — API client with auto JWT refresh interceptor
- **Recharts** — dashboard charts
- **Lucide React** — icons
- **React Hot Toast** — notifications
- Plain CSS with CSS variables — dark theme, no Tailwind required

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure API URL
cp .env.example .env
# edit VITE_API_BASE_URL if your API Gateway runs elsewhere

# 3. Start dev server (http://localhost:5173)
npm run dev

# 4. Build for production
npm run build
npm run preview
```

> ⚠️ Make sure the backend (API Gateway on port 3000 + all 8 microservices) is running first. See the backend README for setup.

## Environment Variables (`.env`)

```env
VITE_API_BASE_URL=http://localhost:3000   # API Gateway URL
VITE_API_TIMEOUT=30000
VITE_APP_NAME=InventoryMS
VITE_DEFAULT_PAGE_SIZE=10
```

## Default Login
```
Email:    admin@inventoryms.com
Password: Admin@123456
```

## Project Structure

```
src/
├── api/                 # Axios instance + one module per backend service
│   ├── axios.js         # Base instance + JWT refresh interceptor
│   ├── auth.js  users.js  products.js  inventory.js
│   ├── orders.js  suppliers.js  analytics.js  notifications.js  files.js
├── store/
│   ├── authStore.js      # Zustand: user, tokens, role helpers (persisted)
│   └── uiStore.js         # Sidebar collapse state
├── components/
│   ├── common/           # Button, Modal, Badge, Pagination, SearchBar,
│   │                      # StatCard, EmptyState, ConfirmModal, ImageUpload, Spinner
│   └── layout/           # Sidebar, Topbar, AppLayout, ProtectedRoute
├── pages/
│   ├── auth/Login.jsx
│   ├── dashboard/Dashboard.jsx        # KPIs + charts (Recharts)
│   ├── products/                      # CRUD + image upload
│   ├── categories/                    # CRUD (hierarchical)
│   ├── inventory/                     # Stock add/remove/adjust per warehouse
│   ├── orders/                        # Sales orders + line items + status flow
│   ├── suppliers/                     # Supplier CRUD
│   ├── purchase-orders/               # PO CRUD + receiving
│   ├── analytics/                     # Sales / Inventory / Supplier reports
│   ├── notifications/                 # In-app notification center
│   ├── users/                         # User management (admin/manager)
│   └── settings/                      # Profile, password, security
├── utils/
│   ├── format.js        # currency, date, number formatters
│   └── helpers.js        # status→badge map, error extraction, constants
├── styles/index.css      # Design tokens (CSS vars) + utility classes
├── App.jsx                # Routes + React Query provider + Toaster
└── main.jsx
```

## Features

### 🔐 Authentication
- JWT login with auto-refresh on 401 (silent token rotation)
- Persisted session via Zustand + localStorage
- Role-based route guards (`admin`, `manager`, `staff`, `viewer`)

### 📊 Dashboard
- KPI cards: products, orders, revenue, stock value, low-stock alerts
- 12-month revenue area chart
- Orders-by-status pie chart
- Inventory-by-category bar chart
- Recent orders & top products widgets

### 📦 Products & Categories
- Full CRUD with image upload (drag-and-drop → File Service → auto thumbnail)
- Search, filter by category/status, pagination
- Low-stock highlighting inline

### 🏭 Inventory
- Add / Remove / Adjust stock modals (per product + warehouse)
- Live availability (`on hand − reserved`)
- Low-stock / critical badges

### 🛒 Orders & Purchase Orders
- Multi-line order builder with live subtotal calculation
- Auto-fills price/cost from selected product
- Status workflow buttons (pending → confirmed → shipped → delivered…)
- Order/PO detail modal with full item breakdown

### 🚚 Suppliers
- Full CRUD with rating, credit limit, payment terms
- Purchase order linkage

### 📈 Analytics
- Sales report with date-range + group-by (day/week/month)
- Inventory valuation + low-stock report
- Supplier spend & performance report

### 🔔 Notifications
- Unread badge in topbar (polls every 30s)
- Mark read / mark all read / delete
- Filter by read status

### 👤 Users (admin/manager)
- CRUD, role assignment, password reset

### ⚙️ Settings
- Update profile, change password, view security info

## API Integration

All requests go through the **API Gateway** (`VITE_API_BASE_URL`, default `http://localhost:3000`). The gateway proxies to the 8 backend microservices:

| Frontend module        | Backend route            | Service              |
|-------------------------|---------------------------|----------------------|
| `api/auth.js`            | `/api/auth/*`              | Auth Service (3001)  |
| `api/users.js`           | `/api/users/*`             | Auth Service (3001)  |
| `api/products.js`        | `/api/products`, `/api/categories` | Product Service (3002) |
| `api/inventory.js`       | `/api/inventory`, `/api/warehouses`, `/api/stock-transactions` | Inventory Service (3003) |
| `api/orders.js`          | `/api/orders`              | Order Service (3004) |
| `api/suppliers.js`       | `/api/suppliers`, `/api/purchase-orders` | Supplier Service (3005) |
| `api/analytics.js`       | `/api/analytics/*`         | Analytics Service (3006) |
| `api/notifications.js`   | `/api/notifications`       | Notification Service (3007) |
| `api/files.js`           | `/api/files/*`             | File Service (3008)  |

The axios instance automatically:
1. Attaches `Authorization: Bearer <accessToken>` to every request
2. On `401`, calls `/api/auth/refresh` with the stored refresh token, retries the original request, and queues any concurrent requests until the new token is ready
3. On refresh failure, clears storage and redirects to `/login`

## Theming

All colors, spacing, radii, and shadows are defined as CSS variables in `src/styles/index.css` (`:root`). Change `--primary`, `--bg`, `--surface`, etc. to re-theme the entire app.

## Production Build

```bash
npm run build      # outputs to dist/
npm run preview    # serve the production build locally
```

Deploy the `dist/` folder to any static host (Nginx, Vercel, Netlify, S3+CloudFront). Set `VITE_API_BASE_URL` to your production API Gateway URL **before** building (Vite env vars are baked in at build time).
