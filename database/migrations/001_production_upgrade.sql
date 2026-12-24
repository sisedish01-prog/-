-- ============================================================================
-- MARAKI GEBEYA (ማራኪ ገበያ) — Migration 001: Production Hardening & Expansion
-- Preserves all 47 existing tables; adds physical books, RBAC roles,
-- Ethiopian banks, DB-backed sessions, lockout, password resets, refunds,
-- orders, and audit IP/result tracking.
-- Safe to run on MySQL 8+ / MariaDB 10.6+.
-- ============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS schema_migrations (
  id VARCHAR(80) PRIMARY KEY,
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Extend listing_type ENUM to include physical printed `books`
ALTER TABLE categories
  MODIFY COLUMN listing_type ENUM('sales','rentals','services','jobs','logistics','books') NOT NULL;

ALTER TABLE listings
  MODIFY COLUMN listing_type ENUM('sales','rentals','services','jobs','logistics','books') NOT NULL;

-- Physical print books detail table (no digital/PDF/eBook editions allowed)
CREATE TABLE IF NOT EXISTS listing_book_details (
  listing_id BIGINT UNSIGNED PRIMARY KEY,
  author VARCHAR(160) NULL,
  publisher VARCHAR(160) NULL,
  book_language VARCHAR(80) NULL,
  binding ENUM('hardcover','paperback') NOT NULL DEFAULT 'paperback',
  isbn VARCHAR(32) NULL,
  publish_year SMALLINT UNSIGNED NULL,
  pages SMALLINT UNSIGNED NULL,
  is_physical_print TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
  INDEX idx_books_author (author),
  INDEX idx_books_isbn (isbn)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Extend payment methods to cover major Ethiopian banks
ALTER TABLE payments
  MODIFY COLUMN method ENUM('telebirr','cbe','awash','dashen','abyssinia','oromia','bank_transfer') NOT NULL;

ALTER TABLE payment_proofs
  MODIFY COLUMN payment_method ENUM('telebirr','cbe','awash','dashen','abyssinia','oromia','bank_transfer') NOT NULL;

-- Account security columns on users
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email_verified_at DATETIME NULL AFTER phone_verified_at,
  ADD COLUMN IF NOT EXISTS failed_login_attempts INT UNSIGNED NOT NULL DEFAULT 0 AFTER last_login_at,
  ADD COLUMN IF NOT EXISTS locked_until DATETIME NULL AFTER failed_login_attempts;

-- Audit log forensic columns
ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS actor_user_id BIGINT UNSIGNED NULL AFTER actor,
  ADD COLUMN IF NOT EXISTS ip_address VARCHAR(64) NULL AFTER detail,
  ADD COLUMN IF NOT EXISTS result ENUM('success','denied','failed') NOT NULL DEFAULT 'success' AFTER ip_address;

-- Persistent server-side sessions (hashed session IDs only)
CREATE TABLE IF NOT EXISTS user_sessions (
  session_hash CHAR(64) PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  csrf_token_hash CHAR(64) NOT NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(255) NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sessions_user (user_id),
  INDEX idx_sessions_expires (expires_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Login attempt rate-limit & audit trail
CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(191) NOT NULL,
  ip_address VARCHAR(64) NOT NULL,
  succeeded TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login_attempts_email (email, created_at),
  INDEX idx_login_attempts_ip (ip_address, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Hashed password reset tokens (never store plaintext tokens)
CREATE TABLE IF NOT EXISTS password_resets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_pw_reset_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Payment refund management
CREATE TABLE IF NOT EXISTS payment_refunds (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  payment_id BIGINT UNSIGNED NULL,
  payment_proof_id BIGINT UNSIGNED NULL,
  amount_etb DECIMAL(12,2) NOT NULL,
  reason VARCHAR(255) NOT NULL,
  status ENUM('requested','approved','rejected','completed') NOT NULL DEFAULT 'requested',
  requested_by BIGINT UNSIGNED NOT NULL,
  processed_by BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at DATETIME NULL,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL,
  FOREIGN KEY (payment_proof_id) REFERENCES payment_proofs(id) ON DELETE SET NULL,
  FOREIGN KEY (requested_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Direct buyer-seller orders history (zero platform custody)
CREATE TABLE IF NOT EXISTS orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(32) NOT NULL UNIQUE,
  listing_id BIGINT UNSIGNED NOT NULL,
  buyer_id BIGINT UNSIGNED NOT NULL,
  seller_id BIGINT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  agreed_price_etb DECIMAL(14,2) NOT NULL,
  status ENUM('requested','confirmed','completed','cancelled') NOT NULL DEFAULT 'requested',
  buyer_note VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (listing_id) REFERENCES listings(id),
  FOREIGN KEY (buyer_id) REFERENCES users(id),
  FOREIGN KEY (seller_id) REFERENCES users(id),
  INDEX idx_orders_buyer (buyer_id, created_at),
  INDEX idx_orders_seller (seller_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed required roles idempotently
INSERT INTO roles (slug, label) VALUES
  ('super_admin', 'Super Administrator'),
  ('admin', 'Administrator'),
  ('moderator', 'Moderator'),
  ('buyer', 'Buyer'),
  ('seller', 'Seller'),
  ('enterprise', 'Enterprise'),
  ('property_owner', 'Property Owner'),
  ('service_provider', 'Service Provider'),
  ('merchant', 'Merchant Shop'),
  ('employer', 'Employer'),
  ('bookseller', 'Bookseller (Print Editions)'),
  ('logistics_operator', 'Logistics Operator')
ON DUPLICATE KEY UPDATE label = VALUES(label);

INSERT IGNORE INTO schema_migrations (id) VALUES ('001_production_upgrade');
