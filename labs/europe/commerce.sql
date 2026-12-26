CREATE TEMPORARY TABLE shop_posting (
  operation_id INTEGER NOT NULL,
  line_no INTEGER NOT NULL,
  account_id INTEGER NOT NULL,
  currency_code CHAR(3) NOT NULL,
  units INTEGER NOT NULL CHECK (units <> 0),
  posted_at INTEGER NOT NULL,
  PRIMARY KEY(operation_id,line_no)
);
INSERT INTO shop_posting VALUES
  (10,1,1,'EUR',-100,9),(10,2,2,'EUR',90,9),(10,3,3,'EUR',10,9),
  (11,1,2,'EUR',-20,9),(11,2,1,'EUR',20,9),
  (12,1,1,'SEK',-30,10),(12,2,2,'SEK',30,10);
SELECT operation_id, currency_code, SUM(units) AS imbalance
FROM shop_posting GROUP BY operation_id,currency_code HAVING SUM(units) <> 0
ORDER BY operation_id,currency_code;
SELECT account_id,currency_code,operation_id,
       SUM(units) OVER (PARTITION BY account_id,currency_code
         ORDER BY posted_at,operation_id,line_no ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS balance
FROM shop_posting ORDER BY account_id,currency_code,posted_at,operation_id,line_no;
