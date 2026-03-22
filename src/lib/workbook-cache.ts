import type ExcelJS from "exceljs";

interface CacheEntry {
  workbook: ExcelJS.Workbook;
  createdAt: number;
}

const CACHE_TTL_MS = 30 * 60 * 1000;

const globalCache = globalThis as unknown as {
  _workbookCache?: Map<string, CacheEntry>;
  _resultCache?: Map<string, Buffer>;
};

if (!globalCache._workbookCache) {
  globalCache._workbookCache = new Map();
}
if (!globalCache._resultCache) {
  globalCache._resultCache = new Map();
}

export const workbookCache = globalCache._workbookCache;
export const resultCache = globalCache._resultCache;

export function purgeStaleEntries() {
  const now = Date.now();
  for (const [key, entry] of workbookCache) {
    if (now - entry.createdAt > CACHE_TTL_MS) {
      workbookCache.delete(key);
      resultCache.delete(key);
    }
  }
}
