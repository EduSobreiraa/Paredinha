CREATE TABLE products (
  id serial PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE locations (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE stock (
  product_id integer REFERENCES products,
  location_id integer REFERENCES locations,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  PRIMARY KEY (product_id, location_id)
);

CREATE TABLE adjustments (
  id serial PRIMARY KEY,
  product_id integer NOT NULL,
  location_id integer NOT NULL,
  administrator text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  previous integer NOT NULL,
  quantity integer NOT NULL,
  reason text NOT NULL,
  FOREIGN KEY(product_id, location_id) REFERENCES stock
);

CREATE TABLE transfers (
  id serial PRIMARY KEY,
  product_id integer NOT NULL,
  origin integer NOT NULL,
  destination integer NOT NULL CHECK(destination <> origin),
  quantity integer NOT NULL CHECK(quantity > 0),
  administrator text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(product_id, origin) REFERENCES stock,
  FOREIGN KEY(product_id, destination) REFERENCES stock
);
