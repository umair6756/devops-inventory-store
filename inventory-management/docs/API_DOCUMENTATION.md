# Inventory Management System – API Documentation

## Base URL
```
http://localhost:3000
```

## Authentication
All protected endpoints require a Bearer token in the `Authorization` header:
```
Authorization: Bearer <access_token>
```

---

## 1. AUTH SERVICE  (`/api/auth`)

| Method | Endpoint                 | Auth | Description             |
|--------|--------------------------|------|-------------------------|
| POST   | `/api/auth/register`     | No   | Register new user       |
| POST   | `/api/auth/login`        | No   | Login & get tokens      |
| POST   | `/api/auth/refresh`      | No   | Refresh access token    |
| POST   | `/api/auth/logout`       | No   | Logout & revoke token   |
| GET    | `/api/auth/me`           | Yes  | Get current user        |
| PUT    | `/api/auth/me`           | Yes  | Update profile          |
| POST   | `/api/auth/me/change-password` | Yes | Change password   |

### POST /api/auth/login
```json
{ "email": "admin@inventoryms.com", "password": "Admin@123456" }
```
**Response:**
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "name": "System Administrator", "role": "admin" },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

---

## 2. USER MANAGEMENT  (`/api/users`)  — Admin/Manager only

| Method | Endpoint                    | Role    | Description        |
|--------|-----------------------------|---------|--------------------|
| GET    | `/api/users`                | Manager | List all users     |
| POST   | `/api/users`                | Admin   | Create user        |
| GET    | `/api/users/:id`            | Manager | Get user by ID     |
| PUT    | `/api/users/:id`            | Admin   | Update user        |
| DELETE | `/api/users/:id`            | Admin   | Delete user        |
| POST   | `/api/users/:id/reset-password` | Admin | Reset password |

**Query params for GET /api/users:**
- `search` – name/email search
- `role`   – filter by role (admin|manager|staff|viewer)
- `status` – filter by status (active|inactive|suspended)
- `page`, `limit`, `sortBy`, `sortOrder`

---

## 3. PRODUCTS  (`/api/products`)

| Method | Endpoint                    | Role    | Description          |
|--------|-----------------------------|---------|----------------------|
| GET    | `/api/products`             | All     | List products        |
| POST   | `/api/products`             | Manager | Create product       |
| GET    | `/api/products/low-stock`   | All     | Low stock products   |
| GET    | `/api/products/:id`         | All     | Get product + images |
| PUT    | `/api/products/:id`         | Manager | Update product       |
| DELETE | `/api/products/:id`         | Admin   | Delete product       |
| POST   | `/api/products/:id/images`  | Manager | Add product image    |
| DELETE | `/api/products/:id/images/:imageId` | Manager | Remove image |

**Create product body:**
```json
{
  "sku": "PROD-001",
  "name": "Dell Laptop",
  "category_id": 1,
  "supplier_id": 1,
  "brand": "Dell",
  "unit": "piece",
  "cost_price": 50000,
  "selling_price": 65000,
  "tax_rate": 17,
  "description": "High performance laptop",
  "barcode": "1234567890123"
}
```

---

## 4. CATEGORIES  (`/api/categories`)

| Method | Endpoint          | Role    | Description       |
|--------|-------------------|---------|-------------------|
| GET    | `/api/categories` | All     | List categories   |
| POST   | `/api/categories` | Manager | Create category   |
| GET    | `/api/categories/:id` | All | Get category     |
| PUT    | `/api/categories/:id` | Manager | Update category |
| DELETE | `/api/categories/:id` | Admin   | Delete category |

---

## 5. INVENTORY  (`/api/inventory`)

| Method | Endpoint                                          | Role    | Description             |
|--------|---------------------------------------------------|---------|-------------------------|
| GET    | `/api/inventory`                                  | All     | List inventory records  |
| GET    | `/api/inventory/product/:productId`               | All     | Stock by product        |
| POST   | `/api/inventory/add`                              | Manager | Add stock               |
| POST   | `/api/inventory/remove`                           | Manager | Remove stock            |
| POST   | `/api/inventory/adjust`                           | Manager | Adjust to exact qty     |
| PUT    | `/api/inventory/:productId/warehouse/:warehouseId/settings` | Manager | Update reorder settings |

**Add stock body:**
```json
{
  "product_id": 1,
  "warehouse_id": 1,
  "quantity": 100,
  "unit_cost": 50000,
  "type": "purchase",
  "notes": "Initial stock"
}
```

**Query params:**
- `warehouse_id` – filter by warehouse
- `low_stock=true` – only show low stock items
- `search`, `page`, `limit`, `sortBy`, `sortOrder`

---

## 6. WAREHOUSES  (`/api/warehouses`)

| Method | Endpoint             | Role    | Description         |
|--------|----------------------|---------|---------------------|
| GET    | `/api/warehouses`    | All     | List warehouses     |
| POST   | `/api/warehouses`    | Manager | Create warehouse    |
| GET    | `/api/warehouses/:id`| All     | Get warehouse       |
| PUT    | `/api/warehouses/:id`| Manager | Update warehouse    |
| DELETE | `/api/warehouses/:id`| Admin   | Delete warehouse    |

---

## 7. STOCK TRANSACTIONS  (`/api/stock-transactions`)

| Method | Endpoint                     | Role | Description             |
|--------|------------------------------|------|-------------------------|
| GET    | `/api/stock-transactions`    | All  | List all transactions   |

**Query params:**
- `product_id`, `warehouse_id`, `type` (purchase|sale|adjustment|transfer_in|transfer_out|return|damage|expired)
- `search`, `page`, `limit`

---

## 8. ORDERS  (`/api/orders`)

| Method | Endpoint                    | Role    | Description          |
|--------|-----------------------------|---------|----------------------|
| GET    | `/api/orders`               | All     | List orders          |
| POST   | `/api/orders`               | Manager | Create order         |
| GET    | `/api/orders/:id`           | All     | Get order + items    |
| PATCH  | `/api/orders/:id/status`    | Manager | Update order status  |
| PATCH  | `/api/orders/:id/payment`   | Manager | Update payment info  |
| DELETE | `/api/orders/:id`           | Admin   | Delete order         |

**Create order body:**
```json
{
  "order_type": "sale",
  "warehouse_id": 1,
  "customer_name": "John Doe",
  "customer_email": "john@example.com",
  "payment_method": "cash",
  "items": [
    { "product_id": 1, "quantity": 2, "unit_price": 65000, "cost_price": 50000 }
  ]
}
```

---

## 9. SUPPLIERS  (`/api/suppliers`)

| Method | Endpoint             | Role    | Description          |
|--------|----------------------|---------|----------------------|
| GET    | `/api/suppliers`     | All     | List suppliers       |
| POST   | `/api/suppliers`     | Manager | Create supplier      |
| GET    | `/api/suppliers/:id` | All     | Get supplier details |
| PUT    | `/api/suppliers/:id` | Manager | Update supplier      |
| DELETE | `/api/suppliers/:id` | Admin   | Delete supplier      |

---

## 10. PURCHASE ORDERS  (`/api/purchase-orders`)

| Method | Endpoint                         | Role    | Description          |
|--------|----------------------------------|---------|----------------------|
| GET    | `/api/purchase-orders`           | All     | List POs             |
| POST   | `/api/purchase-orders`           | Manager | Create PO            |
| GET    | `/api/purchase-orders/:id`       | All     | Get PO + items       |
| PATCH  | `/api/purchase-orders/:id/status`| Manager | Update PO status     |
| DELETE | `/api/purchase-orders/:id`       | Admin   | Delete PO            |

---

## 11. ANALYTICS  (`/api/analytics`)

| Method | Endpoint                    | Role    | Description            |
|--------|-----------------------------|---------|------------------------|
| GET    | `/api/analytics/dashboard`  | All     | Full dashboard data    |
| GET    | `/api/analytics/sales`      | Manager | Sales report           |
| GET    | `/api/analytics/inventory`  | Manager | Inventory report       |
| GET    | `/api/analytics/suppliers`  | Manager | Supplier report        |
| GET    | `/api/analytics/activity`   | Manager | Activity log           |

**Sales report query params:**
- `from`, `to` – date range (YYYY-MM-DD)
- `group_by`   – day | week | month

---

## 12. NOTIFICATIONS  (`/api/notifications`)

| Method | Endpoint                           | Role    | Description          |
|--------|------------------------------------|---------|----------------------|
| GET    | `/api/notifications`               | All     | Get my notifications |
| GET    | `/api/notifications/unread-count`  | All     | Count unread         |
| POST   | `/api/notifications`               | Manager | Create notification  |
| PATCH  | `/api/notifications/:id/read`      | All     | Mark as read         |
| POST   | `/api/notifications/mark-all-read` | All     | Mark all read        |
| DELETE | `/api/notifications/:id`           | All     | Delete notification  |
| POST   | `/api/notifications/send-email`    | Admin   | Send email           |
| POST   | `/api/notifications/low-stock-alert`| Manager| Send low stock alert|

---

## 13. FILE UPLOAD  (`/api/files`)

| Method | Endpoint                            | Role    | Description            |
|--------|-------------------------------------|---------|------------------------|
| POST   | `/api/files/upload/image/:folder`   | Manager | Upload single image    |
| POST   | `/api/files/upload/images/:folder`  | Manager | Upload multiple images |
| POST   | `/api/files/upload/document/:folder`| Manager | Upload document        |
| GET    | `/api/files/view/:folder/:filename` | Public  | Serve file             |
| GET    | `/api/files/list/:folder`           | Manager | List files in folder   |
| DELETE | `/api/files/:folder/:filename`      | Manager | Delete file            |

**Upload image** (multipart/form-data):
- Field: `image` (for single) or `images` (for multiple)
- Folders: `products`, `avatars`, `documents`

---

## Response Format

All endpoints return a consistent JSON structure:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Success",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "data": { ... },
  "pagination": {
    "total": 100, "page": 1, "limit": 10,
    "totalPages": 10, "hasNextPage": true, "hasPrevPage": false
  }
}
```

**Error response:**
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "errors": [{ "field": "email", "message": "Valid email is required" }]
}
```

---

## HTTP Status Codes

| Code | Meaning                      |
|------|------------------------------|
| 200  | Success                      |
| 201  | Created                      |
| 400  | Bad Request / Validation     |
| 401  | Unauthorized (no/bad token)  |
| 403  | Forbidden (insufficient role)|
| 404  | Resource not found           |
| 409  | Conflict (duplicate)         |
| 429  | Too many requests            |
| 500  | Internal server error        |
| 503  | Service unavailable          |

---

## Default Credentials
```
Email:    admin@inventoryms.com
Password: Admin@123456
Role:     admin
```
