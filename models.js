// models.js — Danh sách các model xe máy trên Chợ Tốt
// brand: ID hãng xe, model: ID dòng xe, name: tên folder, display: tên hiển thị

const BRANDS = {
  1: 'honda',
  2: 'yamaha',
  3: 'piaggio',
  4: 'suzuki',
  5: 'sym',
  6: 'vespa',
  8: 'benelli',
  9: 'bmw',
  11: 'daewoo',
  14: 'halim',
  15: 'harley_davidson',
  17: 'kawasaki',
  20: 'ktm',
  21: 'kymco',
  22: 'lambretta',
  26: 'win',
  31: 'vento',
  32: 'victoria',
  34: 'creax',
  37: 'peugeot',
  38: 'gpx',
  39: 'atila',
  41: 'detech',
  44: 'feliz',
  45: 'yadea',
  48: 'imx',
  57: 'cub_generic',
  58: 'ally',
  63: 'velia',
  81: 'cub_50',
};

const MODELS = {
  // ============================================================
  // TYPE 1 — XE TAY GA (Scooter)
  // ============================================================
  tayga: [
    // --- Honda ---
    { brand: 1, model: 3,   name: 'air_blade',       display: 'Honda Air Blade' },
    { brand: 1, model: 333, name: 'air_blade_cu',     display: 'Honda Air Blade (cũ)' },
    { brand: 1, model: 9,   name: 'click',            display: 'Honda Click' },
    { brand: 1, model: 12,  name: 'dylan',            display: 'Honda Dylan' },
    { brand: 1, model: 14,  name: 'lead',             display: 'Honda Lead' },
    { brand: 1, model: 20,  name: 'lead_cu',          display: 'Honda Lead (cũ)' },
    { brand: 1, model: 19,  name: 'sh',               display: 'Honda SH' },
    { brand: 1, model: 279, name: 'sh_mode',          display: 'Honda SH Mode' },
    { brand: 1, model: 21,  name: 'vision',           display: 'Honda Vision' },
    { brand: 1, model: 24,  name: 'vario',            display: 'Honda Vario / CT125 / Square' },
    { brand: 1, model: 362, name: 'vario_150',        display: 'Honda Vario 150' },

    // --- Yamaha ---
    { brand: 2, model: 26,  name: 'nouvo',            display: 'Yamaha Nouvo' },
    { brand: 2, model: 31,  name: 'luvias',           display: 'Yamaha Luvias' },
    { brand: 2, model: 33,  name: 'nozza',            display: 'Yamaha Nozza' },
    { brand: 2, model: 280, name: 'grande',           display: 'Yamaha Grande' },
    { brand: 2, model: 294, name: 'janus',            display: 'Yamaha Janus' },
    { brand: 2, model: 351, name: 'acruzo',           display: 'Yamaha Acruzo' },
    { brand: 2, model: 370, name: 'nvx',              display: 'Yamaha NVX' },
    { brand: 2, model: 394, name: 'freego',           display: 'Yamaha Freego' },
    { brand: 2, model: 610, name: 'fino',             display: 'Yamaha Fino' },
    { brand: 2, model: 38,  name: 'classico',         display: 'Yamaha Classico / Tricity' },

    // --- Piaggio / Vespa ---
    { brand: 3, model: 78,  name: 'liberty',          display: 'Piaggio Liberty' },
    { brand: 3, model: 79,  name: 'vespa_lx',         display: 'Vespa LX' },
    { brand: 3, model: 80,  name: 'vespa',            display: 'Vespa' },
    { brand: 3, model: 81,  name: 'zip',              display: 'Piaggio Zip' },
    { brand: 3, model: 83,  name: 'vespa_sprint',     display: 'Vespa Sprint' },
    { brand: 3, model: 84,  name: 'vespa_primavera',  display: 'Vespa Primavera' },
    { brand: 3, model: 85,  name: 'vespa_gts',        display: 'Vespa GTS' },
    { brand: 3, model: 86,  name: 'vespa_s125',       display: 'Vespa S125' },
    { brand: 3, model: 91,  name: 'vespa_sporty',     display: 'Vespa Sporty' },
    { brand: 3, model: 446, name: 'vespa_gtv',        display: 'Vespa GTV Seigiorni' },
    { brand: 3, model: 448, name: 'vespa_sprint_150', display: 'Vespa Sprint 150' },
    { brand: 3, model: 449, name: 'vespa_946',        display: 'Vespa 946' },

    // --- Suzuki ---
    { brand: 4, model: 57,  name: 'suzuki_ga',        display: 'Suzuki Tay Ga' },

    // --- SYM ---
    { brand: 5, model: 39,  name: 'attila',           display: 'SYM Attila' },
    { brand: 5, model: 347, name: 'attilla_elizabeth', display: 'SYM Attila Elizabeth' },

    // --- Others ---
    { brand: 21, model: 139, name: 'kymco_like',      display: 'Kymco Like' },
    { brand: 22, model: 155, name: 'lambretta_125',   display: 'Lambretta 125' },
    { brand: 32, model: 0,   name: 'victoria_50',     display: 'Victoria 50cc' },
    { brand: 44, model: 707, name: 'feliz',           display: 'Feliz (Điện)' },
    { brand: 63, model: 653, name: 'velia_50',        display: 'VELIA 50cc' },
  ],

  // ============================================================
  // TYPE 2 — XE SỐ (Manual transmission)
  // ============================================================
  so: [
    // --- Honda ---
    { brand: 1, model: 6,   name: 'cd',               display: 'Honda CD' },
    { brand: 1, model: 7,   name: 'chaly',            display: 'Honda Chaly' },
    { brand: 1, model: 8,   name: 'citi',             display: 'Honda Citi' },
    { brand: 1, model: 10,  name: 'super_cub',        display: 'Honda Super Cub' },
    { brand: 1, model: 11,  name: 'dream',            display: 'Honda Dream' },
    { brand: 1, model: 13,  name: 'future',           display: 'Honda Future' },
    { brand: 1, model: 22,  name: 'wave_rsx',         display: 'Honda Wave RSX' },
    { brand: 1, model: 334, name: 'wave_alpha',       display: 'Honda Wave Alpha' },

    // --- Yamaha ---
    { brand: 2, model: 25,  name: 'exciter',          display: 'Yamaha Exciter' },
    { brand: 2, model: 27,  name: 'sirius',           display: 'Yamaha Sirius' },
    { brand: 2, model: 28,  name: 'jupiter_lexam',    display: 'Yamaha Jupiter / Lexam' },
    { brand: 2, model: 436, name: 'pg1',              display: 'Yamaha PG-1' },

    // --- Suzuki ---
    { brand: 4, model: 59,  name: 'viva',             display: 'Suzuki Viva' },
    { brand: 4, model: 60,  name: 'satria',           display: 'Suzuki Satria' },
    { brand: 4, model: 70,  name: 'raider',           display: 'Suzuki Raider' },

    // --- SYM ---
    { brand: 5, model: 40,  name: 'angela',           display: 'SYM Angela' },
    { brand: 5, model: 47,  name: 'galaxy',           display: 'SYM Galaxy' },
    { brand: 5, model: 52,  name: 'star',             display: 'SYM Star' },

    // --- Others ---
    { brand: 34, model: 275, name: 'creax_50',        display: 'CREAX / Wave 50cc' },
    { brand: 41, model: 381, name: 'detech',          display: 'Detech / Cub 50cc' },
  ],

  // ============================================================
  // TYPE 3 — XE CÔN TAY / MOTO (Manual clutch / Sport)
  // ============================================================
  contay: [
    // --- Honda ---
    { brand: 1, model: 1,   name: 'winner',           display: 'Honda Winner' },
    { brand: 1, model: 4,   name: 'cb_custom',        display: 'Honda CB / Custom' },
    { brand: 1, model: 5,   name: 'cbr',              display: 'Honda CBR' },
    { brand: 1, model: 17,  name: 'rebel',            display: 'Honda Rebel' },
    { brand: 1, model: 292, name: 'msx',              display: 'Honda MSX' },
    { brand: 1, model: 293, name: 'winner_v1',        display: 'Honda Winner V1' },
    { brand: 1, model: 379, name: 'sonic',            display: 'Honda Sonic' },
    { brand: 1, model: 396, name: 'winner_x',         display: 'Honda Winner X' },
    { brand: 1, model: 606, name: 'winner_r',         display: 'Honda Winner R' },
    { brand: 1, model: 617, name: 'cgx150',           display: 'Honda CGX150' },

    // --- Yamaha ---
    { brand: 2, model: 30,  name: 'fz',               display: 'Yamaha FZ' },
    { brand: 2, model: 34,  name: 'r15',              display: 'Yamaha R15' },
    { brand: 2, model: 355, name: 'mt15',             display: 'Yamaha MT-15' },
    { brand: 2, model: 391, name: 'gladiator',        display: 'Yamaha Gladiator / YB125' },
    { brand: 2, model: 437, name: 'xsr155',           display: 'Yamaha XSR155' },

    // --- Suzuki ---
    { brand: 4, model: 56,  name: 'sport_hqcn',       display: 'Suzuki Sport HQCN' },
    { brand: 4, model: 61,  name: 'axelo',            display: 'Suzuki Axelo' },
    { brand: 4, model: 65,  name: 'thunder',          display: 'Suzuki Thunder' },
    { brand: 4, model: 67,  name: 'st_gn',            display: 'Suzuki ST / GN' },
    { brand: 4, model: 68,  name: 'gz150',            display: 'Suzuki GZ150' },
    { brand: 4, model: 295, name: 'gsx_s150',         display: 'Suzuki GSX S150' },
    { brand: 4, model: 296, name: 'gd110',            display: 'Suzuki GD110' },

    // --- Kawasaki ---
    { brand: 17, model: 92,  name: 'boss',            display: 'Kawasaki Boss' },
    { brand: 17, model: 111, name: 'fulsar',          display: 'Kawasaki Fulsar' },
    { brand: 17, model: 338, name: 'z125',            display: 'Kawasaki Z125' },
    { brand: 17, model: 392, name: 'w175',            display: 'Kawasaki W175' },

    // --- KTM ---
    { brand: 20, model: 174, name: 'ktm_rc',          display: 'KTM Duke / RC' },

    // --- GPX ---
    { brand: 38, model: 363, name: 'demon_150gr',     display: 'GPX Demon 150GR' },
    { brand: 38, model: 364, name: 'demon_gn150',     display: 'GPX Demon GN150' },
    { brand: 38, model: 367, name: 'legend_200',      display: 'GPX Legend 200' },

    // --- Benelli ---
    { brand: 8, model: 179,  name: 'benelli_302',     display: 'Benelli 302' },

    // --- Kymco ---
    { brand: 21, model: 130, name: 'kpipe',           display: 'Kymco K-Pipe' },

    // --- Others ---
    { brand: 26, model: 206, name: 'win_110',         display: 'Win 110' },
    { brand: 31, model: 251, name: 'vento_150',       display: 'Vento 150' },
    { brand: 15, model: 417, name: 'harley_48',       display: 'Harley-Davidson 48' },
  ],
};

module.exports = { BRANDS, MODELS };