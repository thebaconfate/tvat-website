WITH duplicates AS (
  SELECT id, min(id) OVER (PARTITION BY lower(email)) AS keep_id
  FROM customers
)
UPDATE krambambouli_orders o
SET customer_id = d.keep_id
FROM duplicates d
WHERE o.customer_id = d.id
  AND d.id <> d.keep_id;

DELETE FROM customers c
USING customers k
WHERE lower(c.email) = lower(k.email)
  AND c.id > k.id;

UPDATE customers
SET email = lower(email)
WHERE email <> lower(email);
