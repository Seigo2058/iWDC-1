# Google OAuth の設定手順

Supabase プロジェクト: `idtrivhneqlnbshscbdi`
本番 URL: `https://iwdc-1-allerqual.vercel.app`

アプリが Google と直接やり取りし、受け取った ID トークンで Supabase にログインする。このため Google の画面には `.supabase.co` ではなくアプリのドメインが出る。

## 1. Google Cloud Console

<https://console.cloud.google.com/>

1. プロジェクトを作成、または選択する。
2. 「API とサービス」→「OAuth 同意画面」（Google Auth Platform）を開き、「開始」を押す。
   - アプリ名: `ALLERQUAL`
   - ユーザーサポートメール、デベロッパーの連絡先: 自分のメール
   - 対象（Audience）: 外部
3. 「データアクセス」で次のスコープがあることを確認する: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`
4. 「対象」→「テストユーザー」に、ログインを試すアカウントを追加する。テスト状態の間は、追加した人だけがログインできる。全員に公開するときは「アプリを公開」を押す。
5. 「クライアント」→「クライアントを作成」
   - アプリケーションの種類: **ウェブ アプリケーション**
   - 承認済みの JavaScript 生成元: 不要
   - 承認済みのリダイレクト URI（2件）:
     - `https://iwdc-1-allerqual.vercel.app/auth/google/callback`
     - `http://localhost:3000/auth/google/callback`
6. 表示される **クライアント ID** と **クライアント シークレット** を控える。シークレットは作成時にしか表示されないことがある。

リダイレクト URI は完全一致が必要。Vercel のプレビュー URL やトンネルの URL では、追加しない限りログインできない。

## 2. Supabase ダッシュボード

<https://supabase.com/dashboard/project/idtrivhneqlnbshscbdi>

「Authentication」→「Sign In / Providers」→「Google」を有効にし、手順 1 の Client ID と Client Secret を保存する。「Skip nonce checks」はオフのまま。

URL Configuration の Redirect URLs は、この方式では使わない。

## 3. 環境変数

ローカルは `web/.env.local`、本番は Vercel の「Settings」→「Environment Variables」に設定し、再デプロイする。

```
NEXT_PUBLIC_SUPABASE_URL=https://idtrivhneqlnbshscbdi.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
GOOGLE_CLIENT_ID=<クライアント ID>
GOOGLE_CLIENT_SECRET=<クライアント シークレット>
```

`GOOGLE_CLIENT_SECRET` に `NEXT_PUBLIC_` を付けない（ブラウザに公開される）。

## 4. 動作確認

```
cd web
npm install
npm run dev
```

`http://localhost:3000` を開き、「Sign in with Google」を押す。

## うまくいかないとき

| 症状 | 原因 |
| --- | --- |
| `redirect_uri_mismatch` | 今の URL の `/auth/google/callback` が手順 1-5 に登録されていない |
| `403: access_denied` | テストユーザーに追加していない |
| Google に移動せず「失敗しました」と出る | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` が未設定 |
| Google から戻ると「失敗しました」と出る | シークレットの誤り、Supabase の Google が無効、Client ID が Supabase の登録と違う（サーバーログの `[auth/google]` で確認） |

## 同意画面にアプリ名を出したい場合

ブランドの確認が済むまで、Google の画面にはドメインが表示される。アプリ名やロゴを表示するには、Search Console でドメインの所有権を確認し、プライバシーポリシーのページを用意してブランドの確認を申請する。
