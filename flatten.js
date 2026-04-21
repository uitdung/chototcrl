const fs = require('fs');
const path = require('path');

// ============ CONFIG ============
const TYPE_MAP = {
  '1': { name: 'Xe tay ga', srcFolder: 'images_tayga', destFolder: 'flat_tayga' },
  '2': { name: 'Xe số',     srcFolder: 'images_so',    destFolder: 'flat_so' },
  '3': { name: 'Xe côn tay', srcFolder: 'images_contay', destFolder: 'flat_contay' },
};

// Brand IDs từ ChoTot
const BRAND_MAP = {
  '1': 'honda',
  '2': 'yamaha',
  '3': 'suzuki',
  '4': 'piaggio',
  '5': 'sym',
  '6': 'ktm',
  '7': 'kawasaki',
  '8': 'triumph',
  '9': 'ducati',
  '10': 'bmw',
  '11': 'benelli',
  '12': 'keeway',
  '13': 'pgo',
  '14': 'vinfast',
  '15': 'vespa',
  '16': 'royal_enfield',
  '17': 'haojue',
  '18': 'imx',
  '19': 'jawa',
  '20': 'beta',
  '21': 'brixton',
  '22': 'cfmoto',
  '23': 'gpx',
  '24': 'husqvarna',
  '25': 'montesa',
  '26': 'motoguzzi',
  '27': 'sherco',
  '28': 'triumph',
  '29': 'zero',
  '30': 'others',
};

function slugify(str) {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .toLowerCase();
}

function flattenType(typeKey) {
  const info = TYPE_MAP[typeKey];
  if (!info) {
    console.error(`❌ Unknown type: ${typeKey}`);
    return;
  }

  const srcDir = path.join(__dirname, info.srcFolder);
  const destDir = path.join(__dirname, info.destFolder);

  if (!fs.existsSync(srcDir)) {
    console.log(`⚠️  Source folder not found: ${srcDir} — skipping.`);
    return;
  }

  fs.mkdirSync(destDir, { recursive: true });

  const adDirs = fs.readdirSync(srcDir).filter(f => {
    const p = path.join(srcDir, f);
    return fs.statSync(p).isDirectory();
  });

  if (!adDirs.length) {
    console.log(`⚠️  No ad subfolders in ${srcDir} — skipping.`);
    return;
  }

  console.log(`\n📁 Processing: ${info.name} (${info.srcFolder})`);
  console.log(`   Found ${adDirs.length} ad folders`);

  let totalCopied = 0;
  let totalSkipped = 0;
  const manifest = [];

  for (const adDir of adDirs) {
    const adPath = path.join(srcDir, adDir);
    const metaPath = path.join(adPath, '_meta.json');

    let meta = {};
    if (fs.existsSync(metaPath)) {
      try {
        meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
      } catch (e) {
        meta = {};
      }
    }

    const brand = BRAND_MAP[String(meta.motorbikebrand)] || 'unknown';
    const year = meta.regdate || 'n/a';
    const area = slugify(meta.area_name || 'unknown');
    const region = slugify(meta.region_name || 'unknown');
    const adId = meta.ad_id || adDir;

    const files = fs.readdirSync(adPath).filter(f =>
      /\.(jpg|jpeg|png|webp)$/i.test(f)
    );

    for (const file of files) {
      const ext = path.extname(file);
      const match = file.match(/img_(\d+)/i);
      const imgNum = match ? match[1] : '01';

      // Naming: {brand}_{year}_{area}_{adId}_{imgNum}{ext}
      // Example: honda_2010_quan_phu_nhuan_173954146_01.jpg
      const newName = `${brand}_${year}_${area}_${adId}_${imgNum}${ext}`;
      const srcFile = path.join(adPath, file);
      const destFile = path.join(destDir, newName);

      if (fs.existsSync(destFile)) {
        totalSkipped++;
      } else {
        fs.copyFileSync(srcFile, destFile);
        totalCopied++;
      }

      manifest.push({
        filename: newName,
        ad_id: adId,
        subject: meta.subject || '',
        price: meta.price_string || '',
        brand_name: brand,
        year: meta.regdate || '',
        area: meta.area_name || '',
        region: meta.region_name || '',
        condition: meta.condition_ad_name || '',
        original_path: path.join(adDir, file),
      });
    }
  }

  // Write JSON manifest
  const manifestJsonPath = path.join(destDir, '_manifest.json');
  fs.writeFileSync(manifestJsonPath, JSON.stringify(manifest, null, 2));

  // Write CSV manifest
  if (manifest.length > 0) {
    const headers = Object.keys(manifest[0]);
    const csvRows = [
      headers.join(','),
      ...manifest.map(row =>
        headers.map(h => `"${String(row[h] || '').replace(/"/g, '""')}"`).join(',')
      ),
    ];
    const manifestCsvPath = path.join(destDir, '_manifest.csv');
    fs.writeFileSync(manifestCsvPath, csvRows.join('\n'), 'utf-8');
  }

  console.log(`   ✅ Copied: ${totalCopied} | Skipped (exist): ${totalSkipped}`);
  console.log(`   📋 Manifest: ${manifestJsonPath}`);
  console.log(`   📄 CSV:      ${path.join(destDir, '_manifest.csv')}`);
  console.log(`   📂 Output:   ${destDir}`);
}

// ============ MAIN ============
function main() {
  const typeArg = process.argv.find(a => a.startsWith('--type='));
  const type = typeArg ? typeArg.split('=')[1] : 'all';

  console.log('📦 Flatten Images — ChoTot Motorcycle Scraper');
  console.log('==============================================');

  const types = type === 'all' ? ['1', '2', '3'] : [type];

  for (const t of types) {
    flattenType(t);
  }

  console.log('\n==============================================');
  console.log('🏁 Done!\n');
}

main();