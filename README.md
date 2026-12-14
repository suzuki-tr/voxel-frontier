# Voxel Frontier

スマホ・タブレット向け共同建築ゲームの初期構成。現段階で動くのは起動確認画面とヘルスチェックです。

## ローカル開発

Node.js 24 と npm を使用します。ルートで npm ci を実行し、以下を別々のターミナルで起動します。クラウド認証は不要です。

- `npm run dev` で Web を起動（http://localhost:5173）
- `npm run api` で Hono を起動（http://127.0.0.1:8787/api/health）

`npm test` で API と MessagePack のテスト、`npm run build` で型検査と Web ビルドを実行します。

## WASM

Rust stable と rustup がある環境で以下を実行します。

```sh
rustup target add wasm32-unknown-unknown
npm run build:wasm
```

出力は target/wasm32-unknown-unknown/release/voxel_wasm.wasm です。現状は chunk_size のエクスポートのみで、Web への組み込みは今後の作業です。

[構成と移行方針](docs/architecture.md)
