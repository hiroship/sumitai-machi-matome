import { test } from 'node:test';
import assert from 'node:assert/strict';
import { points, computeScores } from './scoring.mjs';

test('points: 1位50点、50位1点、51位以下0点', () => {
  assert.equal(points(1), 50);
  assert.equal(points(50), 1);
  assert.equal(points(51), 0);
  assert.equal(points(''), 0);
});

test('computeScores: 調査数×50で割って0〜100、人気と実需を分ける', () => {
  const surveys = [
    { survey_id: 'a', edition: '2026', type: '人気' },
    { survey_id: 'b', edition: '2026', type: '実需' },
    { survey_id: 'c', edition: '2023', type: '人気' }, // 古すぎるので使わない
  ];
  const results = [
    { survey_id: 'a', edition: '2026', rank: '1', station_id: 'x' },
    { survey_id: 'b', edition: '2026', rank: '1', station_id: 'x' },
    { survey_id: 'a', edition: '2026', rank: '26', station_id: 'y' },
    { survey_id: 'c', edition: '2023', rank: '1', station_id: 'y' },
  ];
  const { rows, surveys: used } = computeScores(surveys, results, 2026);
  assert.equal(used.length, 2);
  const x = rows.find((r) => r.station_id === 'x');
  const y = rows.find((r) => r.station_id === 'y');
  assert.deepEqual([x.score, x.popular_index, x.demand_index, x.rank], [100, 100, 100, 1]);
  assert.deepEqual([y.score, y.popular_index, y.demand_index, y.rank], [25, 50, 0, 2]);
});
