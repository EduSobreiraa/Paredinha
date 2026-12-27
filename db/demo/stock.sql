INSERT INTO locations(name) VALUES ('Centro'), ('Santa Mônica');

INSERT INTO products(name, description, price, demo_slot) VALUES
  ('Pulse Blue', 'Azul. Corpo compacto com cantos arredondados.', 4990, 1),
  ('Axis Black', 'Preto. Corpo alongado com frisos verticais.', 5990, 2),
  ('Luna Violet', 'Violeta. Formato quadrado com acabamento acetinado.', 6990, 3),
  ('Line Silver', 'Prata. Corpo fino com acabamento escovado.', 7990, 4),
  ('Core Smoke', 'Fumê. Corpo compacto com frente translúcida.', 8990, 5),
  ('Wave Navy', 'Azul-marinho. Corpo alongado com acabamento acetinado.', 9990, 6);

INSERT INTO stock
SELECT p.id, l.id, CASE WHEN l.name = 'Centro' THEN 3 ELSE 2 END
FROM products p CROSS JOIN locations l;
