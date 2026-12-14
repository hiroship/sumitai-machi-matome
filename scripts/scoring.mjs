// 合算スコアの計算ロジック。GAS版(gas/Code.js)と同じ式を使う。
// 各調査の上位50位を 51-順位 点にし、(調査数×50)で割って0〜100にする。
export const MAX_RANK = 50;
export const MIN_SURVEYS_FOR_COMPOSITE = 4;

export function points(rank) {
  const r = Number(rank);
  return r >= 1 && r <= MAX_RANK ? MAX_RANK + 1 - r : 0;
}

// 集計年Yに使う版: 各調査について edition<=Y の最新版。ただし Y-1 より古い版は使わない。
export function editionsForYear(surveys, year) {
  const bySurvey = new Map();
  for (const s of surveys) {
    const ed = Number(s.edition);
    if (ed > year || ed < year - 1) continue;
    const cur = bySurvey.get(s.survey_id);
    if (!cur || Number(cur.edition) < ed) bySurvey.set(s.survey_id, s);
  }
  return [...bySurvey.values()];
}

export function computeScores(surveys, results, year) {
  const eds = editionsForYear(surveys, year);
  const key = (id, ed) => `${id}:${ed}`;
  const used = new Set(eds.map((s) => key(s.survey_id, s.edition)));
  const groups = {
    total: eds,
    popular: eds.filter((s) => s.type === '人気'),
    demand: eds.filter((s) => s.type === '実需'),
  };
  const perStation = new Map();
  for (const r of results) {
    if (!used.has(key(r.survey_id, r.edition))) continue;
    const p = points(r.rank);
    if (!p) continue;
    const s = eds.find((x) => x.survey_id === r.survey_id);
    const st = perStation.get(r.station_id) ?? { total: 0, popular: 0, demand: 0, hits: 0 };
    st.total += p;
    st[s.type === '人気' ? 'popular' : 'demand'] += p;
    st.hits += 1;
    perStation.set(r.station_id, st);
  }
  const norm = (v, n) => (n ? Math.round((1000 * v) / (n * MAX_RANK)) / 10 : null);
  const rows = [...perStation.entries()].map(([station_id, st]) => ({
    year,
    station_id,
    score: norm(st.total, groups.total.length),
    popular_index: norm(st.popular, groups.popular.length),
    demand_index: norm(st.demand, groups.demand.length),
    surveys_ranked: st.hits,
  }));
  rows.sort((a, b) => b.score - a.score || b.surveys_ranked - a.surveys_ranked);
  let prev = null;
  rows.forEach((r, i) => {
    r.rank = prev && prev.score === r.score ? prev.rank : i + 1;
    prev = r;
  });
  return { year, surveys: eds, rows, provisional: eds.length < MIN_SURVEYS_FOR_COMPOSITE };
}
