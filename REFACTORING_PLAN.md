# SlingStoneLOG リファクタリング計画

## 1. 目的

本計画は、2026-08-31 時点の包括レビューで確認した問題を、安全に分割して解消するための実行計画である。

優先する成果は次のとおり。

1. `https://4beshinji.com/` を唯一の正規URLとして扱う
2. ローカル、CI、Dockerで再現可能なビルドを実現する
3. 予約投稿とドラフトを全経路で一貫して非公開にする
4. SEO、構造化データ、言語・著者情報をサイト実態に合わせる
5. 依存関係、テスト、クライアントスクリプトを継続保守できる状態にする

## 2. 確定事項と前提

- 正規ドメインは `https://4beshinji.com/` とする。
- Cloudflare Workersの静的アセット配信を主な本番環境とする。
- 記事本文とサイトUIは日本語を主言語とする。
- パッケージマネージャはpnpmへ統一する。
- リファクタリング中も既存記事のURLを変更しない。
- 予約投稿は静的ビルド時点で公開日時を過ぎたものだけを生成する。公開日時到達時の自動反映には、別途再ビルドが必要である。

## 3. 対象外

- デザインの全面刷新
- 記事本文の編集・校正
- URL構造やタグ体系の再設計
- CMSやサーバーサイドレンダリングへの移行
- AstroPaper由来のすべてのコードを独自実装へ置き換えること

## 4. 実施原則

- 1つの変更目的につき、可能な限り1つの小さなPRに分割する。
- 振る舞いを変える前に、その振る舞いを検証するテストを追加する。
- SEO URL、記事URL、公開判定には単一の設定・関数を使う。
- ビルド時に外部ネットワークへ依存しない。
- 生成物やロックファイルを暗黙に書き換えるコマンドをCIで使用しない。
- 各フェーズ完了時に、型検査、Lint、整形、テスト、本番ビルドをすべて実行する。

## 5. 実施フェーズ

### Phase 0: ベースラインとCIの復旧

目的は、以後の変更を信頼できる検査環境で進められるようにすること。

対象:

- `package.json`
- `pnpm-lock.yaml`
- `package-lock.json`
- `.github/workflows/ci.yml`
- Prettierが指摘している5ファイル

作業:

- Prettierが指摘する既存5ファイルを整形する。
- `package-lock.json`を削除し、pnpmへ統一する。
- `package.json`へ使用するpnpmバージョンを`packageManager`として固定する。
- CIのインストールを`pnpm install --frozen-lockfile`へ変更する。
- CIをpull requestに加えて`main`へのpushでも実行する。
- `lint`、`format:check`、`astro check`、テスト、ビルドを独立した手順として明示する。
- CIの3分タイムアウトが安定して通るか測定し、必要なら根拠を残して調整する。

受け入れ条件:

- クリーンcheckoutから固定バージョンのpnpmで依存関係を導入できる。
- `pnpm lint`、`pnpm format:check`、`pnpm astro check`が成功する。
- pull requestと`main`へのpushの両方でCIが起動する。
- CI実行後に追跡ファイルの差分が発生しない。

### Phase 1: サイト識別情報とSEOの是正

目的は、検索エンジン、SNS、フィード、支援技術へ正しいサイト情報を提示すること。

対象:

- `src/config.ts`
- `astro.config.ts`
- `src/layouts/Layout.astro`
- `src/layouts/PostDetails.astro`
- `src/layouts/AboutLayout.astro`
- `src/pages/rss.xml.ts`
- `src/pages/robots.txt.ts`

作業:

- `SITE.website`を`https://4beshinji.com/`へ変更する。
- `SITE.lang`を`ja`、既定タイムゾーンを`Asia/Tokyo`へ変更する。
- サイト説明をSlingStoneLOG固有の内容にする。
- `profile`からテーマ作者のURLを除去する。著者プロフィールの正しいURLが未確定なら、誤ったURLを残さず省略する。
- canonical、Open Graph、RSS、robots、sitemapがすべて正規ドメインから生成されることを確認する。
- 汎用レイアウトから無条件の`BlogPosting`生成を外す。
- トップ等では`WebSite`、記事ページだけで`BlogPosting`を生成する。
- 日時がないページへ`datePublished`を出力しない。
- JSON-LDを安全に埋め込み、`</script>`等を含むコンテンツでもscript要素を脱出できないようにする。
- Aboutページ固有のdescriptionをレイアウトへ渡す。
- 404ページのcanonical方針を決め、少なくとも記事として構造化しない。

受け入れ条件:

- 生成された全HTML、RSS、robots、sitemapに`pages.dev`と`satnaing.dev`が残らない。
- 日本語ページの`html[lang]`が`ja`になる。
- 非記事ページに`BlogPosting`や文字列`"undefined"`が出力されない。
- 記事ページのcanonical、OG画像、JSON-LD URLが`https://4beshinji.com/`になる。
- 構造化データ検証でエラーが出ない。

### Phase 2: 決定的なOG画像生成とデプロイ整備

目的は、外部サービスの状態に左右されない本番ビルドと、動作するDocker経路を作ること。

対象:

- `src/utils/loadGoogleFont.ts`
- `src/utils/og-templates/`
- `src/pages/og.png.ts`
- `src/pages/posts/[...slug]/index.png.ts`
- `.dockerignore`
- `Dockerfile`
- `docker-compose.yml`

作業:

- OG画像用フォントを、再配布ライセンスを確認したうえでリポジトリ内へ配置する。
- Google Fonts APIへのビルド時通信を削除する。
- フォント読み込み処理をローカルファイル専用にし、同じフォントを画像ごとに重複読込しない。
- 動的OG機能が無効な場合、OG画像ルートを生成しない。
- OG生成失敗時の方針を定める。推奨はビルド失敗ではなく既定画像へのフォールバックだが、失敗を見逃さない警告またはテストを併設する。
- `.dockerignore`の`*.astro`を削除し、`.astro/`、`dist/`、`node_modules/`だけを除外する。
- DockerのNode、pnpm、nginxバージョンを固定する。
- Dockerでも`pnpm install --frozen-lockfile`を使用する。
- ComposeはDockerfileを利用するか、依存関係用volumeを含む明示的な開発構成へ変更する。

受け入れ条件:

- ネットワークを無効にした状態で`pnpm build`が成功する。
- サイトOG画像と公開記事のOG画像がすべて生成される。
- `docker build`が成功し、コンテナからトップ、記事、RSS、404を取得できる。
- Dockerと通常ビルドの主要HTMLに意味のある差分がない。
- ビルド時に記事タイトルや著者名が外部へ送信されない。

### Phase 3: 公開判定の一元化

目的は、ドラフト・予約投稿の漏えいと経路間の不整合をなくすこと。

対象:

- `src/utils/postFilter.ts`
- `src/utils/getSortedPosts.ts`
- `src/pages/index.astro`
- `src/pages/posts/[...page].astro`
- `src/pages/posts/[...slug]/index.astro`
- `src/pages/posts/[...slug]/index.png.ts`
- `src/pages/tags/`
- `src/pages/archives/index.astro`
- `src/pages/rss.xml.ts`

作業:

- `postFilter`を、用途が明確な`isPublishedPost`等へ改名する。
- 現在時刻を引数で渡せる純粋関数にし、境界時刻をテスト可能にする。
- トップ、一覧、個別ルート、前後記事、タグ、アーカイブ、RSS、OG画像で同じ公開判定を使う。
- 15分の`scheduledPostMargin`を維持するか廃止するかを決め、名前と文書を実際の挙動に合わせる。
- アーカイブの年月分類と日付表示を`Asia/Tokyo`へ統一する。
- 予約日時到達時に再ビルドを起動するCloudflare/GitHub Actionsの運用を文書化する。

必須テストケース:

- `draft: true`は日時に関係なく非公開。
- 未来の`draft: false`は全経路で非公開。
- 公開境界の直前と直後で結果が変わる。
- `modDatetime`は公開可否を変更しない。
- 非公開記事が前後ナビゲーションへ混入しない。
- UTC日付と東京日付が異なる記事を正しい年月に分類する。

受け入れ条件:

- 非公開記事について、HTML、OG画像、タグ、アーカイブ、RSSのいずれも生成されない。
- 同じ入力と基準時刻に対し、すべての経路が同じ公開集合を使う。

### Phase 4: クライアントスクリプトのライフサイクル整理

目的は、View Transitionsを繰り返してもイベント処理が累積しない状態にすること。

対象:

- `src/layouts/PostDetails.astro`
- `src/components/BackToTopButton.astro`
- `src/components/Header.astro`
- `public/toggle-theme.js`

作業:

- `data-astro-rerun`で追加するdocument/windowイベントを、遷移前に必ず解除する。
- `AbortController`または共有初期化関数を用い、各ページでリスナーが1組だけ存在するようにする。
- スクロール進捗、見出しリンク、コードコピーを記事要素の配下だけへ限定する。
- ページ高がviewport以下の場合のゼロ除算を処理する。
- Clipboard API失敗時のユーザー表示を追加する。
- OSテーマ変更時に、ユーザーが明示保存したテーマを上書きしない。
- `window.onload = ...`を避け、Astroのページライフサイクルイベントに統一する。

受け入れ条件:

- 記事間を20回遷移してもscroll/clickリスナー数が増加しない。
- 戻る・進む操作後もテーマ、進捗バー、コピー、モバイルメニューが動作する。
- 短い記事でも`NaN%`等の不正なスタイルが生成されない。

### Phase 5: 依存関係とセキュリティ更新

目的は、既知脆弱性を減らし、今後の更新を小さく継続できる状態にすること。

対象:

- `package.json`
- `pnpm-lock.yaml`
- Astro、RSS、Vite、Rollup、Sharp周辺の実装

作業:

- まず互換性のあるpatch/minor更新で解消できる依存を更新する。
- `@astrojs/rss`を脆弱性修正版へ更新する。
- Astro最新版へのメジャー移行を独立PRで行う。
- Astro移行時はView Transitions、Content Collections、Vite/Tailwind、OG画像生成を重点検証する。
- `pnpm audit --prod`をCIへ追加する場合は、既知例外を期限付きで管理し、新規脆弱性だけを検知できる運用にする。
- DependabotまたはRenovateで、ロックファイル更新を小さく継続する。

受け入れ条件:

- high/criticalの監査結果が0件、または影響分析と期限を持つ例外だけになる。
- 静的ビルド、記事レンダリング、RSS、OG画像、View Transitionsに回帰がない。
- 依存更新PRでロックファイル以外の意図しない差分が発生しない。

### Phase 6: テスト、検索、文書、リポジトリ整理

目的は、機能の実態と文書を一致させ、継続的な品質確認を可能にすること。

作業:

- 公開判定、パス生成、タグslug、アーカイブ分類の単体テストを追加する。
- ビルド成果物に対し、canonical、JSON-LD、RSS、内部リンク、主要画像の検査を追加する。
- Playwright等でトップ、記事、タグ、ページネーション、404の最低限のE2Eテストを追加する。
- axeまたはpa11yによる主要ページのアクセシビリティ検査を追加する。
- Pagefind検索UIを実装するか、未使用のPagefind依存と生成処理を削除する。これは実装前の判断ゲートとする。
- READMEをSlingStoneLOG固有の導入・構成・デプロイ手順へ書き換える。
- READMEとCLAUDE.mdのCI、検索、デプロイ記述を実装と一致させる。
- 未使用の`SOMS.zip`とJPEG原本をGit履歴に残す必要があるか判断する。
- 原本を維持する場合はGit LFSまたは外部保管を検討し、公開不要なEXIFを除去する。
- Lighthouseの性能・SEO・アクセシビリティ回帰検査を、安定した閾値で追加する。

受け入れ条件:

- READMEだけでクリーンcheckoutから開発・検査・デプロイができる。
- READMEが存在しない記事や旧AstroPaperサイトへ案内しない。
- 「検索あり」と記載する場合は、ナビゲーションから検索UIへ到達できる。
- 主要な内部リンク、RSS、JSON-LD、a11y検査がCIで成功する。
- 大容量原本の保管方針とメタデータ方針が明文化される。

## 6. 推奨PR分割

| PR | 内容 | 依存 | リスク |
| --- | --- | --- | --- |
| 1 | Prettier修正、pnpm統一、CI復旧 | なし | 低 |
| 2 | 正規ドメイン、言語、説明、著者情報 | PR 1 | 中 |
| 3 | JSON-LDとcanonicalの責務分離 | PR 2 | 中 |
| 4 | OGフォントのローカル化 | PR 1 | 中 |
| 5 | Docker/Compose修正 | PR 4 | 中 |
| 6 | 公開判定のテストと一元化 | PR 1 | 高 |
| 7 | View Transitionsのリスナー整理 | PR 1 | 中 |
| 8 | patch/minor依存更新 | PR 1–7 | 中 |
| 9 | Astroメジャー更新 | PR 8 | 高 |
| 10 | E2E、a11y、リンク検査 | PR 3、6、9 | 中 |
| 11 | 検索機能の実装または撤去 | PR 9 | 中 |
| 12 | READMEと大容量ファイル整理 | 各仕様確定後 | 低〜中 |

PR 2とPR 4は、PR 1完了後なら並行して進められる。公開判定とAstroメジャー更新は影響範囲が広いため、他の機能変更と混在させない。

## 7. 検証マトリクス

各リリース候補で最低限、次を確認する。

| 領域 | 確認内容 |
| --- | --- |
| 静的検査 | ESLint、Prettier、Astro check |
| 単体 | 公開判定、日付境界、パス、タグ、アーカイブ |
| ビルド | ネットワークなしの通常ビルドとDockerビルド |
| 生成物 | canonical、OG、JSON-LD、RSS、robots、sitemap |
| 画面 | トップ、記事、タグ、ページネーション、About、404 |
| 操作 | テーマ、モバイルメニュー、コピー、戻る、View Transitions |
| 品質 | 内部リンク、a11y、Lighthouse、依存監査 |

## 8. ロールバック方針

- URL・SEO変更はPR単位で戻せるよう、依存更新やUI変更と混在させない。
- Astroメジャー更新前に、現行版で全検査が通るタグを付ける。
- Cloudflareへの反映後は、トップ、代表記事、RSS、robots、sitemap、OG画像をスモークテストする。
- canonicalの誤りを発見した場合は、コンテンツ変更より優先して直前の正常ビルドへ戻す。
- 公開判定に不具合がある場合は、対象記事を`draft: true`へ戻すだけに依存せず、直前の正常デプロイへロールバックする。

## 9. 完了条件

次をすべて満たした時点で、本リファクタリングを完了とする。

- 正規URL、RSS、sitemap、robots、OG、構造化データが`https://4beshinji.com/`で統一されている。
- 外部ネットワークなしで通常ビルドとDockerビルドが成功する。
- ドラフト・予約投稿が全公開経路から除外される。
- CIがpull requestと`main`へのpushで安定して成功する。
- high/criticalの依存脆弱性が解消済み、または期限付き例外として管理されている。
- View Transitionsを繰り返してもイベントリスナーが累積しない。
- 主要経路の単体・E2E・a11y・リンク検査が自動化されている。
- READMEと運用文書が実際の構成、コマンド、機能を正確に説明している。

## 10. 実施結果（2026-08-31）

本計画のPhase 0〜6を完了した。主な判断と検証結果は次のとおり。

- pnpm 11.21.0、Node 22.22.1、DockerのNode/nginxイメージを固定し、CIを`main` pushとpull requestの両方へ設定した。
- 正規URLを`https://4beshinji.com/`、言語を`ja`、タイムゾーンを`Asia/Tokyo`へ統一した。非記事は`WebSite`、記事だけは`BlogPosting`、404はJSON-LDなしとした。
- 15分の公開前倒しは廃止し、`pubDatetime <= build time`を境界にした。公開判定は`isPublishedPost`へ一元化した。
- OGフォントはSIL OFLの`@fontsource/noto-sans-jp`へ移行し、ビルド時のGoogle Fonts通信を除去した。動的OG無効時は動的ルートのstatic pathを生成しない。
- Pagefind検索UIを実装し、ヘッダーから到達可能にした。
- Astro 7へ移行し、pnpm overrideを含む本番依存監査はmoderate/high/critical 0件になった。
- 単体、生成物、Playwright E2E、axe、Lighthouse検査を追加した。記事間20回のView Transitions後も対象リスナーが増えないことを自動検証した。
- 予約公開用GitHub Actions、Dependabot、Cloudflare Workersデプロイ、原本・EXIF保管方針を文書化した。公開WebP 8枚から不要なEXIFを除去した。
- 通常ビルド、ネットワーク無効コンテナ内ビルド、Dockerイメージビルドに成功した。nginxコンテナからトップ・記事・RSSが200、未知URLがサイト固有404で返ることを確認した。

検証コマンドはREADMEの「コマンド」に集約した。Cloudflareの予約デプロイを有効にするには、GitHub Secretsの登録が必要である。
