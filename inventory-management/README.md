# 🏭 Inventory Management System
**Enterprise-grade Microservices Backend | Node.js + Express + MySQL**

---

## Architecture Overview

```
                    ┌─────────────────────────────┐
                    │        CLIENT / FRONTEND      │
                    └──────────────┬──────────────┘
                                   │  HTTP
                    ┌──────────────▼──────────────┐
                    │         API GATEWAY          │
                    │    Port 3000  (Rate Limit,   │
                    │    JWT Auth, Request Routing) │
                    └──┬───┬───┬───┬───┬───┬───┬──┘
          ┌────────────┘   │   │   │   │   │   └──────────────┐
  ┌───────▼──────┐ ┌───────▼─┐ │ ┌─▼─────────┐ ┌──────────▼──┐
  │  Auth Service│ │ Product │ │ │ Inventory │ │   Order     │
  │   Port 3001  │ │ Service │ │ │  Service  │ │   Service   │
  └──────────────┘ │ Port3002│ │ │ Port 3003 │ │  Port 3004  │
                   └─────────┘ │ └───────────┘ └─────────────┘
          ┌────────────────────┘
  ┌───────▼──────┐ ┌───────────┐ ┌────────────┐ ┌────────────┐
  │  Supplier    │ │ Analytics │ │Notification│ │   File     │
  │  Service     │ │  Service  │ │  Service   │ │  Service   │
  │  Port 3005   │ │ Port 3006 │ │ Port 3007  │ │ Port 3008  │
  └──────────────┘ └─────┬─────┘ └─────┬──────┘ └────────────┘
                          │             │ Email (SMTP)
                    ┌─────▼─────────────▼──────┐
                    │       MySQL Database       │
                    │   inventory_management     │
                    └───────────────────────────┘
```

## Services

| Service          | Port | Description                              |
|------------------|------|------------------------------------------|
| API Gateway      | 3000 | Entry point, JWT auth, rate limiting, proxy |
| Auth Service     | 3001 | User auth, JWT tokens, user management   |
| Product Service  | 3002 | Products, categories, images             |
| Inventory Service| 3003 | Stock levels, warehouses, transactions   |
| Order Service    | 3004 | Sales orders, order lifecycle            |
| Supplier Service | 3005 | Suppliers, purchase orders               |
| Analytics Service| 3006 | Dashboard, reports, activity log         |
| Notification Svc | 3007 | In-app notifications, email alerts       |
| File Service     | 3008 | Image upload, thumbnail generation       |

---

## Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- npm 9+

### 1. Clone & Configure

```bash
# Copy environment config
cp .env.example .env

# Edit .env with your MySQL credentials and other settings
nano .env
```

### 2. Database Setup

```bash
# Create database and tables
mysql -u root -p < shared/database/schema.sql
```

### 3. Install Dependencies

```bash
# Install all service dependencies at once
bash scripts/install-all.sh
```

### 4. Start All Services

```bash
# Development mode (with hot-reload)
npm run dev

# Or start individually
cd api-gateway && npm run dev
cd services/auth-service && npm run dev
# ... etc
```

### 5. Test the API

```bash
# Health check
curl http://localhost:3000/health

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@inventoryms.com","password":"Admin@123456"}'
```

---

## Default Admin Account
```
Email:    admin@inventoryms.com
Password: Admin@123456
```
> ⚠️ Change this password immediately in production!

---

## Key Features

### 🔐 Security
- JWT access tokens (24h) + refresh tokens (7d)
- Role-based access control (admin, manager, staff, viewer)
- Rate limiting (100 req/15min per IP)
- Helmet security headers
- bcrypt password hashing (12 rounds)
- Input validation on all endpoints
- Path traversal protection on file service

### 📦 Product Management
- Full CRUD with SKU & barcode support
- Category hierarchy (parent/child)
- Multi-image support with auto thumbnails
- Full-text search
- Low stock alerts

### 🏭 Inventory
- Multi-warehouse stock tracking
- Stock-in, stock-out, adjustments
- Full transaction history with audit trail
- Reorder level & quantity settings
- Reserved stock tracking

### 🛒 Orders
- Sales orders with full lifecycle management
- Purchase order management
- Payment tracking (partial/full)
- Order status workflow

### 📊 Analytics
- Real-time dashboard
- Sales reports (daily/weekly/monthly)
- Inventory value reports
- Supplier spend analysis
- Activity audit log

### 📁 File Management
- Image upload with sharp optimization
- Auto thumbnail generation (300x300)
- Image resize to max 1200px
- Document uploads
- Organized folder structure

### 🔔 Notifications
- In-app notification system
- Email notifications via SMTP
- Low stock broadcast alerts
- Unread count tracking

---

## API Documentation
See `docs/API_DOCUMENTATION.md` for complete endpoint reference.

---

## Project Structure

```
inventory-management/
├── .env.example               # Environment template
├── package.json               # Root workspace
├── scripts/
│   └── install-all.sh         # Install all dependencies
├── shared/                    # Shared utilities
│   ├── database/
│   │   ├── connection.js      # MySQL pool connection
│   │   └── schema.sql         # Database schema + seeds
│   ├── middlewares/
│   │   ├── auth.middleware.js  # JWT verify + RBAC
│   │   └── error.middleware.js # Global error handler
│   └── utils/
│       ├── response.js        # Standardised API response
│       ├── logger.js          # Winston logger factory
│       └── pagination.js      # Pagination helpers
├── api-gateway/               # Port 3000
│   └── src/app.js
├── services/
│   ├── auth-service/          # Port 3001
│   ├── product-service/       # Port 3002
│   ├── inventory-service/     # Port 3003
│   ├── order-service/         # Port 3004
│   ├── supplier-service/      # Port 3005
│   ├── analytics-service/     # Port 3006
│   ├── notification-service/  # Port 3007
│   └── file-service/          # Port 3008
└── docs/
    └── API_DOCUMENTATION.md
```

---

## Environment Variables

See `.env.example` for the complete list. Key variables:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=inventory_management

JWT_SECRET=your_min_32_char_secret
JWT_EXPIRES_IN=24h

API_GATEWAY_PORT=3000
# ... (each service has its own port)
```

---

## Roles & Permissions

| Action                  | admin | manager | staff | viewer |
|-------------------------|-------|---------|-------|--------|
| View all data           | ✅    | ✅      | ✅    | ✅     |
| Create/Edit products    | ✅    | ✅      | ❌    | ❌     |
| Manage stock            | ✅    | ✅      | ❌    | ❌     |
| Create orders           | ✅    | ✅      | ❌    | ❌     |
| Manage suppliers        | ✅    | ✅      | ❌    | ❌     |
| View analytics          | ✅    | ✅      | ❌    | ❌     |
| Manage users            | ✅    | ❌      | ❌    | ❌     |
| Delete resources        | ✅    | ❌      | ❌    | ❌     |
| System configuration    | ✅    | ❌      | ❌    | ❌     |

---

## Production Checklist

- [ ] Change all default passwords
- [ ] Set strong JWT secrets (min 32 chars)
- [ ] Configure SMTP for email notifications
- [ ] Set `NODE_ENV=production`
- [ ] Enable HTTPS / reverse proxy (nginx)
- [ ] Configure proper CORS origins
- [ ] Set up MySQL backups
- [ ] Configure log rotation
- [ ] Set up process manager (PM2)

## License
MIT
