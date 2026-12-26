-- Fictional PKR sales. A pipe separates products packed into the same cell.
CREATE SCHEMA staging;
CREATE TABLE staging.flat_sales (
  org_id text NOT NULL,
  source_row integer NOT NULL,
  order_id integer NOT NULL,
  ordered_on date NOT NULL,
  customer_id text NOT NULL,
  customer_name text NOT NULL,
  email text NOT NULL,
  city text NOT NULL,
  sku text NOT NULL,
  product_name text NOT NULL,
  category_id text NOT NULL,
  category_name text NOT NULL,
  quantity text NOT NULL,
  unit_price text NOT NULL,
  PRIMARY KEY (org_id, source_row),
  CHECK (cardinality(string_to_array(sku,'|')) = ALL (ARRAY[
    cardinality(string_to_array(product_name,'|')), cardinality(string_to_array(category_id,'|')),
    cardinality(string_to_array(category_name,'|')), cardinality(string_to_array(quantity,'|')),
    cardinality(string_to_array(unit_price,'|'))
  ]))
);

-- One early order has a stale billing city. The latest verified record wins.
INSERT INTO staging.flat_sales
SELECT 'demo', n, 1000 + n, make_date(2026, (n+1)/2, CASE WHEN n%2=1 THEN 5 ELSE 19 END),
  c.id, c.customer_name, c.email, CASE WHEN n=1 THEN 'Lahore' ELSE c.city END,
  p.sku, p.product_name, p.category_id, p.category_name,
  CASE WHEN n%6=0 THEN '2|3' ELSE (1+n%5)::text END,
  CASE WHEN n%6=0 THEN '900|450' WHEN n%3=1 AND n<13 THEN '850' ELSE p.price END
FROM generate_series(1,24) AS s(n)
JOIN (VALUES
  (1,'C1','Harbour Foods','sales@harbour.example','Karachi'),
  (2,'C2','Garden Mart','orders@garden.example','Lahore'),
  (3,'C3','Hill Traders','shop@hill.example','Islamabad'),
  (0,'C4','Canal Stores','desk@canal.example','Multan')
) AS c(k,id,customer_name,email,city) ON c.k=n%4
JOIN (VALUES
  (1,'T1','Tea 500g','B','Beverages','900'),
  (2,'R1','Rice 5kg','P','Pantry','1550'),
  (3,'S1','Sugar 1kg','P','Pantry','180'),
  (0,'T1|C1','Tea 500g|Coffee 100g','B|B','Beverages|Beverages','900|450')
) AS p(k,sku,product_name,category_id,category_name,price)
ON p.k=CASE WHEN n%6=0 THEN 0 WHEN n%3=0 THEN 3 ELSE n%3 END;

-- The only mention of this customer and this SKU is the final sale.
INSERT INTO staging.flat_sales VALUES
  ('demo',25,1025,'2026-12-28','C5','River Shop','orders@river.example','Sukkur',
   'H1','Honey 250g','P','Pantry','2','620');
