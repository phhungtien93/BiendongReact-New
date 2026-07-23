// Helper tinh thong ke thoi gian cap nhat cho 1 tap bien dong
// Dinh nghia:
//   - Da tick: so ngay = chk_*_time - thoi_gian_nhap
//   - Chua tick: so ngay = now - thoi_gian_nhap
//   - Don vi: ngay (Math.floor)
//   - Cac moc: <=1 / 2-3 / 4-5 / 6-7 / >7

export const COLS_CHK = [
  { key: 'PMIS',    chk: 'chk_pmis',    time: 'chk_pmis_time' },
  { key: 'OMS',     chk: 'chk_oms',     time: 'chk_oms_time' },
  { key: 'CMIS',    chk: 'chk_cmis',    time: 'chk_cmis_time' },
  { key: 'Autocad', chk: 'chk_autocad', time: 'chk_autocad_time' },
];

export function bucketOf(days) {
  if (days <= 1) return 'b1';
  if (days <= 3) return 'b23';
  if (days <= 5) return 'b45';
  if (days <= 7) return 'b67';
  return 'b7plus';
}

// Chuan hoa ve dau ngay theo gio Viet Nam (UTC+7)
// Tra ve so ngay ke tu Unix epoch, quy sang mui gio +7
function dayIndexVN(ms) {
  return Math.floor((ms + 7 * 3600 * 1000) / 86400000);
}

// Tinh so ngay lich chenh lech giua 2 moc (tinh theo mui gio VN)
// Vi du: nhap 21/7 08:12, hom nay 23/7 08:05 -> 2 ngay (khong phai 1)
function daysDiffVN(startMs, endMs) {
  return Math.max(0, dayIndexVN(endMs) - dayIndexVN(startMs));
}

// Tinh so ngay cua 1 luot (1 record x 1 tổ)
// Return null neu khong tinh duoc (thieu thoi_gian_nhap hoac thieu chk_time neu da tick)
export function daysForLuot(record, chkKey, timeKey, nowMs) {
  if (!record.thoi_gian_nhap) return null;
  const startMs = new Date(record.thoi_gian_nhap).getTime();
  if (record[chkKey]) {
    if (!record[timeKey]) return null;
    return daysDiffVN(startMs, new Date(record[timeKey]).getTime());
  }
  return daysDiffVN(startMs, nowMs);
}

// Tinh thong ke cho 1 to (VD 'PMIS') tren 1 tap bien dong
// Return: { buckets, byBucket, sumDays, count, avgDays }
export function computeToStats(records, col, nowMs = Date.now()) {
  const buckets = { b1: 0, b23: 0, b45: 0, b67: 0, b7plus: 0 };
  const byBucket = { b1: [], b23: [], b45: [], b67: [], b7plus: [] };
  let sumDays = 0;
  let count = 0;
  records.forEach(r => {
    const days = daysForLuot(r, col.chk, col.time, nowMs);
    if (days === null) return;
    const b = bucketOf(days);
    buckets[b]++;
    byBucket[b].push(r);
    sumDays += days;
    count++;
  });
  const avgDays = count > 0 ? sumDays / count : null;
  return { buckets, byBucket, sumDays, count, avgDays };
}

// Tinh thong ke cho tat ca 4 to
// Return: { PMIS: {...}, OMS: {...}, CMIS: {...}, Autocad: {...} }
export function computeAllToStats(records, nowMs = Date.now()) {
  const res = {};
  COLS_CHK.forEach(col => {
    res[col.key] = computeToStats(records, col, nowMs);
  });
  return res;
}
