// data/*.csv を読み、合算スコアを計算して data/scores.csv と site/src/data/site-data.json を書き出す。
// GASがスプレッドシートからCSV/JSONを書き出した後に、GitHub Actionsでこれを走らせる想定。
import fs from 'node:fs';
import { readCsv, writeCsv } from './csv.mjs';
import { computeScores } from './scoring.mjs';

const surveys = readCsv('data/surveys.csv');
const results = readCsv('data/results.csv');
const places = readCsv('data/places.csv');
const stats = fs.existsSync('data/stats.csv') ? readCsv('data/stats.csv') : [];

const YEARS = [2026, 2025];
const composites = YEARS.map((y) => computeScores(surveys, results, y));

writeCsv(
  'data/scores.csv',
  composites.flatMap((c) => c.rows),
  ['year', 'rank', 'station_id', 'score', 'popular_index', 'demand_index', 'surveys_ranked'],
);

const surveyKey = (s) => `${s.survey_id}:${s.edition}`;
const surveyMeta = Object.fromEntries(surveys.map((s) => [surveyKey(s), s]));

const stations = places.map((p) => {
  const ranks = results
    .filter((r) => r.station_id === p.station_id)
    .map((r) => ({ ...r, rank: Number(r.rank), edition: Number(r.edition), derived: r.derived === '1' }))
    .sort((a, b) => a.survey_id.localeCompare(b.survey_id) || b.edition - a.edition);
  const scores = Object.fromEntries(
    composites.map((c) => [c.year, c.rows.find((r) => r.station_id === p.station_id) ?? null]),
  );
  return { ...p, shonan: p.shonan === '1', ranks, scores, stats: stats.filter((s) => s.station_id === p.station_id) };
});

const out = {
  generatedAt: new Date().toISOString(),
  surveys: surveys.map((s) => ({ ...s, edition: Number(s.edition), coverage: Number(s.coverage) })),
  composites: composites.map((c) => ({
    year: c.year,
    provisional: c.provisional || c.surveys.some((s) => s.method.includes('復元')),
    surveys: c.surveys.map(surveyKey),
    rows: c.rows,
  })),
  stations,
};
fs.mkdirSync('site/src/data', { recursive: true });
fs.writeFileSync('site/src/data/site-data.json', JSON.stringify(out, null, 1));
for (const c of composites) {
  console.log(`\n== ${c.year} (${c.surveys.length}調査${c.provisional ? '・参考値' : ''}) ==`);
  console.log(c.surveys.map((s) => `${s.survey_id}@${s.edition}`).join(', '));
  for (const r of c.rows.slice(0, 15)) {
    const n = places.find((p) => p.station_id === r.station_id).name;
    console.log(`${r.rank}\t${n}\t${r.score}\t人気${r.popular_index}\t実需${r.demand_index}\t(${r.surveys_ranked})`);
  }
}
