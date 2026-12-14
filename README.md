# 住みたい街まとめ(仮称: まちスコア)

各社の「住みたい街」ランキングを横断して整理し、独自の合算スコア・人気指数・実需指数で比べるサイトです。

## 構成

| パス | 中身 |
|---|---|
| `data/*.csv` | スプレッドシートの各シート(surveys / results / places / stats / references / reviews / scores / posts) |
| `data/sumitai-machi.xlsx` | 上のCSVを1冊にまとめたもの。Googleドライブにアップロードしてスプレッドシートとして開く |
| `gas/` | スプレッドシートに貼るApps Script(合算スコア計算、駅IDの自動補完) |
| `scripts/` | CSV→スコア→サイト用JSONの変換(`build-data.mjs`)、計算ロジック(`scoring.mjs`)とテスト |
| `site/` | Astroのサイト本体(総合ランキング、街ページ、調査一覧、湘南特集、出典ポリシー) |

## 使い方

```sh
cd site
npm install
npm run dev     # http://localhost:4321/sumitai-machi-matome/
npm run build   # data/*.csv からスコアを計算して site/dist に書き出す
```

## データ更新の流れ

1. 各社の発表日に、スプレッドシートの `surveys` に版を1行、`results` に順位を追加する(`station_id` は空でよい)
2. メニュー「住みたい街 > results の駅IDを埋める」で駅IDを補完。黄色の行は `places` に駅を足す
3. 「合算スコアを計算」で `scores` を更新
4. 各シートをCSVでダウンロードして `data/` を置き換え、push する(GitHub Actionsが自動で再ビルドしてGitHub Pagesに公開)

自動化(GASからGitHubへ直接コミット)は次の段階で入れる予定です。

## GitHub Pages の設定

- main に push すると `.github/workflows/pages.yml` がビルドして公開する: https://hiroship.github.io/sumitai-machi-matome/
- サブパスで公開するので、サイト内リンクは `site/src/lib/data.ts` の `url()` を通す
- 仮公開中は `site/src/lib/data.ts` の `NOINDEX` で検索エンジンに載せない。本公開時に切り替える(`robots.txt` はサブパスでは効かない)

## 合算スコア

- 各調査の上位50位を 51 − 順位 点にする(51位以下・未公表は0点)
- 駅ごとに合計し、その年に使った調査数 × 50 で割って 0〜100 にする
- アンケート型だけで計算したものが人気指数、問い合わせ数・閲覧数型だけのものが実需指数
- 集計年Yには、各調査の Y年版(なければ Y−1年版)を使う

## データの注意

- `results.derived = 1` の行は、翌年版の資料に載っている「前年順位」から復元した値。その版はその年の上位全体ではない(`surveys.complete = 0`)
- いい部屋ネットの住みたい街(駅)はTOP10のみ公表。SUUMO住み続けたい街2026は記事で確認できた23駅のみ収録
- 長谷工アーベストは2025年版(2025年9月16日発表)が最新として扱っている
- 全順位をサイトにそのまま載せない。調査別ページは上位3位と出典だけを表示する
