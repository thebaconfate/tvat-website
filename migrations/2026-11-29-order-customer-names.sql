-- Keep the name given with each order on the order itself, like the prices and the
-- delivery address already are: the order shows who ordered, even when another order
-- with the same email gives a different name.
--
-- Nullable: this runs before the new code goes live, and the code before it inserts
-- orders without these columns. The code falls back to the customer's name when they're
-- NULL, which is right for those orders.
ALTER TABLE krambambouli_orders
  ADD COLUMN first_name TEXT,
  ADD COLUMN last_name TEXT;

-- Existing orders get their customer's name: the best that is left of it.
UPDATE krambambouli_orders o
SET first_name = c.first_name,
    last_name = c.last_name
FROM customers c
WHERE c.id = o.customer_id;
