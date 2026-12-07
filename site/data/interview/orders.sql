PRAGMA foreign_keys = ON;
CREATE TABLE tenants (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, active INTEGER NOT NULL CHECK (active IN (0,1))
);
CREATE TABLE customers (
  id INTEGER PRIMARY KEY, tenant_id INTEGER NOT NULL REFERENCES tenants(id), name TEXT NOT NULL,
  UNIQUE (tenant_id,id)
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY, tenant_id INTEGER NOT NULL, customer_id INTEGER NOT NULL,
  created_at TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('paid','cancelled','pending')),
  FOREIGN KEY (tenant_id,customer_id) REFERENCES customers(tenant_id,id)
);
CREATE TABLE order_items (
  order_id INTEGER NOT NULL REFERENCES orders(id), item_no INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0), unit_cents INTEGER NOT NULL CHECK (unit_cents >= 0),
  PRIMARY KEY (order_id,item_no)
);
CREATE TABLE payments (
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
  created_at TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('settled','failed','pending')),
  cents INTEGER NOT NULL CHECK (cents >= 0)
);

INSERT INTO tenants VALUES (1,'Arbor',1),(2,'Birch',1),(3,'Cedar',0),(4,'Dogwood',1);
INSERT INTO customers VALUES (1,1,'Sam'),(2,1,'Jo'),(3,2,'Sam'),(4,2,'Kim'),(5,3,'Alex'),(6,4,'Kai');
INSERT INTO orders VALUES
  (101,1,1,'2026-01-01 09:00:00','paid'),(102,1,1,'2026-01-01 09:00:00','cancelled'),
  (103,1,2,'2026-01-03 10:00:00','paid'),(104,1,1,'2026-01-06 13:00:00','paid'),
  (105,2,3,'2026-01-03 16:00:00','paid'),(106,2,4,'2026-01-05 10:00:00','pending'),
  (107,2,3,'2026-01-31 23:59:59','cancelled'),(108,1,1,'2026-02-01 00:00:00','paid'),
  (109,1,2,'2026-02-04 14:00:00','pending'),(110,2,3,'2026-02-06 14:00:00','paid'),
  (111,1,2,'2026-01-07 12:00:00','paid');
INSERT INTO order_items VALUES
  (101,1,2,500),(101,2,1,200),(102,1,1,600),(103,1,2,600),(104,1,1,500),(105,1,1,1000),
  (105,2,1,200),(106,1,2,1000),(107,1,1,900),(108,1,2,400),(110,1,3,200),(111,1,1,500);
INSERT INTO payments VALUES
  (1,101,'2026-01-01 09:02:00','failed',1200),(2,101,'2026-01-01 09:03:00','settled',1200),
  (3,103,'2026-01-03 10:02:00','settled',1200),(4,104,'2026-01-06 13:01:00','settled',450),
  (5,105,'2026-01-03 16:10:00','settled',1200),(6,106,'2026-01-05 10:01:00','pending',2000),
  (7,106,'2026-01-05 10:01:00','failed',2000),(8,108,'2026-02-01 00:01:00','settled',800),
  (9,110,'2026-02-07 14:05:00','settled',600),(10,111,'2026-01-07 12:01:00','settled',500);
