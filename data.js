/* DOMINION 2.0 — بيانات العالم والدول والمحافظات والمنشآت والكواكب */
'use strict';
const SCENARIOS = [
    { id: 'modern', name: 'العالم الحديث 2027', desc: 'توازن القوى الواقعي المعاصر مع تحديات الطاقة والمياه والسباق التكنولوجي.', year: 2027, bonusTreasury: 1, bonusSci: 1 },
    { id: 'rising', name: 'صعود القوى الصاعدة', desc: 'انطلاقة اقتصادية متسارعة للدول النامية وميزانية بنية تحتية إضافية.', year: 2027, bonusTreasury: 1.35, bonusSci: 1.15 },
    { id: 'space_race', name: 'سباق الفضاء والمستعمرات', desc: 'تبدأ جميع الدول بقدرات بحثية مضاعفة للوصول إلى القمر والمريخ سريعاً.', year: 2032, bonusTreasury: 1.25, bonusSci: 1.9 },
    { id: 'tension', name: 'التوتر الجيوسياسي', desc: 'عالم متوتر ومنافسة عسكرية حادة على الموارد والممرات البحرية.', year: 2028, bonusTreasury: 1.1, bonusSci: 1.0 }
  ];

  /* كتالوج البناء والتطوير داخل كل محافظة (6 فئات كاملة!) */
  const BUILDING_CATALOG = [
    // صناعة
    { id: 'b_car', cat: 'industry', name: 'مصنع سيارات', cost: 18, days: 24, energy: -4, alloys: -6, gdpBoost: 12, rateBoost: 0.25, desc: 'يرفع الإنتاج الصناعي والصادرات.' },
    { id: 'b_steel', cat: 'industry', name: 'مصنع حديد وصلب', cost: 16, days: 22, energy: -6, alloys: 0, gdpBoost: 9, alloyRate: 0.45, desc: 'ينتج سبائك ومعادن للبناء والجيش.' },
    { id: 'b_elec', cat: 'industry', name: 'مصنع إلكترونيات ورقائق', cost: 28, days: 34, energy: -5, alloys: -8, gdpBoost: 20, sciRate: 0.55, desc: 'يدعم التكنولوجيا والبحث العلمي.' },
    { id: 'b_pharma', cat: 'industry', name: 'مصنع أدوية', cost: 14, days: 18, energy: -2, alloys: -4, gdpBoost: 8, healthBoost: 6, desc: 'يحسن الصحة العامة ويخفض الواردات.' },
    { id: 'b_refinery', cat: 'industry', name: 'معمل تكرير نفط وبتروكيماويات', cost: 24, days: 30, energy: -5, alloys: -8, gdpBoost: 16, rateBoost: 0.4, desc: 'يعظم قيمة الموارد الهيدروكربونية.' },
    // بنية تحتية
    { id: 'b_highway', cat: 'infra', name: 'شبكة طرق سريعة وجسور', cost: 10, days: 14, energy: -1, alloys: -4, gdpBoost: 6, rateBoost: 0.16, infraBoost: 8, desc: 'يقلل تكاليف النقل والتجارة الداخلية.' },
    { id: 'b_rail', cat: 'infra', name: 'خط سكك حديدية سريع', cost: 16, days: 22, energy: -2, alloys: -8, gdpBoost: 10, rateBoost: 0.24, infraBoost: 12, desc: 'يربط المحافظة بالشبكة الوطنية.' },
    { id: 'b_port', cat: 'infra', name: 'توسعة ميناء بحري / لوجستي', cost: 22, days: 26, energy: -2, alloys: -10, gdpBoost: 14, rateBoost: 0.35, infraBoost: 10, desc: 'ينشّط الصادرات وسلاسل الإمداد.' },
    { id: 'b_desal', cat: 'infra', name: 'محطة تحلية مياه', cost: 15, days: 20, energy: -4, alloys: -6, gdpBoost: 4, healthBoost: 5, infraBoost: 7, desc: 'يعزز الأمن المائي في المحافظة.' },
    // طاقة
    { id: 'b_solar', cat: 'energy', name: 'محطة طاقة شمسية', cost: 12, days: 16, energy: 14, alloys: -5, gdpBoost: 4, rateBoost: 0.12, desc: 'كهرباء نظيفة ومستدامة.' },
    { id: 'b_wind', cat: 'energy', name: 'مزرعة طاقة رياح', cost: 14, days: 18, energy: 16, alloys: -6, gdpBoost: 5, rateBoost: 0.12, desc: 'مناسبة للسواحل والمناطق المفتوحة.' },
    { id: 'b_nuclear', cat: 'energy', name: 'محطة نووية مدنية', cost: 48, days: 52, energy: 55, alloys: -18, gdpBoost: 15, sciRate: 0.4, desc: 'قدرة كهربائية أساسية ضخمة ومستقرة.' },
    // زراعة
    { id: 'b_wheat', cat: 'agri', name: 'مشروع مزارع حبوب وصوامع', cost: 9, days: 14, energy: -1, alloys: -3, gdpBoost: 5, rateBoost: 0.14, desc: 'يرفع الأمن الغذائي ويقلل الاستيراد.' },
    { id: 'b_greenhouse', cat: 'agri', name: 'بيوت زراعية ذكية وري حديث', cost: 13, days: 18, energy: -2, alloys: -4, gdpBoost: 7, rateBoost: 0.2, desc: 'إنتاج مضاعف بمياه أقل.' },
    { id: 'b_fish', cat: 'agri', name: 'منشأة استزراع سمكي', cost: 10, days: 15, energy: -1, alloys: -3, gdpBoost: 5, rateBoost: 0.15, desc: 'مصدر غذائي عالي القيمة.' },
    // خدمات مدنية
    { id: 'b_hosp', cat: 'civil', name: 'مستشفى مركزي متطور', cost: 12, days: 16, energy: -2, alloys: -4, gdpBoost: 2, healthBoost: 12, stabBoost: 3, desc: 'يرفع جودة الصحة ورضا السكان.' },
    { id: 'b_univ', cat: 'civil', name: 'جامعة ومركز أبحاث', cost: 20, days: 26, energy: -2, alloys: -5, gdpBoost: 5, sciRate: 0.65, eduBoost: 14, desc: 'يسرّع التقدم العلمي والتقني.' },
    { id: 'b_housing', cat: 'civil', name: 'حي سكني وخدمات متكاملة', cost: 14, days: 18, energy: -2, alloys: -5, gdpBoost: 6, popBoost: 0.4, stabBoost: 4, desc: 'يقلل البطالة ويرفع مستوى المعيشة.' },
    // عسكرية
    { id: 'b_barracks', cat: 'military', name: 'ثكنات ومركز تدريب عسكري', cost: 11, days: 14, energy: -1, alloys: -4, troopsAdd: 4, desc: 'يعزز الحامية ويزيد +4k قوات.' },
    { id: 'b_airbase', cat: 'military', name: 'قاعدة جوية متقدمة', cost: 26, days: 28, energy: -3, alloys: -10, troopsAdd: 6, desc: 'دعم جوي وتفوق دفاعي للمحافظة.' },
    { id: 'b_naval', cat: 'military', name: 'قاعدة بحرية ومستودع إمداد', cost: 28, days: 30, energy: -3, alloys: -12, troopsAdd: 7, desc: 'حماية السواحل وخطوط الإمداد.' }
  ];

  /* الدول بتقسيماتها الإدارية الحقيقية (adminLabel مختلف لكل دولة!) */
  const COUNTRIES = [
    {
      id: '818', iso: 'EGY', flag: '🇪🇬', name: 'مصر', adminLabel: 'محافظة', color: '#c9a25e', capital: 'القاهرة', area: '1,001,450 كم²',
      lon: 31.23, lat: 30.04, gov: 'جمهورية شبه رئاسية', difficulty: 'متوسطة', edu: 72, infra: 69, tech: 60,
      gdp: 390, pop: 114.5, energy: 60, alloys: 140, science: 42, scienceRate: 1.6, treasury: 95, treasuryRate: 0.45, stability: 68, mil: 81,
      strengths: ['موقع قناة السويس الحيوي', 'طاقة شمسية ضخمة في بنبان', 'قوة بشرية شابة وسوق كبير'],
      challenges: ['الأمن المائي ونهر النيل', 'ضغوط التضخم والعملة', 'استيراد الحبوب والمعدات'],
      resources: ['غاز طبيعي', 'طاقة شمسية', 'فوسفات', 'زراعة النيل'],
      provinces: [
        { id: 'egy_cai', name: 'القاهرة الكبرى', lon: 31.23, lat: 30.04, pop: 22.0, troops: 14, eco: 120, health: 74, edu: 78, infra: 82, cap: true, res: ['خدمات', 'صناعة'] },
        { id: 'egy_alx', name: 'الإسكندرية', lon: 29.92, lat: 31.20, pop: 6.2, troops: 6, eco: 48, health: 73, edu: 76, infra: 77, res: ['موانئ', 'غاز'] },
        { id: 'egy_mns', name: 'الدقهلية', lon: 31.94, lat: 31.16, pop: 7.4, troops: 5, eco: 36, health: 72, edu: 75, infra: 70, res: ['زراعة', 'مياه'] },
        { id: 'egy_suz', name: 'السويس', lon: 32.55, lat: 29.97, pop: 3.1, troops: 8, eco: 55, health: 70, edu: 72, infra: 79, res: ['قناة ملاحية', 'تكرير'] },
        { id: 'egy_sin', name: 'سيناء', lon: 33.80, lat: 29.50, pop: 0.7, troops: 5, eco: 18, health: 64, edu: 66, infra: 60, res: ['معادن', 'سياحة'] },
        { id: 'egy_mat', name: 'مطروح', lon: 27.24, lat: 31.35, pop: 0.8, troops: 3, eco: 14, health: 63, edu: 62, infra: 58, res: ['رياح', 'شمس'] },
        { id: 'egy_asy', name: 'أسيوط', lon: 31.18, lat: 27.18, pop: 18.0, troops: 4, eco: 30, health: 65, edu: 67, infra: 62, res: ['زراعة', 'أسمنت'] },
        { id: 'egy_lxr', name: 'الأقصر وقنا', lon: 32.64, lat: 25.69, pop: 8.5, troops: 3, eco: 24, health: 66, edu: 68, infra: 64, res: ['سياحة', 'فوسفات'] },
        { id: 'egy_asw', name: 'أسوان', lon: 32.90, lat: 24.09, pop: 2.1, troops: 4, eco: 28, health: 68, edu: 70, infra: 71, res: ['طاقة شمسية', 'كهرومائية'] },
        { id: 'egy_nv', name: 'الوادي الجديد', lon: 28.50, lat: 25.44, pop: 0.4, troops: 2, eco: 17, health: 62, edu: 64, infra: 55, res: ['فوسفات', 'طاقة شمسية'] }
      ]
    },
    {
      id: '682', iso: 'SAU', flag: '🇸🇦', name: 'السعودية', adminLabel: 'منطقة', color: '#4d9c7a', capital: 'الرياض', area: '2,149,690 كم²',
      lon: 46.72, lat: 24.71, gov: 'ملكية مطلقة', difficulty: 'متوسطة', edu: 79, infra: 82, tech: 68,
      gdp: 1080, pop: 36.9, energy: 92, alloys: 210, science: 55, scienceRate: 2.1, treasury: 620, treasuryRate: 1.35, stability: 81, mil: 76,
      strengths: ['احتياطيات نفطية وصناديق سيادية', 'تنويع اقتصادي واسع', 'موقع بين البحر الأحمر والخليج'],
      challenges: ['تقلبات أسعار النفط', 'تكلفة تحلية المياه', 'المناخ الصحراوي'],
      resources: ['نفط خام', 'طاقة شمسية', 'معادن', 'غاز'],
      provinces: [
        { id: 'sau_riy', name: 'الرياض', lon: 46.72, lat: 24.71, pop: 8.8, troops: 12, eco: 280, health: 80, edu: 81, infra: 86, cap: true, res: ['مالية', 'صناعة'] },
        { id: 'sau_jed', name: 'مكة المكرمة', lon: 39.19, lat: 21.49, pop: 8.1, troops: 7, eco: 210, health: 79, edu: 79, infra: 84, res: ['موانئ', 'خدمات'] },
        { id: 'sau_dmm', name: 'الشرقية', lon: 50.10, lat: 26.42, pop: 5.5, troops: 9, eco: 360, health: 81, edu: 82, infra: 88, res: ['نفط', 'غاز'] },
        { id: 'sau_tab', name: 'تبوك', lon: 36.57, lat: 28.38, pop: 1.8, troops: 5, eco: 80, health: 74, edu: 75, infra: 72, res: ['طاقة شمسية'] },
        { id: 'sau_med', name: 'المدينة المنورة', lon: 39.61, lat: 24.52, pop: 2.4, troops: 4, eco: 75, health: 77, edu: 77, infra: 80, res: ['معادن'] },
        { id: 'sau_abh', name: 'عسير', lon: 42.50, lat: 18.21, pop: 3.9, troops: 6, eco: 75, health: 74, edu: 74, infra: 71, res: ['زراعة', 'سياحة'] }
      ]
    },
    {
      id: '784', iso: 'ARE', flag: '🇦🇪', name: 'الإمارات', adminLabel: 'إمارة', color: '#5fa39c', capital: 'أبوظبي', area: '83,600 كم²',
      lon: 54.37, lat: 24.45, gov: 'ملكية اتحادية', difficulty: 'سهلة', edu: 85, infra: 90, tech: 78,
      gdp: 510, pop: 10.2, energy: 48, alloys: 165, science: 64, scienceRate: 2.3, treasury: 490, treasuryRate: 1.15, stability: 87, mil: 68,
      strengths: ['مركز عالمي للموانئ والمال', 'طاقة نووية وشمسية', 'ملاءة مالية عالية'],
      challenges: ['محدودية العمالة المحلية', 'تحلية المياه', 'الأمن الإقليمي'],
      resources: ['نفط وغاز', 'شمسية', 'لوجستيات'],
      provinces: [
        { id: 'are_auh', name: 'أبوظبي', lon: 54.37, lat: 24.45, pop: 3.8, troops: 8, eco: 280, health: 86, edu: 86, infra: 92, cap: true, res: ['نفط', 'نووية'] },
        { id: 'are_dxb', name: 'دبي', lon: 55.27, lat: 25.20, pop: 5.5, troops: 5, eco: 230, health: 87, edu: 85, infra: 94, res: ['تجارة', 'طيران'] }
      ]
    },
    {
      id: '840', iso: 'USA', flag: '🇺🇸', name: 'الولايات المتحدة', adminLabel: 'ولاية', color: '#4f81bd', capital: 'واشنطن', area: '9,833,517 كم²',
      lon: -77.04, lat: 38.90, gov: 'جمهورية اتحادية', difficulty: 'سهلة', edu: 88, infra: 84, tech: 96,
      gdp: 27400, pop: 335.0, energy: 1280, alloys: 680, science: 195, scienceRate: 5.8, treasury: 2100, treasuryRate: 4.5, stability: 78, mil: 98,
      strengths: ['عملة احتياط عالمية', 'ريادة التقنية والفضاء', 'اكتفاء غذائي وطاقي'],
      challenges: ['ارتفاع الدين الفيدرالي', 'صيانة البنية التحتية', 'الاستقطاب السياسي'],
      resources: ['نفط وغاز', 'زراعة', 'معادن نادرة', 'حديد'],
      provinces: [
        { id: 'usa_dc', name: 'نيويورك وواشنطن', lon: -74.00, lat: 40.71, pop: 42, troops: 18, eco: 4800, health: 86, edu: 89, infra: 88, cap: true, res: ['مالية', 'تقنية'] },
        { id: 'usa_tx', name: 'تكساس', lon: -96.80, lat: 32.78, pop: 45, troops: 16, eco: 4100, health: 82, edu: 84, infra: 85, res: ['نفط', 'فضاء'] },
        { id: 'usa_ca', name: 'كاليفورنيا', lon: -118.24, lat: 34.05, pop: 39, troops: 14, eco: 3900, health: 87, edu: 90, infra: 86, res: ['رقائق', 'زراعة'] },
        { id: 'usa_chi', name: 'إلينوي', lon: -87.62, lat: 41.88, pop: 38, troops: 10, eco: 3600, health: 84, edu: 86, infra: 84, res: ['حبوب', 'صناعة'] },
        { id: 'usa_fl', name: 'فلوريدا', lon: -81.38, lat: 28.54, pop: 35, troops: 12, eco: 2900, health: 83, edu: 84, infra: 83, res: ['فضاء', 'سياحة'] },
        { id: 'usa_wa', name: 'واشنطن', lon: -122.33, lat: 47.61, pop: 18, troops: 8, eco: 2100, health: 87, edu: 90, infra: 86, res: ['طيران', 'سحابة'] },
        { id: 'usa_co', name: 'كولورادو', lon: -104.99, lat: 39.74, pop: 16, troops: 8, eco: 1700, health: 86, edu: 88, infra: 82, res: ['معادن', 'رياح'] }
      ]
    },
    {
      id: '276', iso: 'DEU', flag: '🇩🇪', name: 'ألمانيا', adminLabel: 'ولاية اتحادية', color: '#6b9e78', capital: 'برلين', area: '357,588 كم²',
      lon: 13.40, lat: 52.52, gov: 'جمهورية اتحادية برلمانية', difficulty: 'متوسطة', edu: 90, infra: 88, tech: 88,
      gdp: 4520, pop: 84.4, energy: 235, alloys: 340, science: 118, scienceRate: 3.4, treasury: 480, treasuryRate: 1.5, stability: 83, mil: 74,
      strengths: ['صناعات هندسية دقيقة', 'مصداقية مالية', 'عمالة ماهرة'],
      challenges: ['تكلفة الطاقة الصناعية', 'الشيخوخة السكانية', 'التحول الرقمي'],
      resources: ['فحم', 'رياح', 'صناعة'],
      provinces: [
        { id: 'deu_ber', name: 'برلين وبراندنبورغ', lon: 13.40, lat: 52.52, pop: 15, troops: 8, eco: 850, health: 88, edu: 90, infra: 89, cap: true, res: ['تقنية'] },
        { id: 'deu_ham', name: 'هامبورغ والشمال', lon: 9.99, lat: 53.55, pop: 14, troops: 6, eco: 780, health: 88, edu: 89, infra: 90, res: ['موانئ', 'رياح'] },
        { id: 'deu_nrw', name: 'شمال الراين وستفاليا', lon: 7.46, lat: 51.51, pop: 18, troops: 7, eco: 1200, health: 87, edu: 88, infra: 89, res: ['صلب', 'صناعة'] },
        { id: 'deu_bay', name: 'بافاريا', lon: 11.58, lat: 48.14, pop: 13, troops: 6, eco: 980, health: 90, edu: 92, infra: 91, res: ['سيارات', 'أبحاث'] }
      ]
    },
    {
      id: '250', iso: 'FRA', flag: '🇫🇷', name: 'فرنسا', adminLabel: 'إقليم', color: '#6174a8', capital: 'باريس', area: '551,695 كم²',
      lon: 2.35, lat: 48.85, gov: 'جمهورية شبه رئاسية', difficulty: 'متوسطة', edu: 88, infra: 87, tech: 86,
      gdp: 3050, pop: 68.1, energy: 145, alloys: 260, science: 104, scienceRate: 3.1, treasury: 360, treasuryRate: 1.15, stability: 76, mil: 80,
      strengths: ['أسطول نووي ضخم', 'طيران ودفاع', 'قوة زراعية'],
      challenges: ['الدين العام', 'العجز المالي', 'الإصلاحات'],
      resources: ['طاقة نووية', 'زراعة', 'طيران'],
      provinces: [
        { id: 'fra_par', name: 'إيل دو فرانس', lon: 2.35, lat: 48.85, pop: 18, troops: 10, eco: 1100, health: 88, edu: 90, infra: 92, cap: true, res: ['خدمات', 'بحث'] },
        { id: 'fra_lyn', name: 'أوفيرني رون ألب', lon: 4.83, lat: 45.76, pop: 12, troops: 6, eco: 650, health: 87, edu: 87, infra: 86, res: ['صناعة', 'طاقة مائية'] },
        { id: 'fra_mrs', name: 'بروفانس كوت دازور', lon: 5.37, lat: 43.30, pop: 10, troops: 7, eco: 560, health: 86, edu: 85, infra: 85, res: ['موانئ', 'سياحة'] },
        { id: 'fra_bdx', name: 'أكيتين الجديدة', lon: -0.58, lat: 44.84, pop: 9, troops: 5, eco: 480, health: 85, edu: 85, infra: 84, res: ['طيران', 'زراعة'] }
      ]
    },
    {
      id: '156', iso: 'CHN', flag: '🇨🇳', name: 'الصين', adminLabel: 'مقاطعة', color: '#b5564d', capital: 'بكين', area: '9,596,961 كم²',
      lon: 116.40, lat: 39.90, gov: 'جمهورية الحزب الواحد', difficulty: 'سهلة', edu: 84, infra: 86, tech: 90,
      gdp: 18500, pop: 1410.0, energy: 2650, alloys: 920, science: 175, scienceRate: 5.2, treasury: 1650, treasuryRate: 3.9, stability: 82, mil: 95,
      strengths: ['أكبر تصنيع عالمي', 'طاقة شمسية وسكك سريعة', 'معادن نادرة'],
      challenges: ['شيخوخة السكان', 'قطاع العقارات', 'الاعتماد على الفحم'],
      resources: ['معادن نادرة', 'فحم', 'حديد', 'شمسية'],
      provinces: [
        { id: 'chn_bj', name: 'بكين وتيانجين', lon: 116.40, lat: 39.90, pop: 110, troops: 20, eco: 2800, health: 82, edu: 88, infra: 90, cap: true, res: ['قيادة', 'تقنية'] },
        { id: 'chn_sh', name: 'شنغهاي وجيانغسو', lon: 121.47, lat: 31.23, pop: 180, troops: 14, eco: 4200, health: 84, edu: 86, infra: 92, res: ['موانئ', 'مالية'] },
        { id: 'chn_sz', name: 'غوانغدونغ', lon: 114.06, lat: 22.54, pop: 150, troops: 15, eco: 3900, health: 83, edu: 85, infra: 91, res: ['إلكترونيات'] },
        { id: 'chn_cd', name: 'سيتشوان', lon: 104.06, lat: 30.57, pop: 120, troops: 10, eco: 1900, health: 78, edu: 80, infra: 82, res: ['طاقة مائية'] },
        { id: 'chn_xj', name: 'شينجيانغ', lon: 87.62, lat: 43.82, pop: 26, troops: 9, eco: 800, health: 74, edu: 76, infra: 75, res: ['نفط', 'شمسية'] }
      ]
    },
    {
      id: '826', iso: 'GBR', flag: '🇬🇧', name: 'المملكة المتحدة', adminLabel: 'مقاطعة', color: '#5d84a6', capital: 'لندن', area: '242,495 كم²',
      lon: -0.12, lat: 51.50, gov: 'ملكية دستورية', difficulty: 'متوسطة', edu: 89, infra: 86, tech: 87,
      gdp: 3340, pop: 67.8, energy: 110, alloys: 195, science: 108, scienceRate: 3.2, treasury: 340, treasuryRate: 1.05, stability: 75, mil: 79,
      strengths: ['مال وخدمات قانونية', 'جامعات عالمية', 'رياح بحرية'],
      challenges: ['نمو الإنتاجية', 'التجارة الأوروبية', 'الصحة'],
      resources: ['غاز بحري', 'رياح', 'خدمات'],
      provinces: [
        { id: 'gbr_lon', name: 'إنجلترا الجنوبية ولندن', lon: -0.12, lat: 51.50, pop: 28, troops: 10, eco: 1750, health: 86, edu: 90, infra: 88, cap: true, res: ['مالية'] },
        { id: 'gbr_man', name: 'إنجلترا الشمالية', lon: -2.24, lat: 53.48, pop: 22, troops: 7, eco: 950, health: 84, edu: 86, infra: 84, res: ['صناعة'] },
        { id: 'gbr_edi', name: 'اسكتلندا', lon: -3.19, lat: 55.95, pop: 5.5, troops: 5, eco: 380, health: 85, edu: 88, infra: 83, res: ['غاز', 'رياح'] }
      ]
    },
    {
      id: '792', iso: 'TUR', flag: '🇹🇷', name: 'تركيا', adminLabel: 'ولاية', color: '#c25b5b', capital: 'أنقرة', area: '783,562 كم²',
      lon: 32.86, lat: 39.93, gov: 'جمهورية رئاسية', difficulty: 'متوسطة', edu: 78, infra: 79, tech: 72,
      gdp: 1120, pop: 85.3, energy: 105, alloys: 195, science: 58, scienceRate: 2.0, treasury: 140, treasuryRate: 0.65, stability: 66, mil: 79,
      strengths: ['تصنيع ودفاع متطور', 'مضيق البوسفور', 'سوق أوروبي قريب'],
      challenges: ['التضخم والعملة', 'استيراد الطاقة', 'الزلازل'],
      resources: ['فحم', 'حديد', 'زراعة'],
      provinces: [
        { id: 'tur_ank', name: 'أنقرة', lon: 32.86, lat: 39.93, pop: 12, troops: 11, eco: 210, health: 78, edu: 80, infra: 82, cap: true, res: ['دفاع'] },
        { id: 'tur_ist', name: 'إسطنبول', lon: 28.98, lat: 41.01, pop: 18.5, troops: 10, eco: 390, health: 79, edu: 80, infra: 84, res: ['موانئ', 'تجارة'] },
        { id: 'tur_izm', name: 'إزمير', lon: 27.14, lat: 38.42, pop: 10.4, troops: 6, eco: 170, health: 77, edu: 78, infra: 79, res: ['زراعة'] }
      ]
    },
    {
      id: '356', iso: 'IND', flag: '🇮🇳', name: 'الهند', adminLabel: 'ولاية', color: '#cc8247', capital: 'نيودلهي', area: '3,287,263 كم²',
      lon: 77.21, lat: 28.61, gov: 'جمهورية برلمانية اتحادية', difficulty: 'متوسطة', edu: 74, infra: 72, tech: 75,
      gdp: 3890, pop: 1428.0, energy: 440, alloys: 390, science: 92, scienceRate: 3.3, treasury: 410, treasuryRate: 1.8, stability: 74, mil: 87,
      strengths: ['قوة شبابية هائلة', 'برمجيات وفضاء', 'توسع سكك وطرق'],
      challenges: ['استيراد الوقود', 'موجات الحر', 'الوظائف'],
      resources: ['حديد', 'فحم', 'شمسية'],
      provinces: [
        { id: 'ind_del', name: 'نيودلهي والشمال', lon: 77.21, lat: 28.61, pop: 280, troops: 16, eco: 920, health: 72, edu: 75, infra: 74, cap: true, res: ['زراعة'] },
        { id: 'ind_mum', name: 'ماهاراشترا', lon: 72.88, lat: 19.07, pop: 190, troops: 10, eco: 980, health: 74, edu: 77, infra: 78, res: ['مالية'] },
        { id: 'ind_blr', name: 'كارناتاكا', lon: 77.59, lat: 12.97, pop: 160, troops: 9, eco: 840, health: 75, edu: 79, infra: 77, res: ['برمجيات'] }
      ]
    },
    {
      id: '392', iso: 'JPN', flag: '🇯🇵', name: 'اليابان', adminLabel: 'محافظة', color: '#a8647c', capital: 'طوكيو', area: '377,975 كم²',
      lon: 139.69, lat: 35.69, gov: 'ملكية دستورية', difficulty: 'صعبة', edu: 93, infra: 94, tech: 94,
      gdp: 4210, pop: 123.3, energy: 310, alloys: 320, science: 124, scienceRate: 3.6, treasury: 520, treasuryRate: 1.2, stability: 88, mil: 77,
      strengths: ['روبوتات ورقائق', 'بنية تحتية فائقة', 'أمان ومؤسسات'],
      challenges: ['انكماش سكاني', 'دين عام مرتفع', 'ندرة الوقود'],
      resources: ['روبوتات', 'مصائد أسماك'],
      provinces: [
        { id: 'jpn_tok', name: 'طوكيو وكانتو', lon: 139.69, lat: 35.69, pop: 44, troops: 12, eco: 1900, health: 93, edu: 94, infra: 95, cap: true, res: ['تقنية'] },
        { id: 'jpn_osa', name: 'أوساكا وكانساي', lon: 135.50, lat: 34.69, pop: 22, troops: 8, eco: 1100, health: 92, edu: 93, infra: 94, res: ['صناعة'] }
      ]
    },
    {
      id: '076', iso: 'BRA', flag: '🇧🇷', name: 'البرازيل', adminLabel: 'ولاية', color: '#4d8a5e', capital: 'برازيليا', area: '8,515,767 كم²',
      lon: -47.88, lat: -15.79, gov: 'جمهورية اتحادية', difficulty: 'متوسطة', edu: 74, infra: 70, tech: 68,
      gdp: 2180, pop: 216.4, energy: 195, alloys: 280, science: 62, scienceRate: 2.0, treasury: 250, treasuryRate: 0.9, stability: 70, mil: 68,
      strengths: ['زراعة وحديد', 'طاقة مائية متجددة', 'نفط بحري'],
      challenges: ['فوائد مرتفعة', 'النقل الداخلي', 'حماية الأمازون'],
      resources: ['حديد', 'طاقة مائية', 'زراعة'],
      provinces: [
        { id: 'bra_bsb', name: 'برازيليا', lon: -47.88, lat: -15.79, pop: 25, troops: 9, eco: 480, health: 75, edu: 76, infra: 74, cap: true, res: ['زراعة'] },
        { id: 'bra_spo', name: 'ساو باولو', lon: -46.63, lat: -23.55, pop: 68, troops: 10, eco: 980, health: 77, edu: 79, infra: 78, res: ['صناعة'] },
        { id: 'bra_amz', name: 'الأمازون', lon: -60.02, lat: -3.11, pop: 16, troops: 5, eco: 280, health: 68, edu: 70, infra: 60, res: ['غابات', 'مياه'] }
      ]
    },
    {
      id: '643', iso: 'RUS', flag: '🇷🇺', name: 'روسيا', adminLabel: 'مقاطعة', color: '#7a6f9b', capital: 'موسكو', area: '17,098,242 كم²',
      lon: 37.62, lat: 55.75, gov: 'جمهورية شبه رئاسية', difficulty: 'صعبة', edu: 84, infra: 74, tech: 80,
      gdp: 2020, pop: 144.2, energy: 270, alloys: 420, science: 82, scienceRate: 2.3, treasury: 280, treasuryRate: 0.75, stability: 67, mil: 89,
      strengths: ['غاز ونفط ومعادن', 'فضاء ونووية', 'واجهة قطبية'],
      challenges: ['العقوبات', 'الانكماش السكاني', 'ضغوط مالية'],
      resources: ['نفط وغاز', 'يورانيوم', 'حديد'],
      provinces: [
        { id: 'rus_mos', name: 'موسكو', lon: 37.62, lat: 55.75, pop: 40, troops: 18, eco: 780, health: 78, edu: 86, infra: 82, cap: true, res: ['قيادة'] },
        { id: 'rus_spb', name: 'سانت بطرسبرغ', lon: 30.33, lat: 59.93, pop: 15, troops: 10, eco: 340, health: 77, edu: 85, infra: 80, res: ['موانئ'] },
        { id: 'rus_nvs', name: 'سيبيريا', lon: 82.92, lat: 55.00, pop: 16, troops: 8, eco: 320, health: 72, edu: 78, infra: 68, res: ['غاز', 'معادن'] }
      ]
    },
    {
      id: '036', iso: 'AUS', flag: '🇦🇺', name: 'أستراليا', adminLabel: 'ولاية', color: '#5897ad', capital: 'كانبرا', area: '7,692,024 كم²',
      lon: 149.13, lat: -35.28, gov: 'ملكية دستورية اتحادية', difficulty: 'سهلة', edu: 91, infra: 89, tech: 85,
      gdp: 1720, pop: 26.6, energy: 92, alloys: 290, science: 86, scienceRate: 2.7, treasury: 360, treasuryRate: 1.15, stability: 89, mil: 69,
      strengths: ['ليثيوم وحديد وغاز مسال', 'استقرار مؤسسي', 'شمس وفيرة'],
      challenges: ['مسافات شاسعة', 'الجفاف', 'تركز التجارة'],
      resources: ['ليثيوم', 'حديد', 'غاز مسال'],
      provinces: [
        { id: 'aus_syd', name: 'نيو ساوث ويلز', lon: 151.20, lat: -33.86, pop: 8.6, troops: 8, eco: 620, health: 90, edu: 91, infra: 90, cap: true, res: ['موانئ'] },
        { id: 'aus_per', name: 'أستراليا الغربية', lon: 115.86, lat: -31.95, pop: 2.9, troops: 4, eco: 390, health: 89, edu: 90, infra: 86, res: ['ليثيوم', 'حديد'] }
      ]
    }
  ];

  // تهيئة بيانات البناء والمالك لكل محافظة
  COUNTRIES.forEach(c => c.provinces.forEach(p => {
    p.owner = c.iso; p.buildings = []; p.queue = [];
    if (p.cap) p.buildings.push('b_hosp', 'b_univ');
  }));

  const MAP_RESOURCES = [
    { name: 'حقول نفط الخليج', lon: 49.0, lat: 26.5, color: '#e69f00', yield: 'نفط ضخم' },
    { name: 'حقل ظهر للغاز', lon: 31.8, lat: 32.5, color: '#e69f00', yield: 'غاز طبيعي' },
    { name: 'حوض برميان', lon: -102.5, lat: 31.8, color: '#e69f00', yield: 'نفط صخري' },
    { name: 'بايان أوبو', lon: 110.0, lat: 41.8, color: '#00a878', yield: 'معادن نادرة' },
    { name: 'بيلبارا', lon: 118.5, lat: -22.5, color: '#00a878', yield: 'ليثيوم وحديد' },
    { name: 'بنبان الشمسي', lon: 32.7, lat: 24.4, color: '#f0dc42', yield: 'طاقة شمسية' },
    { name: 'دلتا النيل', lon: 31.2, lat: 31.0, color: '#56b4e9', yield: 'مياه وزراعة' },
    { name: 'الأمازون', lon: -60.0, lat: -3.2, color: '#56b4e9', yield: 'مياه وغابات' },
    { name: 'حوض الرور', lon: 7.5, lat: 51.4, color: '#a8b3c2', yield: 'صلب وصناعة' }
  ];

  const MOUNTAIN_CHAINS = [
    [[73, 35], [80, 31], [86, 28], [94, 29]],
    [[-75, 5], [-77, -10], [-70, -24], [-72, -46]],
    [[-122, 54], [-115, 48], [-108, 40]],
    [[6, 45], [10, 46.5], [14, 47]]
  ];
  const MAJOR_RIVERS = [
    [[31.2, 31.4], [31.2, 30.0], [32.6, 26.0], [32.9, 24.1], [31.5, 19.5]],
    [[-73, -4], [-65, -3.5], [-50, 0]],
    [[-95, 46], [-91, 41], [-89.5, 29.5]],
    [[98, 32], [114, 30.5], [121.5, 31.2]]
  ];
  const NIGHT_LIGHTS = [
    [31.2, 30.0], [29.9, 31.2], [46.7, 24.7], [55.3, 25.2], [28.9, 41.0],
    [2.3, 48.8], [-0.1, 51.5], [13.4, 52.5], [37.6, 55.7], [77.2, 28.6],
    [116.4, 39.9], [121.5, 31.2], [139.7, 35.7], [-74.0, 40.7], [-118.2, 34.0]
  ];

  const SOLAR_BODIES = [
    { id: 'mercury', name: 'عطارد', kind: 'كوكب صخري', color: '#9c968e', r: 4.5, orbitR: 60, period: 88, angle: 0.7, radReal: '2,440 كم', grav: '3.7 م/ث²', temp: '-180 إلى 430 °م', surfBg: ['#3c3834', '#6b645c', '#8f867d'], sectors: [{ id: 'mer_1', name: 'حوض كالوريس', x: 0.34, y: 0.44, owner: 'غير مستعمر', res: 'معادن ثقيلة', pop: 0 }, { id: 'mer_2', name: 'الفوهة القطبية', x: 0.64, y: 0.54, owner: 'غير مستعمر', res: 'جليد', pop: 0 }] },
    { id: 'venus', name: 'الزهرة', kind: 'كوكب صخري', color: '#d4b47c', r: 7.4, orbitR: 92, period: 224.7, angle: 2.2, radReal: '6,052 كم', grav: '8.87 م/ث²', temp: '464 °م', surfBg: ['#634a26', '#a87d43', '#d6b275'], sectors: [{ id: 'ven_1', name: 'هضبة عشتار', x: 0.36, y: 0.36, owner: 'غير مستعمر', res: 'حرارية', pop: 0 }, { id: 'ven_2', name: 'أرض أفروديت', x: 0.65, y: 0.62, owner: 'غير مستعمر', res: 'كبريت', pop: 0 }] },
    { id: 'earth', name: 'الأرض', kind: 'كوكب محيطي', color: '#4d8fb8', r: 9.2, orbitR: 130, period: 365.25, angle: 0.4, radReal: '6,371 كم', grav: '9.81 م/ث²', temp: '15 °م', surfBg: ['#153d5c', '#2b5e46', '#9e8a63'], sectors: [{ id: 'ear_1', name: 'الشرق الأوسط وأفريقيا', x: 0.54, y: 0.48, owner: 'البشرية', res: 'شمسية وغاز', pop: 1400 }, { id: 'ear_2', name: 'أوروبا', x: 0.5, y: 0.28, owner: 'البشرية', res: 'صناعة', pop: 740 }, { id: 'ear_3', name: 'آسيا والمحيط', x: 0.74, y: 0.44, owner: 'البشرية', res: 'معادن وتصنيع', pop: 4700 }, { id: 'ear_4', name: 'الأمريكتان', x: 0.24, y: 0.46, owner: 'البشرية', res: 'زراعة وتقنية', pop: 1020 }] },
    { id: 'mars', name: 'المريخ', kind: 'كوكب صخري', color: '#c46c49', r: 6.4, orbitR: 175, period: 687.0, angle: 4.0, radReal: '3,390 كم', grav: '3.72 م/ث²', temp: '-63 °م', surfBg: ['#57281a', '#9c4c2f', '#cf7b53'], sectors: [{ id: 'mar_1', name: 'فوهة جيزيرو', x: 0.35, y: 0.38, owner: 'غير مستعمر', res: 'مياه قديمة', pop: 0 }, { id: 'mar_2', name: 'جبل أوليمبوس', x: 0.22, y: 0.32, owner: 'غير مستعمر', res: 'بركانية', pop: 0 }, { id: 'mar_3', name: 'وادي مارينيريس', x: 0.5, y: 0.58, owner: 'غير مستعمر', res: 'حديد وسيليكات', pop: 0 }, { id: 'mar_4', name: 'حوض هيلاس', x: 0.7, y: 0.66, owner: 'غير مستعمر', res: 'ضغط أعلى', pop: 0 }, { id: 'mar_5', name: 'أركاديا الجليدية', x: 0.56, y: 0.22, owner: 'غير مستعمر', res: 'جليد جوفي', pop: 0 }] },
    { id: 'jupiter', name: 'المشتري', kind: 'عملاق غازي', color: '#c7a17d', r: 16.5, orbitR: 244, period: 4333, angle: 1.5, radReal: '69,911 كم', grav: '24.79 م/ث²', temp: '-110 °م', surfBg: ['#594331', '#a67f5f', '#d9bfa2'], sectors: [{ id: 'jup_1', name: 'أوروبا', x: 0.34, y: 0.44, owner: 'غير مستعمر', res: 'محيط جليدي', pop: 0 }, { id: 'jup_2', name: 'غانيميد', x: 0.66, y: 0.48, owner: 'غير مستعمر', res: 'هيليوم-3', pop: 0 }] },
    { id: 'saturn', name: 'زحل', kind: 'عملاق حلقي', color: '#d4b483', r: 14, orbitR: 308, period: 10759, angle: 5.1, radReal: '58,232 كم', grav: '10.44 م/ث²', temp: '-140 °م', rings: true, surfBg: ['#5c4c34', '#ad9163', '#dbc497'], sectors: [{ id: 'sat_1', name: 'تيتان', x: 0.38, y: 0.46, owner: 'غير مستعمر', res: 'ميثان', pop: 0 }, { id: 'sat_2', name: 'إنسيلادوس', x: 0.68, y: 0.42, owner: 'غير مستعمر', res: 'مياه جوفية', pop: 0 }] },
    { id: 'neptune', name: 'نبتون', kind: 'عملاق جليدي', color: '#4f77b5', r: 10, orbitR: 380, period: 60190, angle: 0.9, radReal: '24,622 كم', grav: '11.15 م/ث²', temp: '-200 °م', surfBg: ['#15294d', '#2b5294', '#5c88cf'], sectors: [{ id: 'nep_1', name: 'تريتون', x: 0.45, y: 0.5, owner: 'غير مستعمر', res: 'نيتروجين', pop: 0 }] }
  ];

  const GALAXY_STARS = [
    { id: 'sol', name: 'الشمس', x: 0, y: 0, faction: 'البشرية', color: '#e6b85c', worlds: 7, links: ['ac', 'sirius', 'tau'] },
    { id: 'ac', name: 'ألفا قنطورس', x: 96, y: -42, faction: 'البشرية', color: '#f2d98a', worlds: 3, links: ['sol', 'vega'] },
    { id: 'sirius', name: 'الشعرى اليمانية', x: -112, y: 55, faction: 'غير مأهول', color: '#b8d7eb', worlds: 4, links: ['sol', 'trappist'] },
    { id: 'tau', name: 'تاو قيطس', x: -46, y: -120, faction: 'البشرية', color: '#e8c97a', worlds: 5, links: ['sol', 'vega'] },
    { id: 'vega', name: 'النسر الواقع', x: 195, y: -115, faction: 'هيمنة إيثيريس', color: '#9ab9e0', worlds: 6, links: ['ac', 'tau'] },
    { id: 'trappist', name: 'ترابيست-1', x: -185, y: 135, faction: 'جماعة ليثاري', color: '#c25b5b', worlds: 7, links: ['sirius'] }
  ];

  const TECH_BRANCHES = ['الرياضيات', 'الفيزياء الكلاسيكية', 'فيزياء الكم', 'الفيزياء النووية', 'الكيمياء', 'علم المواد', 'الأحياء', 'الوراثة', 'الطب', 'علوم الحاسب', 'الذكاء الاصطناعي', 'الروبوتات', 'تقنية النانو', 'هندسة الطاقة', 'هندسة الطيران', 'الفيزياء الفلكية', 'علوم الكواكب', 'علوم المناخ', 'التصنيع المتقدم', 'هندسة الفضاء'];
  function createFreshTech() {
    return [
      { id: 'math_1', branch: 'الرياضيات', name: 'نمذجة العمليات التطبيقية', cost: 40, prereqs: [], status: 'available', sci: true, x: 0.08, y: 0.25 },
      { id: 'cs_1', branch: 'علوم الحاسب', name: 'الحوسبة السحابية الوطنية', cost: 60, prereqs: [], status: 'available', sci: true, x: 0.08, y: 0.58 },
      { id: 'chem_1', branch: 'الكيمياء', name: 'بطاريات الحالة الصلبة', cost: 65, prereqs: [], status: 'available', sci: true, x: 0.08, y: 0.82 },
      { id: 'phys_1', branch: 'الفيزياء الكلاسيكية', name: 'الديناميكا الهوائية الحديثة', cost: 55, prereqs: ['math_1'], status: 'locked', sci: true, x: 0.28, y: 0.20 },
      { id: 'quant_1', branch: 'فيزياء الكم', name: 'كيوبتات مصححة للأخطاء', cost: 140, prereqs: ['math_1', 'cs_1'], status: 'locked', sci: true, x: 0.48, y: 0.48 },
      { id: 'nuc_1', branch: 'الفيزياء النووية', name: 'مفاعلات معيارية صغيرة', cost: 135, prereqs: ['phys_1'], status: 'locked', sci: true, x: 0.52, y: 0.20 },
      { id: 'ai_1', branch: 'الذكاء الاصطناعي', name: 'وكلاء تخطيط ذاتيون', cost: 165, prereqs: ['quant_1'], status: 'locked', sci: false, x: 0.72, y: 0.55 },
      { id: 'spc_1', branch: 'هندسة الفضاء', name: 'شبكة عبور بين الكواكب', cost: 250, prereqs: ['nuc_1', 'ai_1'], status: 'locked', sci: false, x: 0.90, y: 0.38 }
    ];
  }

  const RECRUIT_TEMPLATES = [
    { id: 'inf', name: 'لواء مشاة آلية', troops: 5, cost: 8, alloys: 4, desc: 'سريع التجنيد لتأمين الحدود والولايات.' },
    { id: 'arm', name: 'فرقة مدرعات ثقيلة', troops: 8, cost: 16, alloys: 12, desc: 'قدرة هجومية عالية لاختراق الدفاعات.' },
    { id: 'air', name: 'سرب مقاتلات ودعم جوي', troops: 6, cost: 22, alloys: 14, desc: 'سيادة جوية ودعم تكتيكي.' },
    { id: 'nav', name: 'أسطول بحري استراتيجي', troops: 7, cost: 26, alloys: 18, desc: 'حماية السواحل والمضائق.' }
  ];

  const MISSION_TEMPLATES = [
    { id: 'leo_sat', name: 'قمر رصد الأرض والطقس', target: 'earth', cost: 16, alloys: 8, days: 14, reward: '+1.2 بحث/يوم' },
    { id: 'mars_col', name: 'بعثة استيطان المريخ', target: 'mars', cost: 70, alloys: 28, days: 60, reward: '+3.5 بحث/يوم' },
    { id: 'belt_mine', name: 'محطة تعدين الكويكبات', target: 'jupiter', cost: 115, alloys: 55, days: 100, reward: '+2.0 سبائك/يوم' }
  ];
