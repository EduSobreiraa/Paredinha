ALTER TABLE products ADD COLUMN demo_slot smallint CHECK (demo_slot BETWEEN 1 AND 6);
