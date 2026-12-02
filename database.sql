CREATE DATABASE IF NOT EXISTS mhl_coffee CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mhl_coffee;

/* 9 tables */
CREATE TABLE IF NOT EXISTS customers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(24) NOT NULL UNIQUE,
  points INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  category ENUM('hot','cold','dessert') NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  image_class VARCHAR(120) NOT NULL DEFAULT '',
  tag VARCHAR(80) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_products_category_active(category,is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  tracking_token CHAR(64) NOT NULL UNIQUE,
  customer_id BIGINT UNSIGNED NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  status ENUM('Pending','Completed','Rejected') NOT NULL DEFAULT 'Pending',
  points_awarded INT UNSIGNED NOT NULL DEFAULT 0,
  points_awarded_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_customer FOREIGN KEY(customer_id) REFERENCES customers(id),
  INDEX idx_orders_status_created(status,created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NULL,
  product_name VARCHAR(150) NOT NULL,
  category ENUM('hot','cold','dessert') NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  quantity SMALLINT UNSIGNED NOT NULL,
  milk VARCHAR(50) NULL,
  sugar VARCHAR(30) NULL,
  size_label VARCHAR(30) NULL,
  CONSTRAINT fk_items_order FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_items_product FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(50) NOT NULL UNIQUE,
  customer_id BIGINT UNSIGNED NOT NULL,
  booking_date DATE NOT NULL,
  booking_time TIME NOT NULL,
  guests TINYINT UNSIGNED NOT NULL,
  notes VARCHAR(1000) NULL,
  status ENUM('Pending','Completed','Rejected') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_customer FOREIGN KEY(customer_id) REFERENCES customers(id),
  INDEX idx_bookings_date_status(booking_date,status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rewards_transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT UNSIGNED NOT NULL,
  order_id BIGINT UNSIGNED NOT NULL,
  points INT NOT NULL,
  description VARCHAR(200) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rewards_customer FOREIGN KEY(customer_id) REFERENCES customers(id),
  CONSTRAINT fk_rewards_order FOREIGN KEY(order_id) REFERENCES orders(id),
  UNIQUE KEY uq_reward_order(order_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS customer_reviews (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reviewer_name VARCHAR(120) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  review_text TEXT NOT NULL,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_reviews_created(created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reward_claims (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT UNSIGNED NOT NULL,
  status ENUM('Pending','Redeemed') NOT NULL DEFAULT 'Pending',
  points_at_claim INT UNSIGNED NOT NULL DEFAULT 200,
  requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  redeemed_at DATETIME NULL,
  redeemed_by BIGINT UNSIGNED NULL,
  CONSTRAINT fk_reward_claim_customer FOREIGN KEY(customer_id) REFERENCES customers(id),
  INDEX idx_reward_claim_status(status,requested_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','manager') NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO products(slug,name,description,category,price,image_class,tag) VALUES
('espresso','Espresso','A bold, beautifully simple shot with a rich crema.','hot',15,'image-espresso','CLASSIC'),
('cappuccino','Cappuccino','Balanced espresso under silky steamed milk.','hot',19,'image-cappuccino','FAVORITE'),
('cafe-latte','Café Latte','Smooth espresso softened with creamy milk.','hot',20,'image-hot-latte',NULL),
('flat-white','Flat White','A velvety microfoam finish over rich espresso.','hot',20,'image-flat-white',NULL),
('americano','Americano','Deep espresso flavor with a clean, mellow finish.','hot',16,'image-americano',NULL),
('spanish-latte','Spanish Latte','Espresso and milk with a gently sweet touch.','hot',23,'image-spanish-latte',NULL),
('iced-latte','Iced Latte','Cool espresso, fresh milk, and plenty of ice.','cold',22,'image-iced-latte','CHILLED'),
('iced-americano','Iced Americano','Bright espresso served crisp and refreshing.','cold',17,'image-iced-americano',NULL),
('iced-mocha','Iced Mocha','Chocolate and espresso in a chilled favorite.','cold',25,'image-iced-mocha',NULL),
('cold-brew-tonic','Cold Brew Tonic','Slow-steeped coffee with a sparkling finish.','cold',24,'image-cold-brew-tonic',NULL),
('berry-cooler','Berry Cooler','A bright berry refreshment for sunny moments.','cold',21,'image-berry-cooler',NULL),
('tiramisu','Classic Tiramisu','Coffee-soaked layers with a soft mascarpone cream.','dessert',24,'image-tiramisu','HOUSE FAVORITE'),
('blueberry-cheesecake','Blueberry Cheesecake','Creamy cheesecake topped with a bright blueberry compote.','dessert',23,'image-blueberry-cheesecake',NULL),
('chocolate-brownie','Chocolate Brownie','A rich, fudgy chocolate bite with a delicate crust.','dessert',18,'image-brownie',NULL),
('san-sebastian','San Sebastian Cake','Burnt Basque cheesecake with a silky center.','dessert',25,'image-san-sebastian',NULL),
('butter-croissant','Butter Croissant','Golden, flaky pastry baked until beautifully crisp.','dessert',16,'image-croissant',NULL)
ON DUPLICATE KEY UPDATE name=VALUES(name),description=VALUES(description),category=VALUES(category),price=VALUES(price),image_class=VALUES(image_class),tag=VALUES(tag);
