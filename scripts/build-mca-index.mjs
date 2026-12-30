import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const ROOT = process.cwd();
const COMPANY_CSV = path.join(ROOT, 'company_master_data_2026-12-30.csv');
const LLP_CSV = path.join(ROOT, 'llp_master_data_2026-12-30.csv');
const OUT_DIR = path.join(ROOT, 'public', 'data');
const CIN_DIR = path.join(OUT_DIR, 'cin');
const LLP_DIR = path.join(OUT_DIR, 'llp');

/** Minimal RFC-4180 CSV line parser supporting quoted fields & escaped quotes. */
function parseCsvLine(line) {
  const fields = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur);
  return fields;
}

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function ensureCleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function shardKey(id) {
  return id.slice(-2);
}

async function processCompanies() {
  const buckets = new Map();
  let count = 0;
  let skipped = 0;

  const rl = readline.createInterface({
    input: fs.createReadStream(COMPANY_CSV, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });

  let isHeader = true;
  for await (const line of rl) {
    if (isHeader) {
      isHeader = false;
      continue;
    }
    if (!line.trim()) continue;

    const cols = parseCsvLine(line);
    const cin = cleanText(cols[0]).toUpperCase();
    if (cin.length !== 21 || !/^\d{2}$/.test(shardKey(cin))) {
      skipped += 1;
      continue;
    }

    const name = cleanText(cols[1]);
    const regDate = cleanText(cols[2]);
    const category = cleanText(cols[3]);
    const companyClass = cleanText(cols[4]);
    const listing = cleanText(cols[5]);
    const roc = cleanText(cols[8]);
    const status = cleanText(cols[12]);

    const shard = shardKey(cin);
    let bucket = buckets.get(shard);
    if (!bucket) {
      bucket = Object.create(null);
      buckets.set(shard, bucket);
    }

    // Compact tuple: [name, status, regDate, roc, category, class, listing]
    bucket[cin] = [name, status, regDate, roc, category, companyClass, listing];
    count += 1;
  }

  ensureCleanDir(CIN_DIR);
  let totalBytes = 0;
  for (const [shard, bucket] of buckets.entries()) {
    const outPath = path.join(CIN_DIR, `${shard}.json`);
    const json = JSON.stringify(bucket);
    fs.writeFileSync(outPath, json, 'utf8');
    totalBytes += Buffer.byteLength(json, 'utf8');
  }

  return { count, skipped, shards: buckets.size, totalBytes };
}

async function processLlps() {
  const buckets = new Map();
  let count = 0;
  let skipped = 0;

  const rl = readline.createInterface({
    input: fs.createReadStream(LLP_CSV, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });

  let isHeader = true;
  for await (const line of rl) {
    if (isHeader) {
      isHeader = false;
      continue;
    }
    if (!line.trim()) continue;

    const cols = parseCsvLine(line);
    const llpin = cleanText(cols[0]).toUpperCase();
    if (!/^[A-Z]{3}-\d{4}$/.test(llpin)) {
      skipped += 1;
      continue;
    }

    const name = cleanText(cols[1]);
    const regDate = cleanText(cols[2]);
    const roc = cleanText(cols[3]);
    const district = cleanText(cols[5]);
    const status = cleanText(cols[6]);

    const shard = shardKey(llpin);
    let bucket = buckets.get(shard);
    if (!bucket) {
      bucket = Object.create(null);
      buckets.set(shard, bucket);
    }

    // Compact tuple: [name, status, regDate, roc, district]
    bucket[llpin] = [name, status, regDate, roc, district];
    count += 1;
  }

  ensureCleanDir(LLP_DIR);
  let totalBytes = 0;
  for (const [shard, bucket] of buckets.entries()) {
    const outPath = path.join(LLP_DIR, `${shard}.json`);
    const json = JSON.stringify(bucket);
    fs.writeFileSync(outPath, json, 'utf8');
    totalBytes += Buffer.byteLength(json, 'utf8');
  }

  return { count, skipped, shards: buckets.size, totalBytes };
}

async function main() {
  console.log('Building sharded Maharashtra MCA snapshot index...');
  const cinStats = await processCompanies();
  const llpStats = await processLlps();

  const meta = {
    snapshotDate: '2026-12-30',
    scope: 'Maharashtra',
    companyCount: cinStats.count,
    llpCount: llpStats.count,
    cinShards: cinStats.shards,
    llpShards: llpStats.shards,
    cinFormat: ['name', 'status', 'regDate', 'roc', 'category', 'class', 'listing'],
    llpFormat: ['name', 'status', 'regDate', 'roc', 'district'],
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');

  const mb = (bytes) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  console.log(`CIN: ${cinStats.count.toLocaleString()} rows, ${cinStats.shards} shards, ${mb(cinStats.totalBytes)} (skipped: ${cinStats.skipped})`);
  console.log(`LLP: ${llpStats.count.toLocaleString()} rows, ${llpStats.shards} shards, ${mb(llpStats.totalBytes)} (skipped: ${llpStats.skipped})`);
  console.log(`Total JSON: ${mb(cinStats.totalBytes + llpStats.totalBytes)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
