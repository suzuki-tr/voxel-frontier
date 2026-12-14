# 構成と移行方針

- apps/web は React、Vite、Three.js の入口。今後、地形生成とメッシュ構築を Web Worker から crates の WASM に委譲します。
- apps/api は Hono の共通 HTTP API。adapters/local と adapters/cloudflare から同じアプリを起動します。
- packages/domain はゲームの型、application はユースケース、ports は外部入出力の契約を担当します。クラウド SDK は adapters 内で扱います。
- packages/protocol は通信、world-format は保存形式を担当します。通信、保存形式、地形生成のバージョンは個別に管理します。

## 今後の実装

Cloudflare では Durable Objects でワールド単位の更新を処理し、SQLite に差分、D1 に一覧情報を保存する予定です。
AWS 移行時には API Gateway、Lambda、DynamoDB を候補とし、接続管理、更新順序、重複排除、保存データの移行を検証します。
adapters/aws、packages/application、infrastructure は配置場所のみ確保しています。クラウドリソースは作成していません。
