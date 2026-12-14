// 初回だけ使う: 調査メモ(raw_results.txt / places_seed.txt)から results.csv と places.csv を作る。
// 以後はCSV(またはスプレッドシート)を正とする。
import fs from 'node:fs';
import { writeCsv } from './csv.mjs';

const SHONAN = new Set(['fujisawa', 'tsujido', 'kugenuma', 'chigasaki', 'kamakura']);
const places = fs.readFileSync('scripts/places_seed.txt', 'utf8').trim().split('\n').map((l) => {
  const [name, pref, city, slug] = l.split('|');
  return { station_id: slug, name, pref, city, lines: '', lat: '', lng: '', slug, shonan: SHONAN.has(slug) ? 1 : 0 };
});
const byName = new Map(places.map((p) => [p.name, p.station_id]));
const RAW_ALIAS = { eheya_sumitai: { 東京: '東京A', 新宿: '新宿A', 立川: '立川A' } };

const results = [];
let cur = null;
for (const line of fs.readFileSync('scripts/raw_results.txt', 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  if (line.startsWith('@')) {
    const [id, ed, prev] = line.slice(1).trim().split(/\s+/);
    cur = { id, ed, prevEd: prev?.split('=')[1] };
    continue;
  }
  for (const item of line.trim().split(';')) {
    const [rank, name, prevRank] = item.split(',');
    const station_id = byName.get(name);
    if (!station_id) throw new Error(`places に無い駅: ${name}`);
    const name_raw = RAW_ALIAS[cur.id]?.[name] ?? name;
    results.push({ survey_id: cur.id, edition: cur.ed, rank, name_raw, station_id, derived: 0 });
    if (cur.prevEd && prevRank) {
      results.push({ survey_id: cur.id, edition: cur.prevEd, rank: prevRank, name_raw, station_id, derived: 1 });
    }
  }
}
results.sort((a, b) => a.survey_id.localeCompare(b.survey_id) || b.edition - a.edition || a.rank - b.rank);
writeCsv('data/places.csv', places);
writeCsv('data/results.csv', results);
console.log(`places=${places.length} results=${results.length}`);
