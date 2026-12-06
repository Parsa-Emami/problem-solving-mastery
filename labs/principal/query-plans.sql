BEGIN;
CREATE TEMP TABLE training_scores (
  event_id bigint PRIMARY KEY,
  tenant_id integer NOT NULL,
  points integer NOT NULL
);
INSERT INTO training_scores
SELECT id, id % 100, (id * 17) % 1000 FROM generate_series(1, 20000) AS rows(id);
ANALYZE training_scores;
EXPLAIN (ANALYZE, BUFFERS)
SELECT event_id, points FROM training_scores WHERE tenant_id = 17 ORDER BY points DESC, event_id LIMIT 10;
CREATE INDEX training_scores_tenant_points ON training_scores (tenant_id, points DESC, event_id);
ANALYZE training_scores;
EXPLAIN (ANALYZE, BUFFERS)
SELECT event_id, points FROM training_scores WHERE tenant_id = 17 ORDER BY points DESC, event_id LIMIT 10;

DO $$
BEGIN
  IF (SELECT count(*) FROM training_scores WHERE tenant_id = 17) <> 200
     OR (SELECT max(points) FROM training_scores WHERE tenant_id = 17) <> 989 THEN
    RAISE EXCEPTION 'Unexpected synthetic fixture values';
  END IF;
END
$$;
ROLLBACK;
