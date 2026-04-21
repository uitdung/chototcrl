const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

// ============ TYPE SELECTION ============
const TYPE_MAP = {
  '1': { name: 'Xe tay ga', folder: 'images_tayga' },
  '2': { name: 'Xe số', folder: 'images_so' },
  '3': { name: 'Xe côn tay', folder: 'images_contay' },
};

const typeArg = process.argv.find(a => a.startsWith('--type='));
const motorbikeType = typeArg ? typeArg.split('=')[1] : '1';
const typeInfo = TYPE_MAP[motorbikeType] || TYPE_MAP['1'];

// ============ CONFIG ============
const CONFIG = {
  baseUrl: 'https://gateway.chotot.com/v1/public/ad-listing',
  params: {
    region_v2: '13000',
    cg: '2020',
    motorbiketype: motorbikeType,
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
  outputDir: path.join(__dirname, typeInfo.folder),
  pageDelayMs: 1500,       // delay between API page fetches
  imageDelayMs: 200,       // delay between image downloads
  maxImageRetries: 3,
  maxPageRetries: 3,
  maxConcurrentImages: 5,  // max parallel image downloads
  maxPages: 100,      // set to a number to limit pages
};

// ============ UTILITIES ============
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function buildUrl(page) {
  const offset = (page - 1) * 20;
  const params = new URLSearchParams({ ...CONFIG.params, o: String(offset), page: String(page) });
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
      console.error(`  [Retry ${attempt}/${retries}] Failed: ${err.message} - ${url}`);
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
  if (fs.existsSync(savePath)) {
    return 'skipped';
  }

  const resp = await fetchWithRetry(imageUrl, { headers: CONFIG.headers }, CONFIG.maxImageRetries);
  const buffer = await resp.buffer();
  fs.writeFileSync(savePath, buffer);
  return 'downloaded';
}

// ============ DOWNLOAD IMAGES FOR ONE AD (with concurrency) ============
async function downloadAdImages(ad) {
  const adId = ad.ad_id;
  const images = ad.images || [];

  if (!images.length) {
    console.log(`  [Ad ${adId}] No images, skipping.`);
    return { adId, downloaded: 0, skipped: 0, failed: 0 };
  }

  const adDir = path.join(CONFIG.outputDir, sanitizeFilename(String(adId)));
  fs.mkdirSync(adDir, { recursive: true });

  // Also save metadata
  const metaPath = path.join(adDir, '_meta.json');
  if (!fs.existsSync(metaPath)) {
    fs.writeFileSync(metaPath, JSON.stringify({
      ad_id: ad.ad_id,
      subject: ad.subject || '',
      price_string: ad.price_string || '',
      area_name: ad.area_name || '',
      region_name: ad.region_name || '',
      motorbikebrand: ad.motorbikebrand || '',
      motorbikemodel: ad.motorbikemodel || '',
      motorbikecapacity: ad.motorbikecapacity || '',
      motorbikeorigin: ad.motorbikeorigin || '',
      regdate: ad.regdate || '',
      condition_ad_name: ad.condition_ad_name || '',
      images: ad.images,
    }, null, 2));
  }

  let downloaded = 0;
  let skipped = 0;
  let failed = 0;

  // Process images in batches for concurrency control
  for (let i = 0; i < images.length; i += CONFIG.maxConcurrentImages) {
    const batch = images.slice(i, i + CONFIG.maxConcurrentImages);
    const promises = batch.map(async (imageUrl, batchIdx) => {
      const imgIdx = i + batchIdx;
      const ext = path.extname(new URL(imageUrl).pathname).split('?')[0] || '.jpg';
      const filename = `img_${String(imgIdx + 1).padStart(2, '0')}${ext}`;
      const savePath = path.join(adDir, filename);

      try {
        const result = await downloadImage(imageUrl, savePath);
        if (result === 'skipped') {
          skipped++;
        } else {
          downloaded++;
        }
      } catch (err) {
        console.error(`  [Ad ${adId}] Failed to download image ${imgIdx + 1}: ${err.message}`);
        failed++;
      }
    });

    await Promise.all(promises);
    await sleep(CONFIG.imageDelayMs);
  }

  return { adId, downloaded, skipped, failed };
}

// ============ FETCH ONE PAGE ============
async function fetchPage(page) {
  const url = buildUrl(page);
  console.log(`\n📄 Fetching page ${page} ...`);

  const resp = await fetchWithRetry(url, { headers: CONFIG.headers }, CONFIG.maxPageRetries);
  const data = await resp.json();

  if (!data.ads || !data.ads.length) {
    console.log('  No more ads found.');
    return null;
  }

  console.log(`  Found ${data.ads.length} ads (total: ${data.total || 'unknown'})`);
  return data;
}

// ============ PROGRESS TRACKING ============
const STATE_FILE = path.join(__dirname, `_scrape_state_${motorbikeType}.json`);

function loadState() {
  if (fs.existsSync(STATE_FILE)) {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
  }
  return { completedOffsets: [], totalAds: 0, totalImages: 0 };
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

// ============ MAIN ============
async function main() {
  console.log(`🚀 ChoTot Motorcycle Image Scraper — ${typeInfo.name} (motorbiketype=${motorbikeType})`);
  console.log('=====================================================\n');

  fs.mkdirSync(CONFIG.outputDir, { recursive: true });

  const state = loadState();
  let totalAds = 0;
  let totalDownloaded = 0;
  let totalSkipped = 0;
  let totalFailed = 0;
  let page = 1;
  let totalAvailable = 0;

  while (true) {
    const offset = (page - 1) * 20;
    if (totalAvailable > 0 && offset >= totalAvailable) {
      console.log('\n✅ Reached end of listings.');
      break;
    }

    if (page - 1 >= CONFIG.maxPages) {
      console.log(`\n⏹ Reached max pages limit (${CONFIG.maxPages}).`);
      break;
    }

    // Skip already completed pages
    if (state.completedOffsets.includes(offset)) {
      console.log(`  Skipping already completed page=${page} (offset=${offset})`);
      page++;
      continue;
    }

    let data;
    try {
      data = await fetchPage(page);
    } catch (err) {
      console.error(`❌ Failed to fetch page=${page} (offset=${offset}): ${err.message}`);
      console.log('  Stopping scraper. Re-run to resume.');
      break;
    }

    if (!data || !data.ads) {
      console.log('  No more data. Stopping.');
      break;
    }

    if (totalAvailable === 0 && data.total) {
      totalAvailable = data.total;
      console.log(`  📊 Total listings available: ${totalAvailable}`);
    }

    for (const ad of data.ads) {
      try {
        const result = await downloadAdImages(ad);
        totalAds++;
        totalDownloaded += result.downloaded;
        totalSkipped += result.skipped;
        totalFailed += result.failed;

        if (totalAds % 10 === 0) {
          console.log(`  📊 Progress: ${totalAds} ads processed, ${totalDownloaded} images downloaded, ${totalSkipped} skipped, ${totalFailed} failed`);
        }
      } catch (err) {
        console.error(`  ❌ Error processing ad ${ad.ad_id}: ${err.message}`);
        totalFailed++;
      }
    }

    // Mark page as completed
    state.completedOffsets.push((page - 1) * 20);
    state.totalAds = totalAds;
    state.totalImages = totalDownloaded;
    saveState(state);

    page++;
    await sleep(CONFIG.pageDelayMs);
  }

  console.log('\n====================================');
  console.log('🏁 Scraping Complete!');
  console.log(`  Total ads processed: ${totalAds}`);
  console.log(`  Images downloaded:   ${totalDownloaded}`);
  console.log(`  Images skipped:      ${totalSkipped}`);
  console.log(`  Images failed:       ${totalFailed}`);
  console.log(`  Images saved to:     ${CONFIG.outputDir}`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
