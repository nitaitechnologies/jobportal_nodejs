import fs from 'fs';
import path from 'path';

export const AISHE_CACHE_DIR = path.join(__dirname, 'cache');
export const AISHE_INSTITUTIONS_CSV = path.join(AISHE_CACHE_DIR, 'all_institutions.csv');
export const AISHE_DOWNLOAD_URL =
  'https://raw.githubusercontent.com/arpitagarwala/indian-institutions-data/main/data/csv/all_institutions.csv';

export type AisheInstitutionRow = {
  aisheCode: string;
  name: string;
  stateName: string;
  districtName: string;
  institutionType: string;
  institutionCategory: string;
  universityName: string;
};

/** Minimal RFC4180 CSV parser for quoted AISHE dumps. */
export function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const ch = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === ',') {
      row.push(field);
      field = '';
      continue;
    }
    if (ch === '\n') {
      row.push(field);
      field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
      continue;
    }
    if (ch === '\r') continue;
    field += ch;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

export async function ensureAisheInstitutionsCsv(): Promise<string> {
  if (fs.existsSync(AISHE_INSTITUTIONS_CSV)) {
    const stat = fs.statSync(AISHE_INSTITUTIONS_CSV);
    if (stat.size > 1_000_000) return AISHE_INSTITUTIONS_CSV;
  }

  fs.mkdirSync(AISHE_CACHE_DIR, { recursive: true });
  console.log('[seed:masters] Downloading AISHE all_institutions.csv (~20MB)...');
  const res = await fetch(AISHE_DOWNLOAD_URL);
  if (!res.ok) {
    throw new Error(`Failed to download AISHE CSV: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(AISHE_INSTITUTIONS_CSV, buf);
  console.log(`[seed:masters] Cached AISHE CSV (${buf.length} bytes)`);
  return AISHE_INSTITUTIONS_CSV;
}

export function loadAisheInstitutions(csvPath: string): AisheInstitutionRow[] {
  const content = fs.readFileSync(csvPath, 'utf8');
  const rows = parseCsv(content);
  if (rows.length < 2) return [];

  const header = rows[0].map((h) => h.trim());
  const idx = (key: string): number => header.indexOf(key);

  const aisheCodeIdx = idx('aisheCode');
  const nameIdx = idx('name');
  const stateIdx = idx('stateName');
  const districtIdx = idx('districtName');
  const typeIdx = idx('institutionType');
  const categoryIdx = idx('institutionCategory');
  const universityIdx = idx('universityName');

  if (aisheCodeIdx < 0 || nameIdx < 0) {
    throw new Error('AISHE CSV missing required aisheCode/name columns');
  }

  const out: AisheInstitutionRow[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const cols = rows[i];
    const aisheCode = (cols[aisheCodeIdx] ?? '').trim();
    const name = (cols[nameIdx] ?? '').trim().replace(/\s+/g, ' ');
    if (!aisheCode || !name) continue;

    out.push({
      aisheCode,
      name,
      stateName: (cols[stateIdx] ?? '').trim(),
      districtName: (cols[districtIdx] ?? '').trim(),
      institutionType: (cols[typeIdx] ?? '').trim(),
      institutionCategory: (cols[categoryIdx] ?? '').trim(),
      universityName: (cols[universityIdx] ?? '').trim(),
    });
  }

  return out;
}
