# 公開・予約投稿運用

## 公開条件

公開判定は `src/utils/postFilter.ts` の `isPublishedPost` だけを使います。

- `draft: true` は日時に関係なく非公開です。
- それ以外は `pubDatetime <= build time` の時だけ公開します。
- `modDatetime` は並び替えに利用できますが、公開可否には影響しません。
- 前倒し猶予は設けません。

静的サイトのため、公開日時を迎えただけでは配信物は変化しません。`.github/workflows/scheduled-publish.yml` が15分ごとに再ビルドとCloudflareデプロイを行うため、通常は公開日時後の最初の成功実行で反映されます。GitHub Actionsの混雑により遅延する場合があります。

## GitHub設定

Actionsへ次のSecretsを登録します。

- `CLOUDFLARE_API_TOKEN`: 対象Workerを更新できる最小権限のトークン
- `CLOUDFLARE_ACCOUNT_ID`: 対象アカウントID

初回設定後は `workflow_dispatch` で手動実行し、トップ、代表記事、`/rss.xml`、`/robots.txt`、`/sitemap-index.xml`、`/og.png` を確認します。

## 障害時

公開漏えいが疑われる場合は記事を `draft: true` にするだけでなく、直前の正常デプロイへロールバックします。canonicalやRSSの誤りもコンテンツ編集より先に正常版へ戻します。
