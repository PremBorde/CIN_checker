import type { IdentifierResult } from '../types/validation';

export interface McaCompanyRecord {
  kind: 'CIN';
  name: string;
  status: string;
  regDate: string;
  roc: string;
  category: string;
  companyClass: string;
  listing: string;
}

export interface McaLlpinRecord {
  kind: 'LLPIN';
  name: string;
  status: string;
  regDate: string;
  roc: string;
  district: string;
}

export type McaSnapshotRecord = McaCompanyRecord | McaLlpinRecord;

export type McaLookupResult =
  | { state: 'matched'; snapshotDate: string; record: McaSnapshotRecord }
  | { state: 'not-found-mh'; snapshotDate: string }
  | { state: 'outside-scope'; snapshotDate: string; stateCode: string }
  | { state: 'unavailable' };

type CinTuple = [string, string, string, string, string, string, string];
type LlpinTuple = [string, string, string, string, string];

const SNAPSHOT_DATE = '2026-12-30';
const MH_STATE_CODES = new Set(['MH', 'PN']);

const shardCache = new Map<string, Promise<Record<string, unknown> | null>>();

function loadShard(type: 'cin' | 'llp', shard: string): Promise<Record<string, unknown> | null> {
  const cacheKey = `${type}:${shard}`;
  const existing = shardCache.get(cacheKey);
  if (existing) return existing;

  const promise = fetch(`/data/${type}/${shard}.json`)
    .then((res) => {
      if (!res.ok) return null;
      return res.json() as Promise<Record<string, unknown>>;
    })
    .catch(() => null);

  shardCache.set(cacheKey, promise);
  return promise;
}

export async function lookupMcaSnapshot(
  item: IdentifierResult,
): Promise<McaLookupResult | null> {
  const id = item.normalizedInput;

  if (item.kind === 'CIN' && id.length === 21) {
    const stateCode = id.slice(6, 8);
    if (!MH_STATE_CODES.has(stateCode)) {
      return {
        state: 'outside-scope',
        snapshotDate: SNAPSHOT_DATE,
        stateCode,
      };
    }

    const shard = id.slice(-2);
    if (!/^\d{2}$/.test(shard)) return null;

    const data = await loadShard('cin', shard);
    if (!data) return { state: 'unavailable' };

    const raw = data[id] as CinTuple | undefined;
    if (!raw) {
      return { state: 'not-found-mh', snapshotDate: SNAPSHOT_DATE };
    }

    return {
      state: 'matched',
      snapshotDate: SNAPSHOT_DATE,
      record: {
        kind: 'CIN',
        name: raw[0] || '',
        status: raw[1] || '',
        regDate: raw[2] || '',
        roc: raw[3] || '',
        category: raw[4] || '',
        companyClass: raw[5] || '',
        listing: raw[6] || '',
      },
    };
  }

  if (item.kind === 'LLPIN' && /^[A-Z]{3}-\d{4}$/.test(id)) {
    const shard = id.slice(-2);
    const data = await loadShard('llp', shard);
    if (!data) return { state: 'unavailable' };

    const raw = data[id] as LlpinTuple | undefined;
    if (!raw) {
      return { state: 'not-found-mh', snapshotDate: SNAPSHOT_DATE };
    }

    return {
      state: 'matched',
      snapshotDate: SNAPSHOT_DATE,
      record: {
        kind: 'LLPIN',
        name: raw[0] || '',
        status: raw[1] || '',
        regDate: raw[2] || '',
        roc: raw[3] || '',
        district: raw[4] || '',
      },
    };
  }

  return null;
}
