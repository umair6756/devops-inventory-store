CREATE DATABASE IF NOT EXISTS inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE inventory_management;

CREATE TABLE IF NOT EXISTS users (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid       VARCHAR(36)  NOT NULL UNIQUE DEFAULT (UUID()),
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  role       ENUM('admin','manager','staff','viewer') NOT NULL DEFAULT 'staff',
  status     ENUM('active','inactive','suspended')    NOT NULL DEFAULT 'active',
  avatar     VARCHAR(500) NULL,
  phone      VARCHAR(20)  NULL,
  last_login DATETIME     NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email(email), INDEX idx_role(role), INDEX idx_status(status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  token      VARCHAR(512) NOT NULL UNIQUE,
  expires_at DATETIME     NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_token(token(191)), INDEX idx_user_id(user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS categories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(120) NOT NULL UNIQUE,
  description TEXT NULL,
  parent_id   INT UNSIGNED NULL,
  image       VARCHAR(500) NULL,
  status      ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_slug(slug), INDEX idx_parent(parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS suppliers (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code           VARCHAR(20)  NOT NULL UNIQUE,
  company_name   VARCHAR(150) NOT NULL,
  contact_person VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  phone          VARCHAR(30)  NOT NULL,
  address        TEXT NULL,
  city           VARCHAR(100) NULL,
  country        VARCHAR(100) NULL DEFAULT 'Pakistan',
  tax_number     VARCHAR(50)  NULL,
  payment_terms  INT UNSIGNED NULL DEFAULT 30,
  credit_limit   DECIMAL(15,2) UNSIGNED NULL DEFAULT 0.00,
  status         ENUM('active','inactive','blacklisted') NOT NULL DEFAULT 'active',
  rating         DECIMAL(2,1) UNSIGNED NULL,
  notes          TEXT NULL,
  created_by     INT UNSIGNED NOT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_code(code), INDEX idx_status(status), INDEX idx_company(company_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sku               VARCHAR(50)  NOT NULL UNIQUE,
  barcode           VARCHAR(100) NULL UNIQUE,
  name              VARCHAR(200) NOT NULL,
  slug              VARCHAR(220) NOT NULL UNIQUE,
  description       TEXT NULL,
  short_description VARCHAR(500) NULL,
  category_id       INT UNSIGNED NOT NULL,
  supplier_id       INT UNSIGNED NULL,
  brand             VARCHAR(100) NULL,
  unit              VARCHAR(30)  NOT NULL DEFAULT 'piece',
  cost_price        DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  selling_price     DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  tax_rate          DECIMAL(5,2)  UNSIGNED NOT NULL DEFAULT 0.00,
  weight            DECIMAL(10,3) UNSIGNED NULL,
  dimensions        VARCHAR(100) NULL,
  thumbnail         VARCHAR(500) NULL,
  status            ENUM('active','inactive','discontinued') NOT NULL DEFAULT 'active',
  is_featured       TINYINT(1) NOT NULL DEFAULT 0,
  created_by        INT UNSIGNED NOT NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by)  REFERENCES users(id),
  INDEX idx_sku(sku), INDEX idx_barcode(barcode), INDEX idx_category(category_id),
  INDEX idx_status(status), FULLTEXT idx_search(name, description, brand)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_images (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  image_url  VARCHAR(500) NOT NULL,
  alt_text   VARCHAR(200) NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  is_primary TINYINT(1)   NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_product(product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS warehouses (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code       VARCHAR(20)  NOT NULL UNIQUE,
  name       VARCHAR(100) NOT NULL,
  address    TEXT NULL,
  city       VARCHAR(100) NULL,
  country    VARCHAR(100) NULL DEFAULT 'Pakistan',
  manager_id INT UNSIGNED NULL,
  phone      VARCHAR(30)  NULL,
  status     ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_code(code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id         INT UNSIGNED NOT NULL,
  warehouse_id       INT UNSIGNED NOT NULL,
  quantity_on_hand   INT NOT NULL DEFAULT 0,
  quantity_reserved  INT NOT NULL DEFAULT 0,
  reorder_level      INT UNSIGNED NOT NULL DEFAULT 10,
  reorder_quantity   INT UNSIGNED NOT NULL DEFAULT 50,
  max_stock_level    INT UNSIGNED NULL,
  location           VARCHAR(50) NULL,
  last_counted_at    DATETIME NULL,
  created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_product_warehouse(product_id, warehouse_id),
  FOREIGN KEY (product_id)   REFERENCES products(id)   ON DELETE CASCADE,
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
  INDEX idx_product(product_id), INDEX idx_warehouse(warehouse_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS stock_transactions (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference_no    VARCHAR(30)  NOT NULL UNIQUE,
  product_id      INT UNSIGNED NOT NULL,
  warehouse_id    INT UNSIGNED NOT NULL,
  type            ENUM('purchase','sale','adjustment','transfer_in','transfer_out','return','damage','expired') NOT NULL,
  quantity        INT          NOT NULL,
  quantity_before INT          NOT NULL,
  quantity_after  INT          NOT NULL,
  unit_cost       DECIMAL(15,2) NULL,
  total_cost      DECIMAL(15,2) NULL,
  reference_id    INT UNSIGNED NULL,
  reference_type  VARCHAR(20)  NULL,
  notes           TEXT NULL,
  created_by      INT UNSIGNED NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id)   REFERENCES products(id),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (created_by)   REFERENCES users(id),
  INDEX idx_product(product_id), INDEX idx_warehouse(warehouse_id),
  INDEX idx_type(type), INDEX idx_ref_no(reference_no), INDEX idx_created_at(created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number     VARCHAR(30) NOT NULL UNIQUE,
  order_type       ENUM('sale','purchase','transfer') NOT NULL DEFAULT 'sale',
  status           ENUM('pending','confirmed','processing','shipped','delivered','cancelled','returned') NOT NULL DEFAULT 'pending',
  customer_name    VARCHAR(150) NULL,
  customer_email   VARCHAR(150) NULL,
  customer_phone   VARCHAR(30)  NULL,
  supplier_id      INT UNSIGNED NULL,
  warehouse_id     INT UNSIGNED NOT NULL,
  subtotal         DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  tax_amount       DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  discount_amount  DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  shipping_amount  DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  total_amount     DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  paid_amount      DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  payment_status   ENUM('unpaid','partial','paid','refunded') NOT NULL DEFAULT 'unpaid',
  payment_method   ENUM('cash','bank_transfer','cheque','credit','other') NULL,
  shipping_address TEXT NULL,
  notes            TEXT NULL,
  due_date         DATE NULL,
  shipped_at       DATETIME NULL,
  delivered_at     DATETIME NULL,
  created_by       INT UNSIGNED NOT NULL,
  updated_by       INT UNSIGNED NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id)  REFERENCES suppliers(id)  ON DELETE SET NULL,
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (created_by)   REFERENCES users(id),
  INDEX idx_order_number(order_number), INDEX idx_status(status),
  INDEX idx_type(order_type), INDEX idx_created_at(created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id    INT UNSIGNED NOT NULL,
  product_id  INT UNSIGNED NOT NULL,
  quantity    INT UNSIGNED NOT NULL,
  unit_price  DECIMAL(15,2) UNSIGNED NOT NULL,
  cost_price  DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  discount    DECIMAL(5,2)  UNSIGNED NOT NULL DEFAULT 0.00,
  tax_rate    DECIMAL(5,2)  UNSIGNED NOT NULL DEFAULT 0.00,
  total_price DECIMAL(15,2) UNSIGNED NOT NULL,
  notes       VARCHAR(255) NULL,
  FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id),
  INDEX idx_order(order_id), INDEX idx_product(product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS purchase_orders (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  po_number     VARCHAR(30) NOT NULL UNIQUE,
  supplier_id   INT UNSIGNED NOT NULL,
  warehouse_id  INT UNSIGNED NOT NULL,
  status        ENUM('draft','sent','confirmed','partial','received','cancelled') NOT NULL DEFAULT 'draft',
  subtotal      DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  tax_amount    DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  total_amount  DECIMAL(15,2) UNSIGNED NOT NULL DEFAULT 0.00,
  expected_date DATE NULL,
  received_at   DATETIME NULL,
  notes         TEXT NULL,
  created_by    INT UNSIGNED NOT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id)  REFERENCES suppliers(id),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (created_by)   REFERENCES users(id),
  INDEX idx_po_number(po_number), INDEX idx_supplier(supplier_id), INDEX idx_status(status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS purchase_order_items (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  po_id             INT UNSIGNED NOT NULL,
  product_id        INT UNSIGNED NOT NULL,
  quantity_ordered  INT UNSIGNED NOT NULL,
  quantity_received INT UNSIGNED NOT NULL DEFAULT 0,
  unit_cost         DECIMAL(15,2) UNSIGNED NOT NULL,
  total_cost        DECIMAL(15,2) UNSIGNED NOT NULL,
  FOREIGN KEY (po_id)       REFERENCES purchase_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id)  REFERENCES products(id),
  INDEX idx_po(po_id), INDEX idx_product(product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notifications (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NULL,
  type       ENUM('info','warning','error','success','alert') NOT NULL DEFAULT 'info',
  category   VARCHAR(50)  NOT NULL DEFAULT 'general',
  title      VARCHAR(200) NOT NULL,
  message    TEXT NOT NULL,
  data       JSON NULL,
  is_read    TINYINT(1)   NOT NULL DEFAULT 0,
  read_at    DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user(user_id), INDEX idx_is_read(is_read), INDEX idx_created_at(created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NULL,
  action      VARCHAR(100) NOT NULL,
  resource    VARCHAR(50)  NOT NULL,
  resource_id INT UNSIGNED NULL,
  description TEXT NULL,
  old_data    JSON NULL,
  new_data    JSON NULL,
  ip_address  VARCHAR(45) NULL,
  user_agent  VARCHAR(500) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user(user_id), INDEX idx_resource(resource, resource_id),
  INDEX idx_action(action), INDEX idx_created_at(created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed admin user  (password = Admin@123456)
INSERT IGNORE INTO users (name, email, password, role, status) VALUES
('System Administrator','admin@inventoryms.com',
 '$2a$12$L.diVkIlvUmHfJodGSrMsOOS4I2M.JOdTLUP932flNBCPJj36YeZ6','admin','active');

-- Seed warehouse
INSERT IGNORE INTO warehouses (code, name, address, city, country) VALUES
('WH-MAIN','Main Warehouse','123 Industrial Area','Lahore','Pakistan');

-- Seed categories
INSERT IGNORE INTO categories (name, slug, description) VALUES
('Electronics',    'electronics',    'Electronic devices and components'),
('Clothing',       'clothing',       'Apparel and fashion items'),
('Food & Beverage','food-beverage',  'Consumable food and drink products'),
('Office Supplies','office-supplies','Stationery and office equipment'),
('Raw Materials',  'raw-materials',  'Industrial raw materials');
