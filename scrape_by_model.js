const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

// ============ BRANDS DATA ============
const BRANDS = JSON.parse(fs.readFileSync(path.join(__dirname, 'brands.json'), 'utf-8'));

const TYPE_MAP = {
  '1': 'Tay ga',
  '2': 'Xe số',
  '3': 'Tay côn/Moto',
};

// ============ CONFIG ============
const CONFIG = {
  baseUrl: 'https://gateway.chotot.com/v1/public/ad-listing',
  params: {
    region_v2: '13000',
    cg: '2020',
    st: 's,k',
    limit: '20',
    w: '1',
    fingerprint: '209d5743-bca4-45bd-92c4-4399654b1fb7',
    include_expired_ads: 'true',
    key_param_included: 'true',
    video_count_included: 'true',
  },
  headers: {
    accept: 'application/json, text/plain, */*',
    'accept-language': 'en-GB,en-US;q=0.9,en;q=0.8,vi;q=0.7',
    'cache-control': 'no-cache',
    'ct-fingerprint': '209d5743-bca4-45bd-92c4-4399654b1fb7',
    'ct-platform': 'web',
    pragma: 'no-cache',
    'sec-ch-ua': '"Google Chrome";v="147", "Not.A/Brand";v="8", "Chromium";v="147"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'same-site',
    referer: 'https://xe.chotot.com/',
    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36',
  },
  outputDir: path.join(__dirname, 'dataset'),
  pageDelayMs: 1500,
  imageDelayMs: 100,
  modelDelayMs: 3000,
  maxImageRetries: 3,
  maxPageRetries: 3,
  maxConcurrentImages: 5,
  maxPagesPerModel: 30,  // max pages per model (30 pages = 600 listings max)
};

// ============ UTILITIES ============
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function buildUrl(type, brandId, modelId, page) {
  const offset = (page - 1) * 20;
  const params = new URLSearchParams({
    ...CONFIG.params,
    motorbiketype: String(type),
    motorbikebrand: String(brandId),
    motorbikemodel: String(modelId),
    o: String(offset),
    page: String(page),
  });
  return `${CONFIG.baseUrl}?${params.toString()}`;
}

function sanitizeFilename(str) {
  return String(str).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
}

// ============ FETCH WITH RETRY ============
async function fetchWithRetry(url, options = {}, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const resp = await fetch(url, options);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
      }
      return resp;
    } catch (err) {
      if (attempt < retries) {
        await sleep(2000 * attempt);
      } else {
        throw err;
      }
    }
  }
}

// ============ DOWNLOAD SINGLE IMAGE ============
async function downloadImage(imageUrl, savePath) {
  if (fs.existsSync(savePath)) return 'skipped';
  const resp = await fetchWithRetry(imageUrl, { headers: CONFIG.headers }, CONFIG.maxImageRetries);
  const buffer = await resp.buffer();
  fs.writeFileSync(savePath, buffer);
  return 'downloaded';
}

// ============ DOWNLOAD ALL IMAGES FOR ONE AD ============
async function downloadAdImages(ad, modelDir) {
  const images = ad.images || [];
  if (!images.length) return { downloaded: 0, skipped: 0, failed: 0 };

  let downloaded = 0, skipped = 0, failed = 0;

  for (let i = 0; i < images.length; i += CONFIG.maxConcurrentImages) {
    const batch = images.slice(i, i + CONFIG.maxConcurrentImages);
    const promises = batch.map(async (imageUrl, batchIdx) => {
      const imgIdx = i + batchIdx;
      const ext = path.extname(new URL(imageUrl).pathname).split('?')[0] || '.jpg';
      const filename = `${ad.ad_id}_img${String(imgIdx + 1).padStart(2, '0')}${ext}`;
      const savePath = path.join(modelDir, filename);
      try {
        const result = await downloadImage(imageUrl, savePath);
        result === 'skipped' ? skipped++ : downloaded++;
      } catch (err) {
        failed++;
      }
    });
    await Promise.all(promises);
    await sleep(CONFIG.imageDelayMs);
  }

  return { downloaded, skipped, failed };
}

// ============ FETCH ONE PAGE ============
async function fetchPage(type, brandId, modelId, page) {
  const url = buildUrl(type, brandId, modelId, page);
  const resp = await fetchWithRetry(url, { headers: CONFIG.headers }, CONFIG.maxPageRetries);
  const data = await resp.json();
  if (!data.ads || !data.ads.length) return null;
  return data;
}

// ============ SCRAPE ONE MODEL ============
async function scrapeModel(type, brandId, modelId, modelInfo) {
  const brandInfo = BRANDS[String(brandId)];
  const folderName = `${brandInfo.uri}_${modelInfo.uri}`;
  const modelDir = path.join(CONFIG.outputDir, folderName);

  fs.mkdirSync(modelDir, { recursive: true });

  // Save model info
  const infoPath = path.join(modelDir, '_info.json');
  if (!fs.existsSync(infoPath)) {
    fs.writeFileSync(infoPath, JSON.stringify({
      brand: { id: brandId, name: brandInfo.name, uri: brandInfo.uri },
      model: { id: modelId, name: modelInfo.name, uri: modelInfo.uri },
      type: String(type),
      type_name: TYPE_MAP[String(type)] || 'Unknown',
    }, null, 2));
  }

  let page = 1;
  let totalAvailable = 0;
  let totalAds = 0;
  let totalDownloaded = 0;
  let totalSkipped = 0;
  let totalFailed = 0;

  // Check resume state for this model
  const state = loadState(type);
  const stateKey = `${brandId}_${modelId}`;
  const lastCompletedPage = state.modelPages?.[stateKey] || 0;

  if (lastCompletedPage > 0) {
    console.log(`    ↻ Resuming from page ${lastCompletedPage + 1} (${lastCompletedPage * 20} ads already done)`);
    page = lastCompletedPage + 1;
  }

  while (true) {
    const offset = (page - 1) * 20;
    if (page > CONFIG.maxPagesPerModel) {
      console.log(`    ⏹ Reached max ${CONFIG.maxPagesPerModel} pages for this model.`);
      break;
    }
    if (totalAvailable > 0 && offset >= totalAvailable) break;

    let data;
    try {
      data = await fetchPage(type, brandId, modelId, page);
    } catch (err) {
      console.error(`    ❌ Page ${page} failed: ${err.message}`);
      break;
    }

    if (!data || !data.ads) break;

    if (totalAvailable === 0 && data.total) {
      totalAvailable = data.total;
      if (data.total === 0) {
        console.log(`    0 listings — skipping.`);
        return { ads: 0, downloaded: 0, skipped: 0, failed: 0 };
      }
    }

    for (const ad of data.ads) {
      try {
        const result = await downloadAdImages(ad, modelDir);
        totalAds++;
        totalDownloaded += result.downloaded;
        totalSkipped += result.skipped;
        totalFailed += result.failed;
      } catch (err) {
        totalFailed++;
      }
    }

    // Save progress
    if (!state.modelPages) state.modelPages = {};
    state.modelPages[stateKey] = page;
    saveState(type, state);

    if (page % 5 === 0 || data.ads.length < 20) {
      console.log(`    📄 Page ${page}/${Math.ceil(totalAvailable / 20)} | ${totalAds} ads, ${totalDownloaded} downloaded, ${totalSkipped} skipped`);
    }

    if (data.ads.length < 20) break;
    page++;
    await sleep(CONFIG.pageDelayMs);
  }

  return { ads: totalAds, downloaded: totalDownloaded, skipped: totalSkipped, failed: totalFailed };
}

// ============ STATE ============
function getStatePath(type) {
  return path.join(__dirname, `_scrape_state_model_${type}.json`);
}

function loadState(type) {
  const p = getStatePath(type);
  if (fs.existsSync(p)) {
    return JSON.parse(fs.readFileSync(p, 'utf-8'));
  }
  return { completedModels: [], modelPages: {} };
}

function saveState(type, state) {
  fs.writeFileSync(getStatePath(type), JSON.stringify(state, null, 2));
}

// ============ MAIN ============
async function main() {
  const typeArg = process.argv.find(a => a.startsWith('--type='));
  const type = typeArg ? typeArg.split('=')[1] : null;

  if (!type || (!TYPE_MAP[type] && type !== 'all')) {
    console.log('Usage: node scrape_by_model.js --type=<1|2|3|all>');
    console.log('  1 = Tay ga, 2 = Xe số, 3 = Tay côn/Moto, all = cả 3 loại');
    process.exit(1);
  }

  const types = type === 'all' ? ['1', '2', '3'] : [type];

  fs.mkdirSync(CONFIG.outputDir, { recursive: true });

  for (const t of types) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🏍️  TYPE ${t}: ${TYPE_MAP[t]}`);
    console.log('='.repeat(60));

    const state = loadState(t);
    let grandAds = 0, grandDownloaded = 0, grandSkipped = 0, grandFailed = 0;

    for (const [brandId, brandInfo] of Object.entries(BRANDS)) {
      const models = Object.entries(brandInfo.models);
      console.log(`\n🏭 ${brandInfo.name} (${models.length} models)`);

      for (const [modelId, modelInfo] of models) {
        const stateKey = `${brandId}_${modelId}`;

        // Skip fully completed models
        if (state.completedModels?.includes(stateKey)) {
          console.log(`  ✅ ${brandInfo.name} ${modelInfo.name} — already completed`);
          continue;
        }

        console.log(`\n  🔧 ${brandInfo.name} ${modelInfo.name} (brand=${brandId}, model=${modelId})`);

        try {
          const result = await scrapeModel(t, brandId, modelId, modelInfo);

          if (result.ads === 0) {
            // No listings — mark as completed so we don't re-check
          } else {
            grandAds += result.ads;
            grandDownloaded += result.downloaded;
            grandSkipped += result.skipped;
            grandFailed += result.failed;

            console.log(`    ✅ ${result.ads} ads | ${result.downloaded} downloaded | ${result.skipped} skipped | ${result.failed} failed`);
          }

          // Mark model as completed
          if (!state.completedModels) state.completedModels = [];
          state.completedModels.push(stateKey);
          saveState(t, state);

        } catch (err) {
          console.error(`    ❌ Error: ${err.message}`);
        }

        await sleep(CONFIG.modelDelayMs);
      }
    }

    console.log(`\n${'─'.repeat(60)}`);
    console.log(`📊 ${TYPE_MAP[t]} TOTAL: ${grandAds} ads, ${grandDownloaded} images downloaded, ${grandSkipped} skipped, ${grandFailed} failed`);
    console.log(`📂 Saved to: ${CONFIG.outputDir}`);
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log('🏁 All done!');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});