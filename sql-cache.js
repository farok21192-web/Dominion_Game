/* DOMINION 2.0 — محرك كاش الرامات (LRU RAM Cache) وفهارس SQL و IndexedDB */
'use strict';
const RAM_CACHE = {
    maxEntries: 1024,
    store: new Map(),
    hits: 0,
    misses: 0,
    evictions: 0,
    get(key) {
      if (!this.store.has(key)) { this.misses++; return undefined; }
      const val = this.store.get(key);
      // تحديث ترتيب LRU
      this.store.delete(key);
      this.store.set(key, val);
      this.hits++;
      return val;
    },
    set(key, val) {
      if (this.store.has(key)) this.store.delete(key);
      else if (this.store.size >= this.maxEntries) {
        const oldest = this.store.keys().next().value;
        this.store.delete(oldest);
        this.evictions++;
      }
      this.store.set(key, val);
      return val;
    },
    invalidatePrefix(prefix) {
      for (const k of Array.from(this.store.keys())) {
        if (String(k).startsWith(prefix)) this.store.delete(k);
      }
    },
    clear() {
      this.store.clear();
      this.hits = 0;
      this.misses = 0;
      this.evictions = 0;
    },
    stats() {
      const total = this.hits + this.misses;
      const hitRate = total ? Math.round((this.hits / total) * 100) : 0;
      let bytes = 0;
      this.store.forEach((v, k) => {
        bytes += k.length * 2 + (typeof v === 'string' ? v.length * 2 : 64);
      });
      return { entries: this.store.size, hits: this.hits, misses: this.misses, hitRate, kb: (bytes / 1024).toFixed(1) };
    }
  };

  const DOMINION_SQL = {
    db: null,
    idbReady: false,
    indexes: {
      idx_countries_iso: new Map(),
      idx_countries_name: new Map(),
      idx_provinces_id: new Map(),
      idx_provinces_owner: new Map(),
      idx_provinces_country: new Map(),
      idx_provinces_coords: new Map(),
      idx_buildings_province: new Map(),
      idx_planets_id: new Map()
    },
    buildIndexes() {
      Object.values(this.indexes).forEach(m => m.clear());
      COUNTRIES.forEach(c => {
        this.indexes.idx_countries_iso.set(c.iso, c);
        this.indexes.idx_countries_name.set(c.name, c);
        const cProvs = [];
        c.provinces.forEach(p => {
          this.indexes.idx_provinces_id.set(p.id, { prov: p, country: c });
          cProvs.push(p);
          if (!this.indexes.idx_provinces_owner.has(p.owner)) this.indexes.idx_provinces_owner.set(p.owner, []);
          this.indexes.idx_provinces_owner.get(p.owner).push(p);
          const cellKey = `${Math.round(p.lon / 5)}_${Math.round(p.lat / 5)}`;
          if (!this.indexes.idx_provinces_coords.has(cellKey)) this.indexes.idx_provinces_coords.set(cellKey, []);
          this.indexes.idx_provinces_coords.get(cellKey).push({ prov: p, country: c });
          const bList = Array.isArray(p.buildings) ? p.buildings : [];
          this.indexes.idx_buildings_province.set(p.id, bList);
        });
        this.indexes.idx_provinces_country.set(c.iso, cProvs);
      });
      if (typeof PLANETS !== 'undefined' && Array.isArray(PLANETS)) {
        PLANETS.forEach(pl => this.indexes.idx_planets_id.set(pl.id, pl));
      }
      RAM_CACHE.invalidatePrefix('troops:');
      RAM_CACHE.invalidatePrefix('prov:');
      RAM_CACHE.invalidatePrefix('country:');
      this.updateStatsUI();
      this.syncToIndexedDB();
    },
    initIndexedDB() {
      try {
        if (!window.indexedDB) { this.idbReady = false; this.updateStatsUI(); return; }
        const req = indexedDB.open('dominion_sql_db', 1);
        req.onupgradeneeded = e => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('countries')) {
            const st = db.createObjectStore('countries', { keyPath: 'iso' });
            st.createIndex('idx_countries_name', 'name', { unique: false });
          }
          if (!db.objectStoreNames.contains('provinces')) {
            const st = db.createObjectStore('provinces', { keyPath: 'id' });
            st.createIndex('idx_provinces_owner', 'owner', { unique: false });
            st.createIndex('idx_provinces_country', 'countryIso', { unique: false });
          }
          if (!db.objectStoreNames.contains('saves')) {
            const st = db.createObjectStore('saves', { keyPath: 'id' });
            st.createIndex('idx_saves_date', 'savedAt', { unique: false });
          }
        };
        req.onsuccess = e => {
          this.db = e.target.result;
          this.idbReady = true;
          this.updateStatsUI();
          this.syncToIndexedDB();
        };
        req.onerror = () => { this.idbReady = false; this.updateStatsUI(); };
      } catch (e) { this.idbReady = false; }
    },
    syncToIndexedDB(snap = null) {
      if (!this.db) return;
      try {
        const tx = this.db.transaction(['countries', 'provinces', 'saves'], 'readwrite');
        const cStore = tx.objectStore('countries');
        const pStore = tx.objectStore('provinces');
        COUNTRIES.forEach(c => {
          cStore.put({ iso: c.iso, name: c.name, adminLabel: c.adminLabel, gdp: c.gdp || 0, pop: c.pop || 0 });
          c.provinces.forEach(p => {
            pStore.put({ id: p.id, countryIso: c.iso, name: p.name, owner: p.owner, lon: p.lon, lat: p.lat, troops: p.troops, buildings: p.buildings || [] });
          });
        });
        if (snap) {
          tx.objectStore('saves').put({ id: 'latest', savedAt: new Date().toISOString(), ...snap });
        }
      } catch (e) {}
    },
    exportSqlFile() {
      const esc = v => String(v ?? '').replace(/'/g, "''");
      const lines = [
        '-- DOMINION 2.0 SQL Schema & Performance Indexes',
        `-- Generated: ${new Date().toISOString()}`,
        '',
        'CREATE TABLE IF NOT EXISTS countries (',
        '  iso TEXT PRIMARY KEY,',
        '  name TEXT NOT NULL,',
        '  admin_label TEXT NOT NULL,',
        '  lon REAL, lat REAL,',
        '  gdp REAL DEFAULT 0,',
        '  population REAL DEFAULT 0',
        ');',
        '',
        'CREATE TABLE IF NOT EXISTS provinces (',
        '  id TEXT PRIMARY KEY,',
        '  country_iso TEXT NOT NULL REFERENCES countries(iso),',
        '  name TEXT NOT NULL,',
        '  owner_iso TEXT NOT NULL,',
        '  lon REAL NOT NULL, lat REAL NOT NULL,',
        '  troops INTEGER DEFAULT 0',
        ');',
        '',
        'CREATE TABLE IF NOT EXISTS province_buildings (',
        '  id INTEGER PRIMARY KEY AUTOINCREMENT,',
        '  province_id TEXT NOT NULL REFERENCES provinces(id),',
        '  building_code TEXT NOT NULL',
        ');',
        '',
        '-- فهارس الأداء (Indexes)',
        'CREATE INDEX IF NOT EXISTS idx_countries_name ON countries(name);',
        'CREATE INDEX IF NOT EXISTS idx_provinces_owner ON provinces(owner_iso);',
        'CREATE INDEX IF NOT EXISTS idx_provinces_country ON provinces(country_iso);',
        'CREATE INDEX IF NOT EXISTS idx_provinces_coords ON provinces(lon, lat);',
        'CREATE INDEX IF NOT EXISTS idx_buildings_province ON province_buildings(province_id);',
        ''
      ];
      COUNTRIES.forEach(c => {
        lines.push(`INSERT OR REPLACE INTO countries (iso, name, admin_label, lon, lat) VALUES ('${esc(c.iso)}', '${esc(c.name)}', '${esc(c.adminLabel)}', ${Number(c.lon || 0)}, ${Number(c.lat || 0)});`);
        c.provinces.forEach(p => {
          lines.push(`INSERT OR REPLACE INTO provinces (id, country_iso, name, owner_iso, lon, lat, troops) VALUES ('${esc(p.id)}', '${esc(c.iso)}', '${esc(p.name)}', '${esc(p.owner)}', ${Number(p.lon || 0)}, ${Number(p.lat || 0)}, ${Math.round(Number(p.troops || 0))});`);
          (p.buildings || []).forEach(b => {
            lines.push(`INSERT INTO province_buildings (province_id, building_code) VALUES ('${esc(p.id)}', '${esc(b)}');`);
          });
        });
      });
      const blob = new Blob([lines.join('\n')], { type: 'application/sql;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dominion_schema_indexes.sql';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setLog('تم تصدير ملف فهارس وبيانات SQL بنجاح.', 'good');
      SFX.play('done');
    },
    updateStatsUI() {
      const idxEl = document.getElementById('db-idx-count');
      if (!idxEl) return;
      const totalRecs = this.indexes.idx_countries_iso.size + this.indexes.idx_provinces_id.size + this.indexes.idx_planets_id.size;
      const cs = RAM_CACHE.stats();
      idxEl.textContent = toArNum(Object.keys(this.indexes).length);
      document.getElementById('db-rec-count').textContent = toArNum(totalRecs);
      document.getElementById('cache-hit-rate').textContent = toArNum(cs.hitRate) + '%';
      document.getElementById('cache-mem').textContent = toArNum(cs.kb) + ' KB';
      document.getElementById('cache-entries').textContent = toArNum(cs.entries);
      const idbEl = document.getElementById('idb-status');
      idbEl.textContent = this.idbReady ? 'IndexedDB متصل' : 'رامات محلية';
      idbEl.className = 'text-[10px] px-1.5 py-0.5 rounded ' + (this.idbReady ? 'bg-[#233229] text-[#91dbb2]' : 'bg-[#2f2b1e] text-[#ebd096]');
    }
  };
