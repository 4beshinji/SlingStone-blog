# 公開・予約投稿運用

## 公開条件

公開判定は `src/utils/postFilter.ts` の `isPublishedPost` だけを使います。

- `draft: true` は日時に関係なく非公開です。
- それ以外は `pubDatetime <= build time` の時だけ公開します。
- `modDatetime` は並び替えに利用できますが、公開可否には影響しません。
- 前倒し猶予は設けません。

## デプロイ

`main` へpushするたびに、CloudflareのGit連携（Workers Builds）が自動でビルドとデプロイを行います。認証はCloudflare側で完結するため、GitHub Secretsの登録は不要です。

GitHub ActionsのCIとは独立しており、CIが失敗してもデプロイは止まりません。

## 予約投稿

静的サイトのため、公開日時を迎えただけでは配信物は変化しません。定期的な再ビルドは行っていないので、未来の `pubDatetime` を指定した記事は、公開日時を過ぎてから `main` へpushするか、Cloudflareのダッシュボードで再ビルドすると公開されます。

## デプロイ後の確認

サイト構成やビルド設定を変更した時は、トップ、代表記事、`/rss.xml`、`/robots.txt`、`/sitemap-index.xml`、`/og.png` を確認します。

## 障害時

公開漏えいが疑われる場合は記事を `draft: true` にするだけでなく、直前の正常デプロイへロールバックします。canonicalやRSSの誤りもコンテンツ編集より先に正常版へ戻します。
