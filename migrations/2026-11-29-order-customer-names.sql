ALTER TABLE krambambouli_orders
  ADD COLUMN first_name TEXT,
  ADD COLUMN last_name TEXT;

UPDATE krambambouli_orders o
SET first_name = c.first_name,
    last_name = c.last_name
FROM customers c
WHERE c.id = o.customer_id;
