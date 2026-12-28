-- 1NF. Expand the aligned lists together so the price stays with its product.
CREATE TABLE staging.sales_1nf (
  org_id text NOT NULL, order_id integer NOT NULL, ordered_on date NOT NULL,
  customer_id text NOT NULL, customer_name text NOT NULL, email text NOT NULL, city text NOT NULL,
  sku text NOT NULL, product_name text NOT NULL, category_id text NOT NULL, category_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(12,2) NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (org_id, order_id, sku)
);

INSERT INTO staging.sales_1nf
SELECT f.org_id, f.order_id, f.ordered_on, f.customer_id, f.customer_name, f.email, f.city,
       item.sku, item.product_name, item.category_id, item.category_name,
       item.qty::integer, item.price::numeric
FROM staging.flat_sales f
CROSS JOIN LATERAL unnest(
  string_to_array(f.sku,'|'), string_to_array(f.product_name,'|'),
  string_to_array(f.category_id,'|'), string_to_array(f.category_name,'|'),
  string_to_array(f.quantity,'|'), string_to_array(f.unit_price,'|')
) AS item(sku,product_name,category_id,category_name,qty,price);
