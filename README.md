# SlingStoneLOG

SlingStoneLOG は、閉塞した社会に一石を投じる活動を記録する日本語ブログです。正規URLは <https://4beshinji.com/> です。

Astro 7、Tailwind CSS 4、Pagefindで構成し、Cloudflare Workersの静的アセットとして配信します。AstroPaperを土台にしていますが、サイト情報、公開判定、検索、テスト、デプロイはこのリポジトリ固有の構成です。

## 必要な環境

- Node.js 26（`.nvmrc` で指定。CIとCloudflareも同じファイルを参照し、Dockerは `node:26-alpine` を使用）
- pnpm 12.31.0（`packageManager`で指定。Node 26にCorepackは同梱されません）
- Docker経路を使う場合はDockerまたはPodman

## セットアップ

```bash
nvm install
npm install --global pnpm@12.31.0
pnpm install --frozen-lockfile
pnpm dev
```

開発サーバーは `http://localhost:4321` で起動します。Google Search Consoleを使う場合だけ、`.env` に `PUBLIC_GOOGLE_SITE_VERIFICATION` を設定してください。

## コマンド

| コマンド                               | 内容                                                |
| -------------------------------------- | --------------------------------------------------- |
| `pnpm dev`                             | 開発サーバー                                        |
| `pnpm build`                           | Astroの静的生成とPagefind索引生成                   |
| `pnpm astro check`                     | Astro・TypeScript型検査                             |
| `pnpm lint`                            | ESLint                                              |
| `pnpm format:check`                    | Prettier検査                                        |
| `pnpm test`                            | 公開判定、日時、パス、slugの単体テスト              |
| `pnpm test:dist`                       | canonical、JSON-LD、RSS、リンク、画像等の生成物検査 |
| `pnpm test:e2e`                        | Playwrightとaxeによる画面・操作・a11y検査           |
| `pnpm test:lighthouse`                 | 性能、a11y、Best Practices、SEOの回帰検査           |
| `pnpm audit --prod --audit-level high` | 本番依存のhigh/critical監査                         |
| `pnpm deploy`                          | ビルドしてCloudflare Workersへデプロイ              |

E2EとLighthouseは、先に `pnpm build` を実行してから利用します。システムにインストール済みのGoogle Chromeを使います。

## 記事と公開判定

記事は `src/data/blog/**/*.md` に置きます。先頭が `_` のファイル・ディレクトリはContent Collectionの対象外です。

必須frontmatterは `pubDatetime`、`title`、`description` です。`draft: true` の記事は常に非公開です。`draft: false` または未指定の記事は、ビルド基準時刻が `pubDatetime` 以上になった時だけ、個別HTML、一覧、タグ、アーカイブ、RSS、OG画像のすべてへ現れます。15分の前倒し公開はありません。表示とアーカイブ分類の既定タイムゾーンは `Asia/Tokyo` です。

詳しい予約公開運用は [docs/PUBLISHING.md](docs/PUBLISHING.md)、原本画像とメタデータの方針は [docs/ASSET_POLICY.md](docs/ASSET_POLICY.md) を参照してください。

## 検索とOG画像

ヘッダーの検索アイコンからPagefind検索へ到達できます。索引は `dist/pagefind/` にのみ生成し、追跡しません。

サイトと記事のOG画像はSatoriとResvgで静的生成します。フォントはSIL OFL 1.1の `@fontsource/noto-sans-jp` をロックファイル経由で取得し、ビルド中にGoogle Fontsへ通信しません。生成失敗時は既定画像をPNGへ変換して警告付きでフォールバックします。

## Docker

本番相当の静的配信:

```bash
docker build -t slingstonelog .
docker run --rm -p 4321:80 slingstonelog
```

開発サーバー:

```bash
docker compose up --build
```

DockerfileはNodeのメジャーバージョンとpnpmのバージョンを指定し、`pnpm install --frozen-lockfile`を使います。

## デプロイ

`wrangler.jsonc` は `dist/` をCloudflare Workersの静的アセットとして配信します。`main` へpushすると、CloudflareのGit連携（Workers Builds）が自動でビルドとデプロイを行います。

手元からデプロイする場合は、Cloudflareへ認証したうえで `pnpm deploy` を実行してください。

CIはpull requestと`main`へのpushで、Lint、整形、型、単体、ビルド、生成物、E2E/a11y、Lighthouse、依存監査を実行します。

## ライセンス

コードは [MIT License](LICENSE) です。元テーマAstroPaperとその貢献者に謝意を表します。記事・画像の利用条件はコードのライセンスとは別に扱ってください。
