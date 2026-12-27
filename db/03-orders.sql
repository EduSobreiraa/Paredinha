CREATE TABLE orders (
  id serial PRIMARY KEY,
  customer text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  pickup integer REFERENCES locations,
  address text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','cancelled','expired','confirmed','fulfilled')),
  confirmed_at timestamptz,
  fulfilled_at timestamptz,
  CHECK ((pickup IS NULL) <> (address IS NULL)),
  CHECK ((confirmed_at IS NOT NULL) = (status IN ('confirmed','fulfilled'))),
  CHECK ((fulfilled_at IS NOT NULL) = (status = 'fulfilled'))
);

CREATE INDEX pending_orders ON orders(created_at) WHERE status = 'pending';
CREATE INDEX customer_orders ON orders(customer,id);

CREATE TABLE reservations (
  order_id integer REFERENCES orders,
  product_id integer NOT NULL,
  location_id integer NOT NULL,
  name text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, product_id, location_id),
  FOREIGN KEY (product_id, location_id) REFERENCES stock
);
