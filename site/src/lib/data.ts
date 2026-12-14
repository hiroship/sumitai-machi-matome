import raw from '../data/site-data.json';

export const SITE_NAME = 'まちスコア(仮)';
export const SITE_TAGLINE = '各社の「住みたい街」ランキングを1つの物差しで';
// 仮公開中は true。本公開時に false にする。
export const NOINDEX = true;

export type Survey = (typeof raw.surveys)[number];
export type Station = (typeof raw.stations)[number];
export const data = raw;
export const LATEST_YEAR = Math.max(...raw.composites.map((c) => c.year));

export const surveyKey = (id: string, edition: number | string) => `${id}:${edition}`;
const surveyMap = new Map(raw.surveys.map((s) => [surveyKey(s.survey_id, s.edition), s]));
export const getSurvey = (id: string, edition: number | string) => surveyMap.get(surveyKey(id, edition));
const stationMap = new Map(raw.stations.map((s) => [s.station_id, s]));
export const getStation = (id: string) => stationMap.get(id)!;
export const composite = (year = LATEST_YEAR) => raw.composites.find((c) => c.year === year)!;

// 調査IDごとの最新版だけ(調査別ページ用)
export function latestSurveys() {
  const m = new Map<string, Survey>();
  for (const s of raw.surveys) {
    const cur = m.get(s.survey_id);
    if (!cur || cur.edition < s.edition) m.set(s.survey_id, s);
  }
  return [...m.values()];
}

export function topOf(surveyId: string, edition: number, n: number) {
  return raw.stations
    .flatMap((st) => st.ranks.filter((r) => r.survey_id === surveyId && r.edition === edition && !r.derived).map((r) => ({ st, rank: r.rank })))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, n);
}

export const fmt = (v: number | null | undefined) => (v == null ? '—' : v.toFixed(1));
export const fmtDate = (d: string) => (d ? d.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, y, m, dd) => `${y}年${Number(m)}月${Number(dd)}日`) : '日付未確認');

// サイト内リンク。公開先のサブパス(astro.config.mjs の base)を先頭に付ける。
export const url = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
