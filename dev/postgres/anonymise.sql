-- Replaces the personal data in a copy of production with fake data (GDPR: data
-- minimisation). scripts/db-pull.sh runs this in a temporary database in memory, so the
-- real data is never written to the local database.
--
-- Adding a table or column that holds personal data? Add it here too.
--
-- Kept: postal codes and cities (delivery zones and fees depend on them), and everything
-- that isn't about a person (orders, amounts, products, activities, roles).

-- Explicit, so this doesn't depend on the session's search_path.
SET search_path TO public;

-- Customers: who ordered
UPDATE customers SET
  first_name = 'Klant',
  last_name = id::text,
  email = 'customer-' || id || '@example.invalid';

-- Orders: the name given with each order
UPDATE krambambouli_orders SET
  first_name = 'Klant',
  last_name = coalesce(customer_id::text, '');

-- Delivery addresses: street, number and bus go, postal code and city stay.
-- The app stores "no bus" as '': leave that (and NULL) as it is.
UPDATE krambambouli_delivery_locations SET
  street_name = 'Voorbeeldstraat',
  house_number = '1',
  bus = CASE WHEN coalesce(bus, '') = '' THEN bus ELSE 'A' END;

-- Users keep their roles, so you can log in as any of them:
-- user-<id>@example.invalid with the password Dev-password1
UPDATE users SET
  first_name = 'Gebruiker',
  last_name = id::text,
  email = 'user-' || id || '@example.invalid',
  password = '$2b$12$CK6IO.KwRfPZWWQRxPE.POHPy9OMvLwQKCgsi22laC7tx2K9WVVpW';

-- Emails waiting to be sent hold names and addresses, and reset tokens the requester's IP
DELETE FROM email_jobs;
DELETE FROM password_recovery_tokens;
