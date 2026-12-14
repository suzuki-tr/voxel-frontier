# Voxel Frontier

スマホ、タブレット、PCで最大8人が同じ島を編集できるクリエイティブゲームです。22種のブロック、飛行、シード地形、ゲスト参加、招待リンクとQR、編集の自動保存に対応しています。

## 遊び方

Node.js 24 と npm を用意し、リポジトリのルートで実行します。ビルド済みの地形生成用 WASM を同梱しています。

```sh
npm ci
npm run dev
```

http://127.0.0.1:5173 を開くと最初の島が作られます。別タブに同じURLを貼ると複数人で試せます。左上の島名から新しい島の作成と最近訪れた島への移動ができます。

**同じWi-Fiのスマホと遊ぶ場合** は、開発サーバーを停止し、信頼できるネットワーク内で `npm run dev:lan` を実行します。表示された Network のアドレスを開いてから「招待」でQRを表示してください。127.0.0.1 のリンクは他の端末では使えません。開発サーバーはインターネットに公開しないでください。

| 操作 | タッチ | PC |
|---|---|---|
| 移動・視点 | スティック・ドラッグ | WASD・画面クリック後マウス移動 |
| 破壊・設置 | 中央の＋で狙って「壊す」「置く」 | 左・右クリック |
| ジャンプ | 上矢印 | Space |
| 飛行切替 | 羽根または上矢印を2回 | F |
| 飛行中の上昇・下降 | 上下矢印 | Space・左Shift |
| ブロック選択 | 下部の枠を選んで一覧から変更 | 1〜8・E |
| メニュー操作 | 右上の設定 | Escで視点固定解除 |

設定から左右配置、視点感度、省電力を変更できます。HTTPSで配信すると対応ブラウザからホーム画面に追加できます。プレイ中はサーバー接続が必要です。

## 保存と公開範囲

- ローカルでは worlds.sqlite、Cloudflare では島ごとの Durable Object の SQLite にブロック変更を保存します。保存先は別々です。位置と飛行状態は再参加時に初期化されます。
- 最近の島はブラウザ内に12件まで保持します。大切な島のURLは別途保存してください。
- リンクを知る人は全員編集できます。招待は信頼できる相手に限定してください。アカウント、編集権限の区別、復元履歴、公開サービス向けの利用制限はありません。

## 検証

```sh
npm test
npm run build
# 開発サーバーの起動中に別の端末から実行
node tests/capacity.mjs
npm run test:browser
```

ブラウザ検証は Chromium を使用します。実行ファイルが /usr/bin/chromium 以外なら CHROME 環境変数で指定します。Cloudflare のローカル検証には `npm run dev:cloudflare` を実行し、検証側に `BASE_URL=http://127.0.0.1:8790` を設定します。

Rust の変更時のみ以下を実行し、生成された terrain.generated.ts もコミットします。

```sh
rustup target add wasm32-unknown-unknown
cargo test
npm run build:wasm
```

## Cloudflare への配置

wrangler.jsonc に静的配信、Worker、SQLite Durable Objects のバインディングを定義しています。公開先のアカウント、料金、利用制限を確認した場合に限り、認証後に `npm run build`、`npx wrangler deploy` の順で配置できます。D1、R2、常時稼働VMは不要です。

[アーキテクチャとAWS移行方針](docs/architecture.md)
