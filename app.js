/* DOMINION 2.0 — المحرك الرئيسي للعبة والخرائط والمحاكاة والواجهة */
(() => {
  'use strict';

/* =====================================================================
     الحالة الرئيسية للعبة
     ===================================================================== */
  const state = {
    inGame: false,
    scenario: SCENARIOS[0],
    previewNation: 'EGY',
    playerIso: 'EGY',
    selectedCountry: 'EGY',
    selectedProvinceId: 'egy_cai',
    pmTab: 'industry',
    selectedBody: 'mars',
    selectedSectorId: 'mar_1',
    selectedStar: 'sol',
    selectedBranch: 'الكل',
    activeResearchId: null,
    view: 'earth',
    overlay: 'realistic',
    paused: true,
    speed: 1,
    simDays: 0,
    simHour: 12,
    quality: 'high',
    useArabicNums: false,
    opts: { provinces: true, dayNight: true, weather: true, traffic: true, globe3d: false },
    cam: { x: 0, y: 0, zoom: 1.25, rotLon: -31, rotLat: -26 },
    worldCountries: [],
    techNodes: createFreshTech(),
    resources: { treasury: 95, treasuryRate: 0.45, energy: 60, alloys: 140, alloyRate: 0.65, science: 42, scienceRate: 1.6, pop: 114.5 },
    wars: [],
    missions: [],
    clouds: [],
    starsBg: [],
    tac: { running: false, bStr: 100, rStr: 100, tick: 0, shots: [] }
  };

  for (let i = 0; i < 180; i++) state.starsBg.push({ x: Math.random(), y: Math.random(), s: Math.random() * 1.5 + 0.35, a: Math.random() * 0.6 + 0.25 });
  for (let i = 0; i < 22; i++) state.clouds.push({ lon: Math.random() * 360 - 180, lat: Math.random() * 130 - 65, rx: 14 + Math.random() * 26, ry: 7 + Math.random() * 12, spd: 0.2 + Math.random() * 0.32, alpha: 0.08 + Math.random() * 0.09 });

const toArNum = s => state.useArabicNums ? String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s);
  const getCountry = iso => {
    const ck = 'country:' + iso;
    const hit = RAM_CACHE.get(ck);
    if (hit) return hit;
    const found = DOMINION_SQL.indexes.idx_countries_iso.get(iso) || COUNTRIES.find(c => c.iso === iso) || COUNTRIES[0];
    return RAM_CACHE.set(ck, found);
  };
  const getProv = pid => {
    const ck = 'prov:' + pid;
    const hit = RAM_CACHE.get(ck);
    if (hit) return hit;
    const found = DOMINION_SQL.indexes.idx_provinces_id.get(pid);
    if (found) return RAM_CACHE.set(ck, found);
    for (const c of COUNTRIES) { const p = c.provinces.find(x => x.id === pid); if (p) return RAM_CACHE.set(ck, { prov: p, country: c }); }
    return null;
  };
  const getPlayerTroops = () => {
    const ck = 'troops:' + state.playerIso;
    const hit = RAM_CACHE.get(ck);
    if (hit !== undefined) return hit;
    const owned = DOMINION_SQL.indexes.idx_provinces_owner.get(state.playerIso);
    let s = 0;
    if (owned) owned.forEach(p => { s += p.troops; });
    else COUNTRIES.forEach(c => c.provinces.forEach(p => { if (p.owner === state.playerIso) s += p.troops; }));
    return RAM_CACHE.set(ck, s);
  };
  const formatDate = () => toArNum(new Date(Date.UTC(state.scenario.year, 0, 1 + Math.floor(state.simDays))).toISOString().slice(0, 10));
  window.toArNum = toArNum;
  const setLog = (msg, tone = 'info') => {
    const el = document.getElementById('foot-log');
    if (el) { el.textContent = `[${formatDate()}] ${msg}`; el.style.color = tone === 'good' ? '#91dbb2' : tone === 'warn' ? '#ebd096' : tone === 'crit' ? '#e58686' : '#d5dce6'; }
  };

  window.setLog = setLog;

  /* حفظ وتحميل من localStorage + IndexedDB + RAM Cache */
  function saveGame() {
    try {
      const snap = { playerIso: state.playerIso, simDays: state.simDays, resources: state.resources, wars: state.wars, scenarioId: state.scenario.id };
      RAM_CACHE.set('save:latest', snap);
      localStorage.setItem('dominion_v2_save', JSON.stringify(snap));
      DOMINION_SQL.syncToIndexedDB(snap);
      DOMINION_SQL.updateStatsUI();
      setLog('تم حفظ الحملة في الكاش و IndexedDB بنجاح.', 'good'); SFX.play('done');
    } catch (e) { setLog('تعذر الحفظ المحلي.', 'warn'); }
  }
  function checkContinueButton() {
    try {
      if (localStorage.getItem('dominion_v2_save')) document.getElementById('mm-continue').classList.remove('hidden');
    } catch (e) {}
  }

  /* =====================================================================
     خلفية الأرض ثلاثية الأبعاد المتحركة في القائمة الرئيسية!
     ===================================================================== */
  const menuCanvas = document.getElementById('menu-bg-canvas');
  const mctx = menuCanvas.getContext('2d');
  let menuRot = -25;
  function renderMenuGlobe() {
    if (document.getElementById('main-menu').classList.contains('hidden')) return;
    const w = menuCanvas.width = window.innerWidth, h = menuCanvas.height = window.innerHeight;
    mctx.fillStyle = '#050a12'; mctx.fillRect(0, 0, w, h);
    state.starsBg.forEach(s => { mctx.fillStyle = `rgba(240,235,224,${s.a * 0.7})`; mctx.fillRect(s.x * w, s.y * h, s.s, s.s); });
    menuRot += 0.08;
    const rad = Math.min(w, h) * 0.44;
    const gx = w * 0.34, gy = h * 0.52;
    const proj = d3.geoOrthographic().scale(rad).translate([gx, gy]).rotate([menuRot, -18]).clipAngle(90);
    const path = d3.geoPath(proj, mctx);
    const atmo = mctx.createRadialGradient(gx, gy, rad * 0.92, gx, gy, rad * 1.15);
    atmo.addColorStop(0, 'rgba(108,160,196,0.45)'); atmo.addColorStop(1, 'rgba(108,160,196,0)');
    mctx.fillStyle = atmo; mctx.beginPath(); mctx.arc(gx, gy, rad * 1.15, 0, Math.PI * 2); mctx.fill();
    mctx.beginPath(); path({ type: 'Sphere' });
    const og = mctx.createRadialGradient(gx - rad * 0.3, gy - rad * 0.2, 10, gx, gy, rad);
    og.addColorStop(0, '#1e4e73'); og.addColorStop(1, '#09192b'); mctx.fillStyle = og; mctx.fill();
    if (state.worldCountries.length) {
      mctx.beginPath(); state.worldCountries.forEach(f => path(f));
      mctx.fillStyle = '#365446'; mctx.fill();
      mctx.strokeStyle = 'rgba(201,162,94,0.32)'; mctx.lineWidth = 0.7; mctx.stroke();
    }
    NIGHT_LIGHTS.forEach(([lo, la]) => {
      const p = proj([lo, la]); if (!p) return;
      mctx.fillStyle = 'rgba(255,215,130,0.85)'; mctx.beginPath(); mctx.arc(p[0], p[1], 2.5, 0, Math.PI * 2); mctx.fill();
    });
  }

  /* =====================================================================
     شاشات السيناريو واختيار الدولة
     ===================================================================== */
  function renderScenarios() {
    document.getElementById('scenario-list').innerHTML = SCENARIOS.map(s => `
      <div class="rounded-xl p-4 border ${s.id === state.scenario.id ? 'border-[#c9a25e] bg-[#212d3b]' : 'border-[#2f3c4c] bg-[#131a23]'} flex flex-col justify-between gap-3">
        <div>
          <div class="font-atlas text-xl font-bold text-[#ebd096]">${s.name}</div>
          <div class="text-xs text-[#b4c0cf] mt-1 leading-relaxed">${s.desc}</div>
        </div>
        <div class="flex items-center justify-between text-xs pt-2 border-t border-[#2a3645]">
          <span class="num text-[#9aa7b8]">البداية: ${toArNum(s.year)}</span>
          <button class="pick-scn ui-btn primary py-1.5 px-3" data-id="${s.id}">اختيار ومتابعة</button>
        </div>
      </div>
    `).join('');
    document.querySelectorAll('.pick-scn').forEach(b => b.onclick = () => {
      state.scenario = SCENARIOS.find(x => x.id === b.dataset.id) || SCENARIOS[0];
      document.getElementById('ns-scenario-name').textContent = state.scenario.name;
      document.getElementById('scenario-screen').classList.add('hidden');
      document.getElementById('nation-select').classList.remove('hidden');
      renderNationSelect();
    });
  }

  function renderNationSelect(filter = '') {
    const q = filter.trim().toLowerCase();
    const list = COUNTRIES.filter(c => c.name.includes(q) || c.capital.includes(q) || c.iso.toLowerCase().includes(q));
    const el = document.getElementById('start-nation-list');
    el.innerHTML = list.map(c => `
      <button class="sn-btn w-full text-right px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer ${c.iso === state.previewNation ? 'bg-[#263344] border-[#c9a25e] text-[#efe9dc]' : 'bg-[#18202a] border-[#293544] text-[#b9c4d2] hover:bg-[#1f2936]'}" data-iso="${c.iso}">
        <div class="flex items-center gap-3 min-w-0">
          <span class="text-xl">${c.flag}</span>
          <div class="min-w-0"><div class="text-sm font-bold truncate">${c.name}</div><div class="text-[11px] text-[#8493a6]">${c.provinces.length} ${c.adminLabel} · ${c.capital}</div></div>
        </div>
        <span class="text-[10.5px] px-2 py-0.5 rounded bg-[#121820] text-[#ebd096]">${c.difficulty}</span>
      </button>
    `).join('');
    el.querySelectorAll('.sn-btn').forEach(b => b.onclick = () => { state.previewNation = b.dataset.iso; SFX.play('click'); renderNationSelect(document.getElementById('start-search').value); });

    const n = getCountry(state.previewNation);
    document.getElementById('start-dossier').innerHTML = `
      <div class="flex items-start justify-between gap-3 border-b border-[#2f3c4c] pb-3.5">
        <div class="flex items-center gap-3.5">
          <span class="text-5xl">${n.flag}</span>
          <div><h2 class="font-atlas text-2xl font-bold text-[#efe9dc]">${n.name}</h2><div class="text-xs text-[#9aa7b8]">${n.gov} · العاصمة: <strong>${n.capital}</strong> · المساحة: <span class="num">${n.area}</span></div></div>
        </div>
        <span class="text-xs px-2.5 py-1 rounded-lg bg-[#222c38] border border-[#3c4c5f] text-[#ebd096]">${n.provinces.length} ${n.adminLabel}</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div class="bg-[#121820] border border-[#2b3746] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">الناتج المحلي</div><div class="num font-bold text-sm">$${toArNum(n.gdp.toLocaleString())}B</div></div>
        <div class="bg-[#121820] border border-[#2b3746] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">السكان</div><div class="num font-bold text-[#91dbb2] text-sm">${toArNum(n.pop)}M</div></div>
        <div class="bg-[#121820] border border-[#2b3746] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">القوة العسكرية</div><div class="num font-bold text-[#e58686] text-sm">${toArNum(n.mil)}/100</div></div>
        <div class="bg-[#121820] border border-[#2b3746] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">التعليم / التقنية</div><div class="num font-bold text-[#8cb6d6] text-sm">${toArNum(n.edu)} / ${toArNum(n.tech)}</div></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div class="bg-[#141d25] border border-[#2c4236] rounded-xl p-3.5"><div class="text-xs font-bold text-[#84cc9f] mb-1.5">نقاط القوة</div><ul class="space-y-1 list-disc pr-4 text-[#d5dce6]">${n.strengths.map(s => `<li>${s}</li>`).join('')}</ul></div>
        <div class="bg-[#141d25] border border-[#4a2e2e] rounded-xl p-3.5"><div class="text-xs font-bold text-[#df8e8e] mb-1.5">التحديات الأولية</div><ul class="space-y-1 list-disc pr-4 text-[#d5dce6]">${n.challenges.map(s => `<li>${s}</li>`).join('')}</ul></div>
      </div>
    `;
  }

  function startCampaign(iso) {
    const n = getCountry(iso);
    state.inGame = true; state.playerIso = n.iso; state.selectedCountry = n.iso;
    state.selectedProvinceId = n.provinces[0].id; state.simDays = 0; state.paused = true; state.view = 'earth';
    state.wars = []; state.techNodes = createFreshTech(); state.activeResearchId = null;
    state.resources = {
      treasury: Math.round(n.treasury * state.scenario.bonusTreasury),
      treasuryRate: n.treasuryRate,
      energy: n.energy, alloys: n.alloys, alloyRate: 0.65,
      science: n.science, scienceRate: +(n.scienceRate * state.scenario.bonusSci).toFixed(1),
      pop: n.pop
    };
    document.getElementById('top-flag').textContent = n.flag;
    document.getElementById('top-nation-name').textContent = n.name;
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('nation-select').classList.add('hidden');
    resize(); focusOnLonLat(n.lon, n.lat, 3.2);
    SFX.play('done'); updateClockUI(); updateHud(); renderInspector();
    setLog(`بدأت حملة ${n.name} (${n.capital}). اضغط على أي ${n.adminLabel} لفتح إدارة المحافظة والبناء.`, 'good');
  }

  function focusOnLonLat(lon, lat, z = 3.0) {
    state.cam.zoom = z;
    const bp = d3.geoNaturalEarth1().scale(Math.min(vw / 5.3, vh / 2.8) * state.cam.zoom).translate([vw / 2, vh / 2]);
    const p = bp([lon, lat]); if (p) { state.cam.x = vw / 2 - p[0]; state.cam.y = vh / 2 - p[1]; }
    state.cam.rotLon = -lon; state.cam.rotLat = -lat;
    document.getElementById('lbl-zoom').textContent = toArNum(state.cam.zoom.toFixed(1)) + '×';
  }

  /* =====================================================================
     حلقة المحاكاة (تحديث حقيقي لكل مصنع ومشروع داخل كل محافظة!)
     ===================================================================== */
  function stepSim(dt) {
    if (!state.inGame || state.paused) return;
    const dDays = dt * 0.85 * state.speed;
    const prev = Math.floor(state.simDays); state.simDays += dDays; state.simHour = (state.simHour + dDays * 24) % 24;
    const cur = Math.floor(state.simDays);
    state.clouds.forEach(c => { c.lon += c.spd * dt * (0.4 + state.speed * 0.25); if (c.lon > 195) c.lon = -195; });
    SOLAR_BODIES.forEach(b => { if (b.period > 0) b.angle += ((2 * Math.PI) / Math.max(22, Math.sqrt(b.period) * 2.2)) * dt * (0.35 + state.speed * 0.16); });

    if (cur > prev) {
      const nDays = cur - prev;
      state.resources.treasury += state.resources.treasuryRate * nDays;
      state.resources.alloys += state.resources.alloyRate * nDays;
      state.resources.science += state.resources.scienceRate * nDays;

      // تقدم جميع مشاريع البناء داخل كل المحافظات
      COUNTRIES.forEach(c => c.provinces.forEach(p => {
        if (!p.queue) return;
        p.queue.forEach(q => {
          if (q.done) return;
          q.progress += nDays / q.days;
          if (q.progress >= 1) {
            q.done = true; q.progress = 1;
            const b = BUILDING_CATALOG.find(x => x.id === q.bid);
            if (b) {
              p.buildings.push(b.id);
              p.eco += b.gdpBoost || 0;
              p.troops += b.troopsAdd || 0;
              p.health = Math.min(100, (p.health || 70) + (b.healthBoost || 0));
              p.edu = Math.min(100, (p.edu || 70) + (b.eduBoost || 0));
              p.infra = Math.min(100, (p.infra || 70) + (b.infraBoost || 0));
              state.resources.energy += b.energy || 0;
              state.resources.treasuryRate += b.rateBoost || 0;
              state.resources.alloyRate += b.alloyRate || 0;
              state.resources.scienceRate += b.sciRate || 0;
              state.resources.pop += b.popBoost || 0;
              SFX.play('done');
              setLog(`اكتمل بناء ${b.name} في ${p.name}! انعكس أثره على الاقتصاد الوطني.`, 'good');
            }
          }
        });
        p.queue = p.queue.filter(q => !q.done);
      }));

      // البحث العلمي
      const act = state.techNodes.find(t => t.id === state.activeResearchId);
      if (act && act.status === 'active') {
        act.progress = (act.progress || 0) + (state.resources.scienceRate * nDays) / act.cost;
        if (act.progress >= 1) {
          act.progress = 1; act.status = 'done'; state.resources.scienceRate += 0.8; SFX.play('done');
          setLog(`إنجاز علمي جديد: ${act.name}.`, 'good');
          state.techNodes.forEach(t => { if (t.status === 'locked' && t.prereqs.every(pid => (state.techNodes.find(k => k.id === pid) || {}).status === 'done')) t.status = 'available'; });
          state.activeResearchId = null;
        }
      }
      state.missions.forEach(m => {
        if (m.status === 'تشغيل') return;
        m.progress += nDays / m.days;
        if (m.progress >= 1) { m.progress = 1; m.status = 'تشغيل'; state.resources.scienceRate += 1.2; setLog(`وصلت البعثة الفضائية: ${m.name}.`, 'good'); SFX.play('launch'); }
      });
      updateHud();
    }
  }

  /* =====================================================================
     محرك الرسم الكارتوغرافي الموحد
     ===================================================================== */
  const canvas = document.getElementById('sim-canvas'), ctx = canvas.getContext('2d');
  let vw = 1000, vh = 600, dpr = 1, hits = [];
  function resize() {
    const box = document.getElementById('map-stage').getBoundingClientRect();
    vw = Math.max(280, Math.floor(box.width)); vh = Math.max(220, Math.floor(box.height));
    dpr = state.quality === 'eco' ? 1 : Math.min(window.devicePixelRatio || 1, state.quality === 'high' ? 2 : 1.5);
    canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);

  async function loadAtlas() {
    try {
      const r = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json');
      const topo = await r.json();
      state.worldCountries = topojson.feature(topo, topo.objects.countries).features;
    } catch (e) {
      try {
        const r2 = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json');
        const topo = await r2.json();
        state.worldCountries = topojson.feature(topo, topo.objects.countries).features;
      } catch (e2) {}
    }
  }
  loadAtlas();

  function getProj() {
    const sc = Math.min(vw / 5.3, vh / 2.8) * state.cam.zoom;
    if (state.opts.globe3d && state.view === 'earth') {
      return d3.geoOrthographic().scale(sc * 1.42).translate([vw / 2, vh / 2]).rotate([state.cam.rotLon, state.cam.rotLat]).clipAngle(90);
    }
    return d3.geoNaturalEarth1().scale(sc).translate([vw / 2 + state.cam.x, vh / 2 + state.cam.y]);
  }
  function getBiomeColor(lon, lat) {
    const key = `bio:${Math.round(lon)}:${Math.round(lat)}`;
    const cached = RAM_CACHE.get(key);
    if (cached !== undefined) return cached;
    const a = Math.abs(lat);
    let col = '#46584b';
    if (a > 68) col = '#c8d2d8';
    else if (lat > 14 && lat < 33 && lon > -17 && lon < 62) col = '#9f8964';
    else if (lat < -18 && lat > -32 && lon > 116 && lon < 142) col = '#9a7d58';
    else if (a < 12) col = '#3c6143';
    else if (a < 45) col = '#526e49';
    return RAM_CACHE.set(key, col);
  }

  function render(now) {
    if (!state.inGame) { renderMenuGlobe(); return; }
    ctx.clearRect(0, 0, vw, vh); hits = [];
    if (state.view === 'earth') renderEarthUnified(now);
    else if (state.view === 'solar') renderSolar(now);
    else if (state.view === 'planet') renderPlanetMap();
    else renderGalaxy();
  }

  function renderEarthUnified() {
    const og = ctx.createRadialGradient(vw * 0.5, vh * 0.44, 40, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72);
    og.addColorStop(0, '#183e5d'); og.addColorStop(0.55, '#102a42'); og.addColorStop(1, '#091827');
    ctx.fillStyle = og; ctx.fillRect(0, 0, vw, vh);
    const proj = getProj(), path = d3.geoPath(proj, ctx);

    if (state.opts.globe3d) {
      ctx.beginPath(); path({ type: 'Sphere' });
      ctx.fillStyle = '#12314d'; ctx.fill();
      ctx.strokeStyle = 'rgba(116,179,224,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = 'rgba(218,229,240,0.07)'; ctx.lineWidth = 0.6; ctx.stroke();
    if (state.worldCountries.length && state.quality !== 'eco') {
      ctx.save(); ctx.strokeStyle = 'rgba(84,162,202,0.22)'; ctx.lineWidth = 4; ctx.beginPath(); state.worldCountries.forEach(f => path(f)); ctx.stroke(); ctx.restore();
    }

    const showProvs = state.opts.provinces && (state.cam.zoom >= 1.5 || state.overlay === 'political' || state.overlay === 'military');
    state.worldCountries.forEach(f => {
      const meta = COUNTRIES.find(c => c.id === String(f.id).padStart(3, '0'));
      const cent = d3.geoCentroid(f);
      ctx.beginPath(); path(f);
      if (state.overlay === 'realistic') { ctx.fillStyle = getBiomeColor(cent[0], cent[1]); ctx.fill(); ctx.strokeStyle = 'rgba(18,25,32,0.45)'; ctx.lineWidth = 0.6; ctx.stroke(); }
      else if (state.overlay === 'resources') { ctx.fillStyle = '#2b3942'; ctx.fill(); ctx.strokeStyle = 'rgba(160,175,190,0.25)'; ctx.lineWidth = 0.6; ctx.stroke(); }
      else if (state.overlay === 'military') {
        const isWar = meta && state.wars.includes(meta.iso), isP = meta && meta.iso === state.playerIso;
        ctx.fillStyle = isWar ? 'rgba(194,85,85,0.45)' : isP ? 'rgba(201,162,94,0.4)' : '#26333f'; ctx.fill();
        ctx.strokeStyle = isWar ? '#f08080' : 'rgba(160,175,190,0.3)'; ctx.lineWidth = isWar ? 1.8 : 0.7; ctx.stroke();
      } else {
        ctx.fillStyle = meta ? hexA(meta.color, 0.36) : '#2a3640'; ctx.fill();
        ctx.strokeStyle = meta ? hexA(meta.color, 0.9) : 'rgba(160,175,190,0.22)'; ctx.lineWidth = 0.9; ctx.stroke();
      }

      if (meta && showProvs && meta.provinces.length >= 2) {
        const pts = meta.provinces.map(p => ({ p, xy: proj([p.lon, p.lat]) })).filter(x => x.xy);
        if (pts.length >= 2) {
          ctx.save(); ctx.beginPath(); path(f); ctx.clip();
          const b = d3.geoPath(proj).bounds(f);
          const vor = d3.Delaunay.from(pts.map(x => x.xy)).voronoi([b[0][0] - 20, b[0][1] - 20, b[1][0] + 20, b[1][1] + 20]);
          pts.forEach((item, idx) => {
            const p = item.p, owner = getCountry(p.owner), isSel = p.id === state.selectedProvinceId;
            ctx.beginPath(); vor.renderCell(idx, ctx);
            if (state.overlay === 'political' || state.overlay === 'military' || p.owner !== meta.iso || isSel) {
              ctx.fillStyle = hexA(owner.color, isSel ? 0.65 : p.owner !== meta.iso ? 0.55 : 0.24); ctx.fill();
            }
            ctx.strokeStyle = isSel ? '#fff3c4' : 'rgba(235,220,185,0.48)'; ctx.lineWidth = isSel ? 2.2 : 0.85; ctx.stroke();
          });
          ctx.restore();
        }
      }
    });

    ctx.strokeStyle = 'rgba(92,168,214,0.68)'; ctx.lineWidth = 1.2;
    MAJOR_RIVERS.forEach(rv => { ctx.beginPath(); path({ type: 'LineString', coordinates: rv }); ctx.stroke(); });
    MOUNTAIN_CHAINS.forEach(mc => mc.forEach(pt => {
      const p = proj(pt); if (!p) return;
      ctx.fillStyle = 'rgba(225,218,204,0.4)'; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 6); ctx.lineTo(p[0] - 6, p[1] + 3); ctx.lineTo(p[0] + 6, p[1] + 3); ctx.closePath(); ctx.fill();
    }));

    if (state.opts.dayNight && !state.opts.globe3d) {
      const sunLon = ((12 - state.simHour) / 24) * 360, nc = proj([sunLon + 180, 0]);
      if (nc) { const ng = ctx.createRadialGradient(nc[0], nc[1], vw * 0.08, nc[0], nc[1], vw * 0.56); ng.addColorStop(0, 'rgba(5,10,18,0.42)'); ng.addColorStop(1, 'rgba(5,10,18,0)'); ctx.fillStyle = ng; ctx.fillRect(0, 0, vw, vh); }
    }
    if (state.opts.weather && state.quality !== 'eco') {
      state.clouds.forEach(c => {
        const p = proj([c.lon, c.lat]); if (!p) return;
        const cg = ctx.createRadialGradient(p[0], p[1], 2, p[0], p[1], c.rx * 2.2 * state.cam.zoom);
        cg.addColorStop(0, `rgba(244,247,250,${c.alpha})`); cg.addColorStop(1, 'rgba(244,247,250,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(p[0], p[1], c.rx * 2.2 * state.cam.zoom, 0, Math.PI * 2); ctx.fill();
      });
    }

    if (state.overlay === 'resources') {
      MAP_RESOURCES.forEach(res => {
        const p = proj([res.lon, res.lat]); if (!p) return;
        ctx.beginPath(); ctx.arc(p[0], p[1], 5.2, 0, Math.PI * 2); ctx.fillStyle = res.color; ctx.fill(); ctx.strokeStyle = '#11161d'; ctx.stroke();
        ctx.font = '600 10.5px Cairo'; ctx.fillStyle = '#efe9dc'; ctx.fillText(res.name, p[0] - 8, p[1] - 7);
        hits.push({ kind: 'resource', data: res, x: p[0], y: p[1], r: 10 });
      });
    }

    if (showProvs) {
      COUNTRIES.forEach(c => c.provinces.forEach(pr => {
        const p = proj([pr.lon, pr.lat]); if (!p) return;
        const isSel = pr.id === state.selectedProvinceId, owner = getCountry(pr.owner);
        ctx.fillStyle = isSel ? '#ebd096' : pr.owner === state.playerIso ? '#1f2b38' : '#3a1f1f';
        ctx.strokeStyle = owner.color; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(p[0] - 14, p[1] - 9, 28, 17, 4); ctx.fill(); ctx.stroke();
        ctx.font = '700 9.5px Cairo'; ctx.textAlign = 'center'; ctx.fillStyle = isSel ? '#11161c' : '#efe9dc';
        ctx.fillText(toArNum(pr.troops) + 'k', p[0], p[1] + 3);
        if (state.cam.zoom >= 2.0 || pr.cap) {
          ctx.font = pr.cap ? '700 10.5px Cairo' : '600 9.5px Cairo';
          ctx.fillStyle = 'rgba(10,15,20,0.88)'; ctx.fillText(pr.name, p[0] + 1, p[1] + 20);
          ctx.fillStyle = isSel ? '#ebd096' : '#efe9dc'; ctx.fillText(pr.name, p[0], p[1] + 19);
        }
        // مؤشر مباني مصغر إن كانت المحافظة بها منشآت!
        if (pr.buildings && pr.buildings.length > 0) {
          ctx.fillStyle = '#91dbb2'; ctx.beginPath(); ctx.arc(p[0] + 15, p[1] - 8, 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.textAlign = 'start';
        hits.push({ kind: 'province', data: { prov: pr, country: c }, x: p[0], y: p[1], r: 16 });
      }));
    } else {
      COUNTRIES.forEach(c => {
        const p = proj([c.lon, c.lat]); if (!p) return;
        ctx.beginPath(); ctx.arc(p[0], p[1], 3.8, 0, Math.PI * 2); ctx.fillStyle = c.iso === state.selectedCountry ? '#f4e0a8' : '#efe9dc'; ctx.fill();
        ctx.font = '700 11.5px Cairo'; ctx.textAlign = 'center'; ctx.fillStyle = '#efe9dc'; ctx.fillText(c.name, p[0], p[1] + 15); ctx.textAlign = 'start';
        hits.push({ kind: 'country', data: c, x: p[0], y: p[1], r: 18 });
      });
    }
  }

  function renderSolar() {
    ctx.fillStyle = '#090d14'; ctx.fillRect(0, 0, vw, vh);
    state.starsBg.forEach(s => { ctx.fillStyle = `rgba(240,235,224,${s.a * 0.7})`; ctx.fillRect(s.x * vw, s.y * vh, s.s, s.s); });
    const cx = vw * 0.5 + state.cam.x, cy = vh * 0.5 + state.cam.y, sc = Math.min(vw, vh) / 860 * state.cam.zoom;
    const sg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52 * sc); sg.addColorStop(0, '#fff0b3'); sg.addColorStop(0.4, 'rgba(240,184,75,0.5)'); sg.addColorStop(1, 'rgba(240,184,75,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, 52 * sc, 0, Math.PI * 2); ctx.fill();
    SOLAR_BODIES.forEach(b => {
      const rr = b.orbitR * sc;
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(154,167,184,0.22)'; ctx.stroke();
      const x = cx + Math.cos(b.angle) * rr, y = cy + Math.sin(b.angle) * rr;
      if (b.rings) { ctx.save(); ctx.translate(x, y); ctx.rotate(0.42); ctx.strokeStyle = 'rgba(212,180,131,0.68)'; ctx.lineWidth = 3.5 * sc; ctx.beginPath(); ctx.ellipse(0, 0, b.r * 1.9 * sc, b.r * 0.5 * sc, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      ctx.beginPath(); ctx.arc(x, y, Math.max(5, b.r * sc), 0, Math.PI * 2); ctx.fillStyle = b.color; ctx.fill();
      ctx.font = '700 11.5px Cairo'; ctx.textAlign = 'center'; ctx.fillStyle = '#efe9dc'; ctx.fillText(b.name, x, y + Math.max(5, b.r * sc) + 15); ctx.textAlign = 'start';
      hits.push({ kind: 'body', data: b, x, y, r: Math.max(20, b.r * sc + 8) });
    });
  }

  function renderPlanetMap() {
    const body = SOLAR_BODIES.find(b => b.id === state.selectedBody) || SOLAR_BODIES[3];
    const [c1, c2, c3] = body.surfBg;
    const bg = ctx.createRadialGradient(vw * 0.45, vh * 0.42, 40, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.7);
    bg.addColorStop(0, c3); bg.addColorStop(0.55, c2); bg.addColorStop(1, c1); ctx.fillStyle = bg; ctx.fillRect(0, 0, vw, vh);
    const pts = body.sectors.map(s => [s.x * vw, s.y * vh]);
    const vor = d3.Delaunay.from(pts).voronoi([0, 0, vw, vh]);
    body.sectors.forEach((sec, idx) => {
      const isSel = sec.id === state.selectedSectorId, isCol = sec.owner !== 'غير مستعمر';
      ctx.beginPath(); vor.renderCell(idx, ctx);
      ctx.fillStyle = isSel ? 'rgba(235,208,150,0.34)' : isCol ? 'rgba(92,160,122,0.28)' : 'rgba(15,20,28,0.18)'; ctx.fill();
      ctx.strokeStyle = isSel ? '#ebd096' : 'rgba(235,220,190,0.48)'; ctx.lineWidth = isSel ? 2.6 : 1.4; ctx.stroke();
      const [sx, sy] = pts[idx];
      ctx.beginPath(); ctx.arc(sx, sy, isCol ? 8 : 5.5, 0, Math.PI * 2); ctx.fillStyle = isCol ? '#5ca07a' : '#ebd096'; ctx.fill();
      ctx.font = '700 13px Cairo'; ctx.textAlign = 'center'; ctx.fillStyle = '#efe9dc'; ctx.fillText(sec.name, sx, sy + 22);
      ctx.font = '500 10.5px Cairo'; ctx.fillStyle = isCol ? '#91dbb2' : '#d6c8a8'; ctx.fillText(isCol ? `مستعمرة (${sec.owner})` : sec.res, sx, sy + 37); ctx.textAlign = 'start';
      hits.push({ kind: 'sector', data: { sec, body }, x: sx, y: sy, r: 42 });
    });
  }

  function renderGalaxy() {
    ctx.fillStyle = '#0d1019'; ctx.fillRect(0, 0, vw, vh);
    const cx = vw * 0.5 + state.cam.x, cy = vh * 0.5 + state.cam.y, sc = Math.min(vw, vh) / 560 * state.cam.zoom;
    GALAXY_STARS.forEach(s => s.links.forEach(id => {
      const d = GALAXY_STARS.find(k => k.id === id); if (!d || s.id > d.id) return;
      ctx.strokeStyle = 'rgba(154,167,184,0.25)'; ctx.beginPath(); ctx.moveTo(cx + s.x * sc, cy + s.y * sc); ctx.lineTo(cx + d.x * sc, cy + d.y * sc); ctx.stroke();
    }));
    GALAXY_STARS.forEach(s => {
      const x = cx + s.x * sc, y = cy + s.y * sc;
      ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fillStyle = s.color; ctx.fill();
      ctx.font = '600 11px Cairo'; ctx.textAlign = 'center'; ctx.fillStyle = '#efe9dc'; ctx.fillText(s.name, x, y + 18); ctx.textAlign = 'start';
      hits.push({ kind: 'star', data: s, x, y, r: 22 });
    });
  }

  /* =====================================================================
     لوحة التفاصيل + نافذة "إدارة المحافظة" الكاملة (6 فئات!)
     ===================================================================== */
  function renderInspector(override = null) {
    const title = document.getElementById('insp-title'), flag = document.getElementById('insp-flag'), tag = document.getElementById('insp-tag'), body = document.getElementById('insp-body');
    if (override && override.kind === 'resource') {
      title.textContent = override.data.name; flag.textContent = '◆'; tag.textContent = 'مورد';
      body.innerHTML = `<div class="bg-[#121820] border border-[#2f3c4c] rounded-xl p-3.5"><div class="font-bold text-sm">${override.data.name}</div><div class="text-[#ebd096] mt-1">${override.data.yield}</div></div>`;
      return;
    }
    if (state.view === 'planet') {
      const b = SOLAR_BODIES.find(x => x.id === state.selectedBody) || SOLAR_BODIES[3];
      const sec = b.sectors.find(s => s.id === state.selectedSectorId) || b.sectors[0];
      title.textContent = sec.name; flag.textContent = '◉'; tag.textContent = b.name;
      const isCol = sec.owner !== 'غير مستعمر';
      body.innerHTML = `<div class="grid grid-cols-2 gap-2"><div class="bg-[#121820] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">الحالة</div><div class="font-bold">${sec.owner}</div></div><div class="bg-[#121820] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">المورد</div><div class="font-bold text-[#ebd096]">${sec.res}</div></div></div>
        ${!isCol ? `<button id="i-col" class="ui-btn primary w-full py-2.5">تأسيس مستعمرة ($35B · 15 سبائك)</button>` : ''}`;
      const cb = document.getElementById('i-col');
      if (cb) cb.onclick = () => {
        if (state.resources.treasury < 35 || state.resources.alloys < 15) return setLog('تحتاج إلى $35B و15 سبائك.', 'warn');
        state.resources.treasury -= 35; state.resources.alloys -= 15; sec.owner = getCountry(state.playerIso).name;
        SFX.play('launch'); setLog(`تم تأسيس مستعمرة ${sec.name}!`, 'good'); renderInspector(); updateHud();
      };
      return;
    }
    if (state.view === 'solar') {
      const b = SOLAR_BODIES.find(x => x.id === state.selectedBody) || SOLAR_BODIES[3];
      title.textContent = b.name; flag.textContent = '◉'; tag.textContent = 'كوكب';
      body.innerHTML = `<div class="grid grid-cols-2 gap-2"><div class="bg-[#121820] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">القطر</div><div class="num font-semibold">${b.radReal}</div></div><div class="bg-[#121820] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">الولايات</div><div class="num font-bold text-[#ebd096]">${toArNum(b.sectors.length)}</div></div></div>
        <button id="i-enter-p" class="ui-btn primary w-full py-2.5">دخول خريطة ${b.name} وولاياته</button>`;
      document.getElementById('i-enter-p').onclick = () => enterPlanetView(b.id);
      return;
    }
    const found = getProv(state.selectedProvinceId);
    if (!found) return;
    const p = found.prov, owner = getCountry(p.owner), isMine = p.owner === state.playerIso, atWar = state.wars.includes(p.owner);
    title.textContent = p.name; flag.textContent = owner.flag; tag.textContent = found.country.adminLabel;
    body.innerHTML = `
      <div class="text-xs text-[#9aa7b8]">دولة: <strong class="text-[#efe9dc]">${owner.name}</strong> · النوع: <strong>${found.country.adminLabel}</strong></div>
      <div class="grid grid-cols-2 gap-2">
        <div class="bg-[#121820] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">القوات</div><div class="num font-bold text-[#e58686]">${toArNum(p.troops)}k</div></div>
        <div class="bg-[#121820] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">الناتج المحلي</div><div class="num font-bold text-[#ebd096]">$${toArNum(p.eco)}B</div></div>
        <div class="bg-[#121820] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">السكان</div><div class="num font-bold text-[#91dbb2]">${toArNum(p.pop)}M</div></div>
        <div class="bg-[#121820] rounded-lg p-2.5"><div class="text-[10px] text-[#8493a6]">المنشآت</div><div class="num font-bold text-[#8cb6d6]">${toArNum(p.buildings.length)}</div></div>
      </div>
      <div class="bg-[#121820] border border-[#2f3c4c] rounded-xl p-3 text-[11px] space-y-1">
        <div class="flex justify-between"><span>الصحة</span><span class="num text-[#91dbb2]">${toArNum(p.health || 70)}%</span></div>
        <div class="flex justify-between"><span>التعليم</span><span class="num text-[#8cb6d6]">${toArNum(p.edu || 72)}%</span></div>
        <div class="flex justify-between"><span>البنية التحتية</span><span class="num text-[#ebd096]">${toArNum(p.infra || 70)}%</span></div>
      </div>
      ${isMine ? `
        <button id="i-manage" class="ui-btn primary w-full py-2.5 text-sm">إدارة المحافظة والبناء</button>
        <button id="i-rec" class="ui-btn w-full py-2">+ تجنيد 5k قوات ($8B · 4 سبائك)</button>
      ` : `
        ${!atWar ? `<button id="i-war" class="ui-btn danger w-full py-2">إعلان الحرب على ${owner.name}</button>` : `<button id="i-atk" class="ui-btn danger w-full py-2">⚔ الهجوم والاستيلاء</button><button id="i-peace" class="ui-btn w-full py-2">عرض سلام</button>`}
      `}
    `;
    const mg = document.getElementById('i-manage'); if (mg) mg.onclick = () => openProvinceModal(p);
    const rc = document.getElementById('i-rec'); if (rc) rc.onclick = () => {
      if (state.resources.treasury < 8 || state.resources.alloys < 4) return setLog('الموارد غير كافية.', 'warn');
      state.resources.treasury -= 8; state.resources.alloys -= 4; p.troops += 5; SFX.play('done'); setLog(`تم تجنيد 5k قوات في ${p.name}.`, 'good'); renderInspector(); updateHud();
    };
    const wb = document.getElementById('i-war'); if (wb) wb.onclick = () => { state.wars.push(p.owner); SFX.play('war'); setLog(`أُعلنت الحرب على ${owner.name}!`, 'crit'); renderInspector(); };
    const ak = document.getElementById('i-atk'); if (ak) ak.onclick = () => attackProvince(p);
    const pc = document.getElementById('i-peace'); if (pc) pc.onclick = () => { state.wars = state.wars.filter(x => x !== p.owner); setLog(`تم السلام مع ${owner.name}.`, 'good'); renderInspector(); };
  }

  function openProvinceModal(p) {
    document.getElementById('province-modal').classList.remove('hidden');
    document.getElementById('pm-title').textContent = `إدارة ${p.name}`;
    document.getElementById('pm-sub').textContent = `المنشآت الحالية: ${toArNum(p.buildings.length)} · المشاريع الجارية: ${toArNum(p.queue.length)} · الخزينة: $${toArNum(Math.round(state.resources.treasury))}B`;
    const tabs = [
      ['industry', 'الصناعة'], ['infra', 'البنية التحتية'], ['energy', 'الطاقة'],
      ['agri', 'الزراعة'], ['civil', 'الخدمات المدنية'], ['military', 'المنشآت العسكرية'], ['queue', 'المشاريع الجارية']
    ];
    document.getElementById('pm-tabs').innerHTML = tabs.map(([id, lbl]) => `
      <button class="pm-tab ui-btn py-1.5 px-3 text-xs ${state.pmTab === id ? 'active-tab' : ''}" data-t="${id}">${lbl}</button>
    `).join('');
    document.querySelectorAll('.pm-tab').forEach(b => b.onclick = () => { state.pmTab = b.dataset.t; openProvinceModal(p); });

    const body = document.getElementById('pm-body');
    if (state.pmTab === 'queue') {
      body.innerHTML = p.queue.length
        ? `<div class="space-y-2.5">${p.queue.map(q => `<div class="bg-[#121820] border border-[#2f3c4c] rounded-xl p-3.5 text-xs"><div class="flex justify-between font-bold"><span>${q.name}</span><span class="num text-[#ebd096]">${toArNum(Math.round(q.progress * 100))}%</span></div><div class="w-full h-2 bg-[#222c38] rounded mt-2 overflow-hidden"><div class="h-full bg-[#c9a25e]" style="width:${Math.round(q.progress * 100)}%"></div></div></div>`).join('')}</div>`
        : `<div class="text-xs text-[#8f9eb0]">لا توجد مشاريع قيد الإنشاء حالياً في هذه المحافظة.</div>`;
      return;
    }

    const items = BUILDING_CATALOG.filter(x => x.cat === state.pmTab);
    body.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">${items.map(b => `
      <div class="bg-[#121820] border border-[#2f3c4c] rounded-xl p-4 flex flex-col justify-between gap-2.5 text-xs">
        <div>
          <div class="font-bold text-sm text-[#efe9dc]">${b.name}</div>
          <div class="text-[#9aa7b8] mt-1">${b.desc}</div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#24303e]">
          <span class="num text-[11px] text-[#ebd096]">$${toArNum(b.cost)}B · ${toArNum(b.days)} يوم · سبائك ${toArNum(Math.abs(b.alloys || 0))}</span>
          <button class="build-btn ui-btn primary py-1.5 px-3" data-bid="${b.id}">بدء البناء</button>
        </div>
      </div>
    `).join('')}</div>`;
    body.querySelectorAll('.build-btn').forEach(btn => btn.onclick = () => {
      const b = BUILDING_CATALOG.find(x => x.id === btn.dataset.bid);
      if (state.resources.treasury < b.cost || state.resources.alloys < Math.abs(b.alloys || 0)) {
        return setLog(`التمويل غير كافٍ لبناء ${b.name}.`, 'warn');
      }
      state.resources.treasury -= b.cost;
      state.resources.alloys -= Math.abs(b.alloys || 0);
      p.queue.push({ bid: b.id, name: b.name, progress: 0, days: b.days, done: false });
      SFX.play('done'); setLog(`بدأ مشروع بناء ${b.name} في ${p.name}.`, 'good');
      openProvinceModal(p); updateHud();
    });
  }

  function attackProvince(targetProv) {
    const mine = []; COUNTRIES.forEach(c => c.provinces.forEach(p => { if (p.owner === state.playerIso) mine.push(p); }));
    const best = mine.sort((a, b) => b.troops - a.troops)[0];
    if (!best || best.troops < 3) return setLog('جنّد قوات أولاً قبل الهجوم!', 'warn');
    if (best.troops * (0.85 + Math.random() * 0.35) > targetProv.troops * (0.8 + Math.random() * 0.3)) {
      targetProv.owner = state.playerIso; targetProv.troops = Math.max(2, Math.floor(best.troops * 0.45));
      best.troops = Math.max(2, best.troops - targetProv.troops); state.resources.treasuryRate += 0.25;
      SFX.play('done'); setLog(`انتصار! تم ضم ${targetProv.name} إلى دولتك.`, 'good');
    } else {
      best.troops = Math.max(1, best.troops - 3); targetProv.troops = Math.max(1, targetProv.troops - 2);
      SFX.play('battle'); setLog(`تم صد الهجوم على ${targetProv.name}.`, 'crit');
    }
    renderInspector(); updateHud();
  }

  function enterPlanetView(id) {
    state.selectedBody = id; const b = SOLAR_BODIES.find(x => x.id === id) || SOLAR_BODIES[3];
    state.selectedSectorId = b.sectors[0].id; state.view = 'planet';
    document.getElementById('earth-ov-bar').classList.add('hidden');
    document.getElementById('planet-back-bar').classList.remove('hidden'); document.getElementById('planet-back-bar').classList.add('flex');
    document.getElementById('planet-view-title').textContent = `خريطة ${b.name} (${toArNum(b.sectors.length)} ولايات)`;
    SFX.play('click'); renderInspector();
  }

  function openMilitaryModal() {
    document.getElementById('military-modal').classList.remove('hidden');
    document.getElementById('mil-recruit-list').innerHTML = RECRUIT_TEMPLATES.map(r => `
      <div class="rounded-xl p-3 border border-[#2f3c4c] bg-[#131a23] flex items-center justify-between gap-2 text-xs">
        <div><div class="font-bold text-[#efe9dc]">${r.name} (+${toArNum(r.troops)}k)</div><div class="text-[11px] text-[#9aa7b8]">$${toArNum(r.cost)}B · ${toArNum(r.alloys)} سبائك · ${r.desc}</div></div>
        <button class="rec-btn ui-btn primary py-1.5 px-3" data-id="${r.id}">تجنيد</button>
      </div>
    `).join('');
    document.querySelectorAll('.rec-btn').forEach(b => b.onclick = () => {
      const tpl = RECRUIT_TEMPLATES.find(x => x.id === b.dataset.id);
      if (state.resources.treasury < tpl.cost || state.resources.alloys < tpl.alloys) return setLog('الموارد غير كافية.', 'warn');
      state.resources.treasury -= tpl.cost; state.resources.alloys -= tpl.alloys;
      getCountry(state.playerIso).provinces[0].troops += tpl.troops; SFX.play('done');
      setLog(`تم تشكيل ${tpl.name}.`, 'good'); openMilitaryModal(); updateHud();
    });
    document.getElementById('mil-wars-list').innerHTML = state.wars.length
      ? state.wars.map(iso => `<div class="flex justify-between"><span>حرب ضد ${getCountry(iso).flag} ${getCountry(iso).name}</span><span class="text-[#e58686] font-bold">جارية</span></div>`).join('')
      : '<div class="text-[#8493a6]">لا توجد حروب حالية.</div>';
    drawTactical();
  }

  let tacTimer = null;
  function drawTactical() {
    const tc = document.getElementById('tactical-canvas'), r = tc.parentElement.getBoundingClientRect();
    tc.width = Math.max(280, Math.floor(r.width)); tc.height = Math.max(180, Math.floor(r.height));
    const g = tc.getContext('2d'), w = tc.width, h = tc.height;
    g.fillStyle = '#1c2b1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4969'; g.fillRect(w * 0.48, 0, w * 0.05, h);
    const sh = Math.min(55, state.tac.tick * 1.1);
    g.fillStyle = '#c9a25e'; g.fillRect(w * 0.22 + sh - 20, h * 0.42, 40, 22);
    g.fillStyle = '#c25555'; g.fillRect(w * 0.76 - sh * 0.45 - 20, h * 0.42, 40, 22);
    state.tac.shots.forEach(s => { g.strokeStyle = '#ebd096'; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x1, s.y1); g.lineTo(s.x2, s.y2); g.stroke(); });
    document.getElementById('tac-b-str').textContent = toArNum(Math.max(0, Math.round(state.tac.bStr))) + '%';
    document.getElementById('tac-r-str').textContent = toArNum(Math.max(0, Math.round(state.tac.rStr))) + '%';
  }
  function stepTac() {
    if (!state.tac.running) return;
    state.tac.tick++; state.tac.bStr -= Math.random() * 1.1; state.tac.rStr -= Math.random() * 1.35;
    const tc = document.getElementById('tactical-canvas');
    state.tac.shots = [{ x1: tc.width * 0.28, y1: tc.height * 0.48, x2: tc.width * 0.72, y2: tc.height * 0.48 }];
    if (state.tac.tick % 4 === 0) SFX.play('battle'); drawTactical();
    if (state.tac.rStr <= 15 || state.tac.bStr <= 15 || state.tac.tick > 50) { state.tac.running = false; state.tac.shots = []; drawTactical(); return; }
    tacTimer = setTimeout(stepTac, 180);
  }

  function renderTechModal() {
    document.getElementById('tech-branches').innerHTML = ['الكل', ...TECH_BRANCHES].map(b => `<button class="br-btn text-right px-3 py-1.5 rounded-lg text-xs whitespace-nowrap cursor-pointer ${state.selectedBranch === b ? 'bg-[#253242] text-[#ebd096] border border-[#c9a25e]/55' : 'text-[#9aa7b8]'}" data-b="${b}">${b}</button>`).join('');
    document.querySelectorAll('.br-btn').forEach(x => x.onclick = () => { state.selectedBranch = x.dataset.b; renderTechModal(); });
    const tc = document.getElementById('tech-graph-canvas'), tr = tc.parentElement.getBoundingClientRect();
    tc.width = Math.max(300, Math.floor(tr.width)); tc.height = Math.max(140, Math.floor(tr.height));
    const g = tc.getContext('2d'); g.clearRect(0, 0, tc.width, tc.height);
    state.techNodes.forEach(n => n.prereqs.forEach(pid => { const p = state.techNodes.find(k => k.id === pid); if (!p) return; g.strokeStyle = 'rgba(148,163,184,0.3)'; g.beginPath(); g.moveTo(p.x * tc.width, p.y * tc.height); g.lineTo(n.x * tc.width, n.y * tc.height); g.stroke(); }));
    state.techNodes.forEach(n => { g.fillStyle = n.status === 'done' ? '#5ca07a' : n.status === 'active' ? '#6ca0c4' : n.status === 'available' ? '#c9a25e' : '#475569'; g.beginPath(); g.arc(n.x * tc.width, n.y * tc.height, 7, 0, Math.PI * 2); g.fill(); });
    const items = state.selectedBranch === 'الكل' ? state.techNodes : state.techNodes.filter(n => n.branch === state.selectedBranch);
    document.getElementById('tech-cards').innerHTML = items.map(n => `<div class="rounded-xl p-3.5 border border-[#2f3c4c] bg-[#131a23] text-xs space-y-2"><div class="flex justify-between"><div><div class="text-[11px] text-[#9aa7b8]">${n.branch}</div><div class="font-bold text-sm">${n.name}</div></div><span class="${n.sci ? 'badge-sci' : 'badge-fic'} h-fit">${n.sci ? 'علمي' : 'مستقبلي'}</span></div>${n.status === 'available' ? `<button class="start-t ui-btn primary py-1.5" data-id="${n.id}">ابدأ البحث</button>` : ''}</div>`).join('');
    document.querySelectorAll('.start-t').forEach(b => b.onclick = () => { const old = state.techNodes.find(x => x.status === 'active'); if (old) old.status = 'available'; const nxt = state.techNodes.find(x => x.id === b.dataset.id); if (nxt) { nxt.status = 'active'; nxt.progress = 0; state.activeResearchId = nxt.id; SFX.play('done'); setLog(`بدأ البحث في: ${nxt.name}.`, 'good'); renderTechModal(); updateHud(); } });
  }

  function renderSpaceModal() {
    document.getElementById('space-options').innerHTML = MISSION_TEMPLATES.map(m => `<div class="rounded-xl p-3.5 border border-[#2f3c4c] bg-[#131a23] flex items-center justify-between text-xs"><div><div class="font-bold">${m.name}</div><div class="text-[11px] text-[#9aa7b8]">$${toArNum(m.cost)}B · ${toArNum(m.alloys)} سبائك · ${m.reward}</div></div><button class="launch-m ui-btn primary py-1.5 px-3" data-id="${m.id}">إطلاق</button></div>`).join('');
    document.querySelectorAll('.launch-m').forEach(b => b.onclick = () => {
      const m = MISSION_TEMPLATES.find(x => x.id === b.dataset.id);
      if (state.resources.treasury < m.cost || state.resources.alloys < m.alloys) return setLog('الموارد غير كافية.', 'warn');
      state.resources.treasury -= m.cost; state.resources.alloys -= m.alloys;
      state.missions.push({ name: m.name, target: m.target, progress: 0, days: m.days, status: 'في المسار' });
      SFX.play('launch'); setLog(`تم إطلاق ${m.name}!`, 'good'); renderSpaceModal(); updateHud();
    });
    document.getElementById('space-active').innerHTML = state.missions.length ? state.missions.map(m => `<div class="rounded-xl p-3 border border-[#2f3c4c] bg-[#131a23] text-xs"><div class="flex justify-between"><span>${m.name}</span><span class="text-[#ebd096]">${m.status}</span></div></div>`).join('') : '<div class="text-xs text-[#8493a6]">لا توجد بعثات بعد.</div>';
  }

  function switchView(v) {
    state.view = v; state.cam.x = 0; state.cam.y = 0; state.cam.zoom = v === 'earth' ? 1.25 : 1.0;
    document.querySelectorAll('.rail-btn[data-layer]').forEach(b => b.classList.toggle('active', b.dataset.layer === v));
    document.getElementById('earth-ov-bar').classList.toggle('hidden', v !== 'earth');
    document.getElementById('planet-back-bar').classList.add('hidden');
    SFX.play('click'); renderInspector();
  }
  function updateClockUI() {
    document.getElementById('lbl-play').textContent = state.paused ? 'متوقف' : 'يعمل';
    document.getElementById('icon-play').setAttribute('data-lucide', state.paused ? 'play' : 'pause');
    if (window.lucide) lucide.createIcons();
  }
  function updateHud() {
    document.getElementById('top-date').textContent = formatDate();
    document.getElementById('res-treasury').textContent = `$${toArNum(Math.round(state.resources.treasury))}B`;
    document.getElementById('res-energy').textContent = `${toArNum(Math.round(state.resources.energy))} GW`;
    document.getElementById('res-troops').textContent = `${toArNum(getPlayerTroops())}k`;
    document.getElementById('res-alloys').textContent = `${toArNum(Math.round(state.resources.alloys))}`;
    document.getElementById('res-science').textContent = `${toArNum(Math.round(state.resources.science))}`;
    const act = state.techNodes.find(t => t.id === state.activeResearchId);
    document.getElementById('foot-tech-name').textContent = act ? act.name : 'لا يوجد';
    document.getElementById('foot-tech-pct').textContent = act ? `${toArNum(Math.round((act.progress || 0) * 100))}%` : '';
  }

  /* ربط القائمة الرئيسية */
  document.getElementById('mm-new').onclick = () => { document.getElementById('main-menu').classList.add('hidden'); document.getElementById('nation-select').classList.remove('hidden'); renderNationSelect(); };
  document.getElementById('mm-continue').onclick = () => {
    try {
      const s = JSON.parse(localStorage.getItem('dominion_v2_save'));
      if (s && s.playerIso) { startCampaign(s.playerIso); state.simDays = s.simDays || 0; state.resources = s.resources || state.resources; state.wars = s.wars || []; updateHud(); }
    } catch (e) {}
  };
  document.getElementById('mm-scenarios').onclick = () => { document.getElementById('main-menu').classList.add('hidden'); document.getElementById('scenario-screen').classList.remove('hidden'); renderScenarios(); };
  document.getElementById('mm-guide').onclick = () => document.getElementById('guide-modal').classList.remove('hidden');
  document.getElementById('mm-settings').onclick = () => document.getElementById('settings-popover').classList.remove('hidden');
  document.getElementById('mm-credits').onclick = () => document.getElementById('credits-modal').classList.remove('hidden');
  document.getElementById('btn-scn-back').onclick = () => { document.getElementById('scenario-screen').classList.add('hidden'); document.getElementById('main-menu').classList.remove('hidden'); };
  document.getElementById('btn-ns-back').onclick = () => { document.getElementById('nation-select').classList.add('hidden'); document.getElementById('main-menu').classList.remove('hidden'); };
  document.getElementById('btn-confirm-start').onclick = () => startCampaign(state.previewNation);
  document.getElementById('start-search').oninput = e => renderNationSelect(e.target.value);
  document.getElementById('btn-menu-home').onclick = () => { state.paused = true; updateClockUI(); document.getElementById('main-menu').classList.remove('hidden'); state.inGame = false; };
  document.getElementById('btn-close-guide').onclick = () => document.getElementById('guide-modal').classList.add('hidden');
  document.getElementById('btn-close-credits').onclick = () => document.getElementById('credits-modal').classList.add('hidden');

  /* ربط أدوات اللعب */
  document.getElementById('btn-save-game').onclick = saveGame;
  document.getElementById('btn-play-pause').onclick = () => { state.paused = !state.paused; updateClockUI(); SFX.play('click'); };
  document.querySelectorAll('.speed-btn').forEach(b => b.onclick = () => { state.speed = Number(b.dataset.speed); document.querySelectorAll('.speed-btn').forEach(k => k.className = 'speed-btn px-2.5 py-0.5 text-xs font-bold rounded cursor-pointer ' + (Number(k.dataset.speed) === state.speed ? 'text-[#ebd096] bg-[#2a3645]' : 'text-[#8f9eb0]')); });
  document.querySelectorAll('.rail-btn[data-layer]').forEach(b => b.onclick = () => switchView(b.dataset.layer));
  document.getElementById('btn-back-solar').onclick = () => switchView('solar');
  document.querySelectorAll('.ov-btn').forEach(b => b.onclick = () => { state.overlay = b.dataset.ov; document.querySelectorAll('.ov-btn').forEach(k => k.classList.toggle('active-tab', k === b)); document.getElementById('res-legend').classList.toggle('hidden', state.overlay !== 'resources'); });
  document.getElementById('btn-globe-toggle').onclick = () => { state.opts.globe3d = !state.opts.globe3d; document.getElementById('btn-globe-toggle').classList.toggle('active-tab', state.opts.globe3d); };
  document.getElementById('btn-zoom-in').onclick = () => { state.cam.zoom = Math.min(6, state.cam.zoom * 1.28); document.getElementById('lbl-zoom').textContent = toArNum(state.cam.zoom.toFixed(1)) + '×'; };
  document.getElementById('btn-zoom-out').onclick = () => { state.cam.zoom = Math.max(0.65, state.cam.zoom / 1.28); document.getElementById('lbl-zoom').textContent = toArNum(state.cam.zoom.toFixed(1)) + '×'; };
  document.getElementById('btn-zoom-reset').onclick = () => { state.cam.x = 0; state.cam.y = 0; state.cam.zoom = 1.25; };
  document.getElementById('btn-toggle-insp').onclick = () => { document.getElementById('app-shell').classList.toggle('insp-closed'); setTimeout(resize, 30); };
  document.getElementById('btn-close-insp').onclick = () => { document.getElementById('app-shell').classList.add('insp-closed'); setTimeout(resize, 30); };
  document.getElementById('btn-toggle-settings').onclick = () => { document.getElementById('settings-popover').classList.toggle('hidden'); DOMINION_SQL.updateStatsUI(); };
  document.getElementById('btn-rebuild-idx').onclick = () => { DOMINION_SQL.buildIndexes(); setLog('تمت إعادة بناء فهارس SQL ومزامنة الرامات.', 'good'); SFX.play('done'); };
  document.getElementById('btn-clear-cache').onclick = () => { RAM_CACHE.clear(); DOMINION_SQL.updateStatsUI(); setLog('تم مسح كاش الرامات (RAM Cache) بنجاح.', 'info'); SFX.play('click'); };
  document.getElementById('btn-export-sql').onclick = () => DOMINION_SQL.exportSqlFile();
  document.getElementById('btn-close-settings').onclick = () => document.getElementById('settings-popover').classList.add('hidden');
  document.getElementById('btn-toggle-sound').onclick = () => { SFX.muted = !SFX.muted; document.getElementById('icon-sound').setAttribute('data-lucide', SFX.muted ? 'volume-x' : 'volume-2'); if (window.lucide) lucide.createIcons(); };
  document.querySelectorAll('.q-btn').forEach(b => b.onclick = () => { state.quality = b.dataset.q; document.querySelectorAll('.q-btn').forEach(k => k.classList.toggle('active-tab', k === b)); resize(); });
  document.getElementById('opt-ar-nums').onchange = e => { state.useArabicNums = e.target.checked; updateHud(); renderInspector(); };
  document.getElementById('opt-provinces').onchange = e => state.opts.provinces = e.target.checked;
  document.getElementById('opt-daynight').onchange = e => state.opts.dayNight = e.target.checked;
  document.getElementById('opt-weather').onchange = e => state.opts.weather = e.target.checked;
  document.getElementById('opt-traffic').onchange = e => state.opts.traffic = e.target.checked;

  document.getElementById('btn-close-pm').onclick = () => document.getElementById('province-modal').classList.add('hidden');
  document.getElementById('btn-open-military').onclick = openMilitaryModal;
  document.getElementById('btn-close-military').onclick = () => { state.tac.running = false; clearTimeout(tacTimer); document.getElementById('military-modal').classList.add('hidden'); };
  document.getElementById('btn-tac-engage').onclick = () => { if (!state.tac.running) { state.tac.running = true; stepTac(); } };
  document.getElementById('btn-tac-reset').onclick = () => { state.tac = { running: false, bStr: 100, rStr: 100, tick: 0, shots: [] }; clearTimeout(tacTimer); drawTactical(); };
  document.getElementById('btn-open-tech').onclick = () => { document.getElementById('tech-modal').classList.remove('hidden'); renderTechModal(); };
  document.getElementById('foot-tech-btn').onclick = () => { document.getElementById('tech-modal').classList.remove('hidden'); renderTechModal(); };
  document.getElementById('btn-close-tech').onclick = () => document.getElementById('tech-modal').classList.add('hidden');
  document.getElementById('btn-open-space').onclick = () => { document.getElementById('space-modal').classList.remove('hidden'); renderSpaceModal(); };
  document.getElementById('btn-close-space').onclick = () => document.getElementById('space-modal').classList.add('hidden');

  let drag = false, last = { x: 0, y: 0 }, down = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', e => { drag = true; last = { x: e.clientX, y: e.clientY }; down = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const tip = document.getElementById('hover-tooltip');
    if (drag) {
      const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
      if (state.opts.globe3d && state.view === 'earth') { state.cam.rotLon += dx * 0.3; state.cam.rotLat = Math.max(-75, Math.min(75, state.cam.rotLat - dy * 0.25)); }
      else { state.cam.x += dx; state.cam.y += dy; }
      tip.classList.add('hidden'); return;
    }
    const h = hits.find(k => Math.hypot(k.x - mx, k.y - my) < k.r);
    if (h) {
      tip.classList.remove('hidden'); tip.style.left = Math.max(12, Math.min(vw - 220, mx + 12)) + 'px'; tip.style.top = Math.max(12, Math.min(vh - 64, my + 12)) + 'px';
      tip.innerHTML = h.kind === 'province' ? `<strong class="text-[#ebd096]">${h.data.prov.name}</strong><div class="text-[#9aa7b8] text-[11px]">${h.data.country.adminLabel} · قوات ${toArNum(h.data.prov.troops)}k</div>` : `<strong class="text-[#efe9dc]">${h.data.name}</strong>`;
    } else tip.classList.add('hidden');
  });
  window.addEventListener('pointerup', e => {
    if (!drag) return; drag = false;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
      const rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
      const h = hits.find(k => Math.hypot(k.x - mx, k.y - my) < k.r);
      if (h) {
        SFX.play('click'); document.getElementById('app-shell').classList.remove('insp-closed');
        if (h.kind === 'country') { state.selectedCountry = h.data.iso; state.selectedProvinceId = h.data.provinces[0].id; focusOnLonLat(h.data.lon, h.data.lat, Math.max(state.cam.zoom, 2.5)); renderInspector(); }
        else if (h.kind === 'province') { state.selectedCountry = h.data.country.iso; state.selectedProvinceId = h.data.prov.id; renderInspector(); }
        else if (h.kind === 'body') enterPlanetView(h.data.id);
        else if (h.kind === 'sector') { state.selectedSectorId = h.data.sec.id; renderInspector(); }
        else if (h.kind === 'resource') renderInspector(h);
        else if (h.kind === 'star') { state.selectedStar = h.data.id; renderInspector(); }
      }
    }
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); state.cam.zoom = Math.max(0.65, Math.min(6, state.cam.zoom * (e.deltaY < 0 ? 1.15 : 0.87))); document.getElementById('lbl-zoom').textContent = toArNum(state.cam.zoom.toFixed(1)) + '×'; }, { passive: false });

  function hexA(hex, a) { const h = hex.replace('#', ''); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; }

  let prevT = performance.now(), frames = 0, fTimer = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - prevT) / 1000); prevT = now;
    frames++; fTimer += dt;
    if (fTimer >= 0.75) { document.getElementById('foot-fps').textContent = Math.round(frames / fTimer) + ' FPS'; frames = 0; fTimer = 0; }
    stepSim(dt); render(now); requestAnimationFrame(loop);
  }

  window.onload = () => {
    if (window.lucide) lucide.createIcons();
    DOMINION_SQL.buildIndexes();
  DOMINION_SQL.initIndexedDB();
  checkContinueButton();
    resize(); renderInspector(); updateHud(); updateClockUI();
    requestAnimationFrame(loop);
  };
})();
