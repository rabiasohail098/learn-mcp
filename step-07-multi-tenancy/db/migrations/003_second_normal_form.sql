-- 2NF. Header facts depend on the order. Catalog facts depend on the SKU.
CREATE TABLE staging.orders_2nf (
  org_id text NOT NULL, order_id integer NOT NULL, ordered_on date NOT NULL,
  customer_id text NOT NULL, customer_name text NOT NULL, email text NOT NULL, city text NOT NULL,
  PRIMARY KEY (org_id, order_id)
);
INSERT INTO staging.orders_2nf
SELECT DISTINCT org_id, order_id, ordered_on, customer_id, customer_name, email, city
FROM staging.sales_1nf;

CREATE TABLE staging.products_2nf (
  org_id text NOT NULL, sku text NOT NULL, product_name text NOT NULL,
  category_id text NOT NULL, category_name text NOT NULL, catalog_price numeric(12,2) NOT NULL,
  PRIMARY KEY (org_id, sku)
);
INSERT INTO staging.products_2nf
SELECT DISTINCT ON (org_id,sku) org_id, sku, product_name, category_id, category_name, unit_price
FROM staging.sales_1nf ORDER BY org_id, sku, ordered_on DESC, order_id DESC;

CREATE TABLE staging.items_2nf (
  org_id text NOT NULL, order_id integer NOT NULL, sku text NOT NULL,
  quantity integer NOT NULL, unit_price numeric(12,2) NOT NULL,
  PRIMARY KEY (org_id, order_id, sku),
  FOREIGN KEY (org_id, order_id) REFERENCES staging.orders_2nf,
  FOREIGN KEY (org_id, sku) REFERENCES staging.products_2nf
);
INSERT INTO staging.items_2nf
SELECT org_id, order_id, sku, quantity, unit_price FROM staging.sales_1nf;
