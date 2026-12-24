-- DOMINION 2.0 — SQL Schema & Performance Indexes
-- Ready for SQLite / PostgreSQL (adjust AUTOINCREMENT -> SERIAL if using PostgreSQL)

CREATE TABLE IF NOT EXISTS countries (
  iso TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  admin_label TEXT NOT NULL,
  lon REAL,
  lat REAL,
  gdp REAL DEFAULT 0,
  population REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS provinces (
  id TEXT PRIMARY KEY,
  country_iso TEXT NOT NULL REFERENCES countries(iso),
  name TEXT NOT NULL,
  owner_iso TEXT NOT NULL,
  lon REAL NOT NULL,
  lat REAL NOT NULL,
  troops INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS province_buildings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  province_id TEXT NOT NULL REFERENCES provinces(id),
  building_code TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saves (
  id TEXT PRIMARY KEY,
  player_iso TEXT NOT NULL,
  scenario_id TEXT NOT NULL,
  sim_days REAL DEFAULT 0,
  saved_at TEXT NOT NULL
);

-- فهارس الأداء (Indexes)
CREATE INDEX IF NOT EXISTS idx_countries_name ON countries(name);
CREATE INDEX IF NOT EXISTS idx_provinces_owner ON provinces(owner_iso);
CREATE INDEX IF NOT EXISTS idx_provinces_country ON provinces(country_iso);
CREATE INDEX IF NOT EXISTS idx_provinces_coords ON provinces(lon, lat);
CREATE INDEX IF NOT EXISTS idx_buildings_province ON province_buildings(province_id);
CREATE INDEX IF NOT EXISTS idx_saves_date ON saves(saved_at);
