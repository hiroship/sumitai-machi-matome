/**
 * 住みたい街まとめ: スプレッドシート用 Google Apps Script
 * シート: surveys / results / places / stats / references / reviews / scores / posts
 * 計算式は scripts/scoring.mjs と同じ(各調査の上位50位を 51-順位 点、(調査数×50)で割って0〜100)。
 */
const MAX_RANK = 50;
const YEARS = [2026, 2025];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('住みたい街')
    .addItem('合算スコアを計算', 'updateScores')
    .addItem('results の駅IDを埋める', 'fillStationIds')
    .addToUi();
}

function readSheet_(name) {
  const values = SpreadsheetApp.getActive().getSheetByName(name).getDataRange().getValues();
  const [head, ...rows] = values;
  return rows.filter((r) => r.some((v) => v !== '')).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

function points_(rank) {
  const r = Number(rank);
  return r >= 1 && r <= MAX_RANK ? MAX_RANK + 1 - r : 0;
}

function editionsForYear_(surveys, year) {
  const m = {};
  surveys.forEach((s) => {
    const ed = Number(s.edition);
    if (ed > year || ed < year - 1) return;
    if (!m[s.survey_id] || Number(m[s.survey_id].edition) < ed) m[s.survey_id] = s;
  });
  return Object.values(m);
}

function computeScores_(surveys, results, year) {
  const eds = editionsForYear_(surveys, year);
  const typeOf = {};
  const used = {};
  eds.forEach((s) => { used[s.survey_id + ':' + s.edition] = true; typeOf[s.survey_id] = s.type; });
  const nTotal = eds.length;
  const nPop = eds.filter((s) => s.type === '人気').length;
  const nDem = eds.filter((s) => s.type === '実需').length;
  const acc = {};
  results.forEach((r) => {
    if (!used[r.survey_id + ':' + r.edition]) return;
    const p = points_(r.rank);
    if (!p || !r.station_id) return;
    const a = acc[r.station_id] || (acc[r.station_id] = { total: 0, popular: 0, demand: 0, hits: 0 });
    a.total += p;
    a[typeOf[r.survey_id] === '人気' ? 'popular' : 'demand'] += p;
    a.hits++;
  });
  const norm = (v, n) => (n ? Math.round((1000 * v) / (n * MAX_RANK)) / 10 : '');
  const rows = Object.keys(acc).map((id) => ({
    year, station_id: id,
    score: norm(acc[id].total, nTotal),
    popular_index: norm(acc[id].popular, nPop),
    demand_index: norm(acc[id].demand, nDem),
    surveys_ranked: acc[id].hits,
  }));
  rows.sort((a, b) => b.score - a.score || b.surveys_ranked - a.surveys_ranked);
  rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1].score === r.score ? rows[i - 1].rank : i + 1; });
  return rows;
}

function updateScores() {
  const surveys = readSheet_('surveys');
  const results = readSheet_('results');
  const header = ['year', 'rank', 'station_id', 'score', 'popular_index', 'demand_index', 'surveys_ranked'];
  const out = [header];
  YEARS.forEach((y) => computeScores_(surveys, results, y).forEach((r) => out.push(header.map((h) => r[h]))));
  const sh = SpreadsheetApp.getActive().getSheetByName('scores');
  sh.clearContents();
  sh.getRange(1, 1, out.length, header.length).setValues(out);
  SpreadsheetApp.getActive().toast(`scores を ${out.length - 1} 行で更新しました`);
}

/** results の name_raw から places の駅名で station_id を引いて空欄を埋める。見つからない行は黄色にする。 */
function fillStationIds() {
  const ss = SpreadsheetApp.getActive();
  const places = readSheet_('places');
  const byName = {};
  places.forEach((p) => { byName[p.name] = p.station_id; });
  const alias = { '東京A': '東京', '新宿A': '新宿', '立川A': '立川', '千駄ヶ谷': '千駄ケ谷', '茅ヶ崎': '茅ケ崎' };
  const sh = ss.getSheetByName('results');
  const values = sh.getDataRange().getValues();
  const col = values[0].indexOf('station_id');
  const nameCol = values[0].indexOf('name_raw');
  for (let i = 1; i < values.length; i++) {
    if (values[i][col]) continue;
    const raw = String(values[i][nameCol]).replace(/駅$/, '');
    const id = byName[raw] || byName[alias[raw]];
    if (id) sh.getRange(i + 1, col + 1).setValue(id);
    else sh.getRange(i + 1, 1, 1, values[0].length).setBackground('#fff3b0');
  }
}
