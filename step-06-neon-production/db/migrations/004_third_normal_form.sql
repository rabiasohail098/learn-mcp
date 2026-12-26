-- 3NF. Keep current customer and category details in exactly one place.
CREATE TABLE customers (
  org_id text NOT NULL CHECK (length(org_id) BETWEEN 1 AND 128),
  customer_id text NOT NULL, customer_name text NOT NULL,
  email text NOT NULL, city text NOT NULL,
  PRIMARY KEY (org_id, customer_id), UNIQUE (org_id, email)
);
INSERT INTO customers
SELECT DISTINCT ON (org_id,customer_id) org_id, customer_id, customer_name, email, city
FROM staging.orders_2nf ORDER BY org_id, customer_id, ordered_on DESC, order_id DESC;

CREATE TABLE categories (
  org_id text NOT NULL, category_id text NOT NULL, category_name text NOT NULL,
  PRIMARY KEY (org_id, category_id), UNIQUE (org_id, category_name)
);
INSERT INTO categories SELECT DISTINCT org_id, category_id, category_name FROM staging.products_2nf;

CREATE TABLE products (
  org_id text NOT NULL, sku text NOT NULL, product_name text NOT NULL, category_id text NOT NULL,
  catalog_price numeric(12,2) NOT NULL CHECK (catalog_price >= 0),
  PRIMARY KEY (org_id, sku),
  FOREIGN KEY (org_id, category_id) REFERENCES categories
);
INSERT INTO products SELECT org_id, sku, product_name, category_id, catalog_price FROM staging.products_2nf;

CREATE TABLE orders (
  org_id text NOT NULL, order_id integer NOT NULL,
  ordered_on date NOT NULL, customer_id text NOT NULL,
  PRIMARY KEY (org_id, order_id),
  FOREIGN KEY (org_id, customer_id) REFERENCES customers
);
INSERT INTO orders SELECT org_id, order_id, ordered_on, customer_id FROM staging.orders_2nf;

CREATE TABLE order_items (
  org_id text NOT NULL, order_id integer NOT NULL, sku text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(12,2) NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (org_id, order_id, sku),
  FOREIGN KEY (org_id, order_id) REFERENCES orders,
  FOREIGN KEY (org_id, sku) REFERENCES products
);
INSERT INTO order_items SELECT org_id, order_id, sku, quantity, unit_price FROM staging.items_2nf;
