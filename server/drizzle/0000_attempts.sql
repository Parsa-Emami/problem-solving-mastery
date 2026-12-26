CREATE TABLE attempts (
  id INTEGER PRIMARY KEY,
  owner TEXT NOT NULL,
  area TEXT NOT NULL,
  lang TEXT NOT NULL,
  created INTEGER NOT NULL,
  points INTEGER NOT NULL CHECK(points BETWEEN 0 AND 100),
  target INTEGER NOT NULL CHECK(target IN (0,1)),
  bands TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX progress_by_owner ON attempts(owner,area,id);
--> statement-breakpoint
CREATE TABLE usage (
  owner TEXT PRIMARY KEY,
  minute INTEGER NOT NULL,
  hits INTEGER NOT NULL
);
