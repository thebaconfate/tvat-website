-- Emails are stored in lowercase from now on, so Jan@x.be and jan@x.be are one customer
-- (#136). Merge the customers that only differ in case into the oldest one, then
-- lowercase the rest. The merged ones' names go: an order shows its customer's name,
-- which is the oldest customer's from now on. customers.user_id isn't set by anything
-- yet (#96), so no account links are lost.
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
