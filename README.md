# ALLERQUAL

A web app for travellers with food allergies or religious dietary restrictions who cannot tell what is in a dish abroad. Point the camera at a menu or dish to check it.

<p align="center">
  <img src="docs/screenshots/allerqual-capture.jpg" alt="撮影画面" width="250">
  <img src="docs/screenshots/allerqual-allergies.jpg" alt="アレルギー選択画面" width="250">
  <img src="docs/screenshots/allerqual-detail.jpg" alt="料理詳細画面" width="250">
</p>

## Table of Contents / สารบัญ / 目次

- [English](#en)
  - [Overview](#en-0)
  - [Tech stack](#en-1)
  - [Related documents](#en-2)
  - [Environment setup](#en-3)
  - [Development flow](#en-4)
- [ภาษาไทย](#th)
  - [ภาพรวม](#th-0)
  - [เทคโนโลยีที่ใช้](#th-1)
  - [เอกสารที่เกี่ยวข้อง](#th-2)
  - [การตั้งค่าสภาพแวดล้อม](#th-3)
  - [ขั้นตอนการพัฒนา](#th-4)
- [日本語](#ja)
  - [概要](#ja-0)
  - [使用技術](#ja-1)
  - [関連ドキュメント](#ja-2)
  - [環境構築手順](#ja-3)
  - [開発フロー](#ja-4)
- [Project details / รายละเอียดโครงการ / プロジェクト詳細](#details)
  - [English](#d-en)
    - [Overview and background](#d-en-0)
    - [Tech stack and reasons](#d-en-1)
    - [Diagrams](#d-en-2)
    - [Challenges and solutions](#d-en-3)
    - [Running locally](#d-en-4)
    - [Future plans](#d-en-5)
  - [ภาษาไทย](#d-th)
    - [ภาพรวมและที่มา](#d-th-0)
    - [เทคโนโลยีและเหตุผลที่เลือก](#d-th-1)
    - [แผนภาพ](#d-th-2)
    - [ปัญหาและการแก้ไข](#d-th-3)
    - [การรันในเครื่อง](#d-th-4)
    - [แผนในอนาคต](#d-th-5)
  - [日本語](#d-ja)
    - [概要・背景](#d-ja-0)
    - [技術スタック・選定理由](#d-ja-1)
    - [構成図](#d-ja-2)
    - [工夫した点・苦労した点](#d-ja-3)
    - [ローカル起動手順](#d-ja-4)
    - [今後の展望](#d-ja-5)
  - [ai with Docker](#docker)

---

<a id="en"></a>

## English

<a id="en-0"></a>

### Overview

ALLERQUAL is a web app that helps travellers with food allergies or religious dietary restrictions check foreign dishes with their camera. It identifies the dish from a photo of a menu or meal and shows its ingredients and allergens. Available in English, Japanese and Thai.

Live site: https://iwdc-1-allerqual.vercel.app/

<a id="en-1"></a>

### Tech stack

#### Backend

- Python 3.12, FastAPI 0.162
- SQLAlchemy 2.1, Supabase (PostgreSQL), ChromaDB 1.5
- Gemini API (google-genai 2.34)

#### Frontend

- Next.js 16.3, React 19.2, TypeScript 5.9
- Tailwind CSS 4.3

#### Development tools

- Git / GitHub, ESLint, Docker
- Figma, Illustrator
- Vercel, Render

<a id="en-2"></a>

### Related documents

- [Google OAuth setup](docs/google-oauth-setup.md) (Japanese)
- [Authentication requirements](docs/requirements-auth.md) (Japanese)
- [Personal settings requirements](docs/requirements-settings.md) (Japanese)
- API reference (Swagger UI, while the AI server is running): http://localhost:8000/docs

<a id="en-3"></a>

### Environment setup

#### Prerequisites

- Node.js 20.9 or later, npm
- Python 3.12 or later
- Git (Docker is optional)
- A Supabase project with the dish data

#### Local setup

1. Clone the repository

   ```bash
   git clone https://github.com/Seigo2058/iWDC-1.git
   cd iWDC-1
   ```

2. Create the environment files

   ```
   # web/.env.local
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   AI_API_ORIGIN=http://localhost:8000

   # ai/.env
   DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME
   GEMINI_API_KEY=
   ```

3. Start the AI server

   ```bash
   cd ai
   python3 -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```

4. Start the web app (in another terminal)

   ```bash
   cd web
   npm install
   npm run dev
   ```

5. Check that it works: open http://localhost:3000, and http://localhost:8000/ should return `API is running`

<a id="en-4"></a>

### Development flow

#### Branch strategy

| Branch | Purpose |
| --- | --- |
| `main` | Production branch |
| `dev/xxx`, `feat/xxx` | New features |
| `fix/xxx` | Bug fixes |
| `backend/xxx` | Backend work |

#### Development cycle

1. Create a working branch from `main`
2. Implement and check locally
3. Run `npm run lint` in `web/`
4. Open a pull request
5. Merge into `main`

---

<a id="th"></a>

## ภาษาไทย

<a id="th-0"></a>

### ภาพรวม

ALLERQUAL เป็นเว็บแอปที่ช่วยให้นักท่องเที่ยวที่แพ้อาหารหรือมีข้อจำกัดด้านอาหารตามหลักศาสนา ตรวจสอบอาหารต่างประเทศได้ด้วยกล้อง แอปจะระบุชื่ออาหารจากภาพเมนูหรืออาหาร แล้วแสดงส่วนผสมและสารก่อภูมิแพ้ รองรับภาษาอังกฤษ ญี่ปุ่น และไทย

เว็บไซต์: https://iwdc-1-allerqual.vercel.app/

<a id="th-1"></a>

### เทคโนโลยีที่ใช้

#### แบ็กเอนด์

- Python 3.12, FastAPI 0.162
- SQLAlchemy 2.1, Supabase (PostgreSQL), ChromaDB 1.5
- Gemini API (google-genai 2.34)

#### ฟรอนต์เอนด์

- Next.js 16.3, React 19.2, TypeScript 5.9
- Tailwind CSS 4.3

#### เครื่องมือพัฒนา

- Git / GitHub, ESLint, Docker
- Figma, Illustrator
- Vercel, Render

<a id="th-2"></a>

### เอกสารที่เกี่ยวข้อง

- [การตั้งค่า Google OAuth](docs/google-oauth-setup.md) (ภาษาญี่ปุ่น)
- [ข้อกำหนดระบบยืนยันตัวตน](docs/requirements-auth.md) (ภาษาญี่ปุ่น)
- [ข้อกำหนดการตั้งค่าส่วนบุคคล](docs/requirements-settings.md) (ภาษาญี่ปุ่น)
- เอกสาร API (Swagger UI ขณะรันเซิร์ฟเวอร์ AI): http://localhost:8000/docs

<a id="th-3"></a>

### การตั้งค่าสภาพแวดล้อม

#### สิ่งที่ต้องมี

- Node.js 20.9 ขึ้นไป, npm
- Python 3.12 ขึ้นไป
- Git (Docker ใช้หรือไม่ก็ได้)
- โปรเจกต์ Supabase ที่มีข้อมูลอาหาร

#### การติดตั้งในเครื่อง

1. โคลนรีพอซิทอรี

   ```bash
   git clone https://github.com/Seigo2058/iWDC-1.git
   cd iWDC-1
   ```

2. สร้างไฟล์ตั้งค่าสภาพแวดล้อม

   ```
   # web/.env.local
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   AI_API_ORIGIN=http://localhost:8000

   # ai/.env
   DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME
   GEMINI_API_KEY=
   ```

3. รันเซิร์ฟเวอร์ AI

   ```bash
   cd ai
   python3 -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```

4. รันเว็บแอป (ในเทอร์มินัลอีกหน้าต่าง)

   ```bash
   cd web
   npm install
   npm run dev
   ```

5. ตรวจสอบการทำงาน: เปิด http://localhost:3000 และ http://localhost:8000/ ต้องแสดง `API is running`

<a id="th-4"></a>

### ขั้นตอนการพัฒนา

#### กลยุทธ์การแตกแบรนช์

| แบรนช์ | การใช้งาน |
| --- | --- |
| `main` | แบรนช์สำหรับใช้งานจริง |
| `dev/xxx`, `feat/xxx` | ฟีเจอร์ใหม่ |
| `fix/xxx` | แก้บั๊ก |
| `backend/xxx` | งานฝั่งแบ็กเอนด์ |

#### วงจรการพัฒนา

1. สร้างแบรนช์ทำงานจาก `main`
2. พัฒนาและตรวจสอบในเครื่อง
3. รัน `npm run lint` ใน `web/`
4. สร้าง Pull Request
5. Merge เข้า `main`

---

<a id="ja"></a>

## 日本語

<a id="ja-0"></a>

### 概要

ALLERQUALは、食物アレルギーや宗教上の食の制限がある旅行者が、海外の料理をカメラで確認できるWebアプリです。メニューや料理の写真から料理名を判別し、食材やアレルゲンを表示します。英語・日本語・タイ語に対応しています。

公開URL: https://iwdc-1-allerqual.vercel.app/

<a id="ja-1"></a>

### 使用技術

#### バックエンド

- Python 3.12, FastAPI 0.162
- SQLAlchemy 2.1, Supabase (PostgreSQL), ChromaDB 1.5
- Gemini API (google-genai 2.34)

#### フロントエンド

- Next.js 16.3, React 19.2, TypeScript 5.9
- Tailwind CSS 4.3

#### 開発ツール

- Git / GitHub, ESLint, Docker
- Figma, Illustrator
- Vercel, Render

<a id="ja-2"></a>

### 関連ドキュメント

- [Google OAuthの設定手順](docs/google-oauth-setup.md)
- [認証の要件定義](docs/requirements-auth.md)
- [パーソナル設定の要件定義](docs/requirements-settings.md)
- API仕様（Swagger UI・AIサーバー起動中）: http://localhost:8000/docs

<a id="ja-3"></a>

### 環境構築手順

#### 前提条件

- Node.js 20.9 以上、npm
- Python 3.12 以上
- Git（Dockerは任意）
- 料理データを登録したSupabaseプロジェクト

#### ローカル開発環境の構築

1. リポジトリをクローン

   ```bash
   git clone https://github.com/Seigo2058/iWDC-1.git
   cd iWDC-1
   ```

2. 環境変数ファイルを作成

   ```
   # web/.env.local
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   AI_API_ORIGIN=http://localhost:8000

   # ai/.env
   DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME
   GEMINI_API_KEY=
   ```

3. AIサーバーを起動

   ```bash
   cd ai
   python3 -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```

4. 別のターミナルでWebアプリを起動

   ```bash
   cd web
   npm install
   npm run dev
   ```

5. 動作確認: http://localhost:3000 を開く。http://localhost:8000/ は `API is running` を返します

<a id="ja-4"></a>

### 開発フロー

#### ブランチ戦略

| ブランチ | 用途 |
| --- | --- |
| `main` | 本番ブランチ |
| `dev/xxx`、`feat/xxx` | 機能開発 |
| `fix/xxx` | 不具合の修正 |
| `backend/xxx` | バックエンドの作業 |

#### 開発サイクル

1. `main` から作業ブランチを作成
2. 実装してローカルで確認
3. `web/` で `npm run lint` を実行
4. プルリクエストを作成
5. `main` にマージ

---

<a id="details"></a>

# Project details / รายละเอียดโครงการ / プロジェクト詳細

<a id="d-en"></a>

## English

A web app for travellers with food allergies or religious dietary restrictions who cannot tell what is in a dish abroad. Point the camera at a menu or dish to check it.

- Demo: https://iwdc-1-allerqual.vercel.app/

<a id="d-en-0"></a>

### Overview and background

- Target: travellers with food allergies or religious dietary restrictions
- Problem: dish names or photos on local-language menus do not show what is inside. We noticed this when explaining our cafeteria menu to students from Thailand
- Main features:
  - Photograph a menu or sign with the in-app camera
  - Select ingredients you cannot eat
  - Identify the dish from the image and read its details
  - English, Japanese and Thai
- Team: 2 designers, 1 engineer, 1 AI engineer (2 weeks, International Collaboration between RMUTT and Hokkaido Information University)
- My role: planning, requirements definition, technology selection, coding

<a id="d-en-1"></a>

### Tech stack and reasons

- Frontend: Next.js (v16.3) — I had used it before, and it can change content based on user information. React 19, TypeScript 5.9, Tailwind CSS 4.3
- Backend: FastAPI (v0.162, Python), Gemini API — dish recognition from images
- Database: Supabase (PostgreSQL) — easy to set up; ChromaDB (v1.5) — search data
- Infrastructure: Vercel — works well with Next.js; Render — runs the AI backend
- Design: Figma, Illustrator

<a id="d-en-2"></a>

### Diagrams

#### System architecture

```mermaid
flowchart LR
  APP["Next.js (Vercel)"]
  AI["FastAPI (Render)"]
  GEM["Gemini API"]
  DB[("Supabase (PostgreSQL)")]
  APP -->|"1. Send photo"| AI
  AI -->|"2. Identify dish name"| GEM
  AI -->|"3. Look up by name"| DB
  DB -->|"4. Dish data"| AI
  AI -->|"5. Show result"| APP
```

#### Database (ER diagram, main columns)

```mermaid
erDiagram
  auth_users ||--|| users : "Google login"
  users ||--o{ user_allergy : has
  users ||--o{ user_nutrition : has
  allergy ||--o{ user_allergy : "allergy_1..30"
  users {
    int user_id PK
    uuid auth_user_id FK
    text diet_style
    timestamptz onboarded_at
  }
  user_allergy {
    int user_id FK
  }
  user_nutrition {
    int user_id FK
  }
  allergy {
    int allergy_id PK
    text allergy_code
  }
  food_items {
    int food_id PK
    string name_en
    string name_th
    string name_jp
    json ingredients
    json allergens
  }
```

<a id="d-en-3"></a>

### Challenges and solutions

- Crop elements and touch gestures were hard to get right → adjusted styles and code with help from AI, and completed the interaction
- Sending photos as captured caused processing errors due to the image format → convert to JPEG under 1 MB at capture time

<a id="d-en-4"></a>

### Running locally

Requirements: Node.js 20.9 or later, npm, Python 3.12 or later

```bash
git clone https://github.com/Seigo2058/iWDC-1.git
cd iWDC-1
```

**web (Next.js)**

Create `web/.env.local`

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
AI_API_ORIGIN=http://localhost:8000
```

```bash
cd web
npm install
npm run dev      # http://localhost:3000
```

**ai (FastAPI)**

Create `ai/.env`

```
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME
GEMINI_API_KEY=
```

```bash
cd ai
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload      # http://localhost:8000/docs
```

A Supabase project with the dish data is required. For Google sign-in, see [docs/google-oauth-setup.md](docs/google-oauth-setup.md) (Japanese).

<a id="d-en-5"></a>

### Future plans

- Add more dishes to the database so that more recognised dishes show details
- Test with travellers and improve usability

---

<a id="d-th"></a>

## ภาษาไทย

เว็บแอปสำหรับนักท่องเที่ยวที่แพ้อาหารหรือมีข้อจำกัดด้านอาหารตามหลักศาสนา และไม่รู้ว่าอาหารต่างประเทศมีส่วนผสมอะไร เพียงใช้กล้องถ่ายเมนูหรืออาหารก็ตรวจสอบได้

- เดโม: https://iwdc-1-allerqual.vercel.app/

<a id="d-th-0"></a>

### ภาพรวมและที่มา

- กลุ่มเป้าหมาย: นักท่องเที่ยวที่แพ้อาหารหรือมีข้อจำกัดด้านอาหารตามหลักศาสนา
- ปัญหา: ชื่อหรือรูปอาหารในเมนูภาษาท้องถิ่นไม่บอกว่ามีอะไรอยู่ในนั้น เราสังเกตเห็นตอนอธิบายเมนูโรงอาหารให้นักศึกษาไทยฟัง
- ฟีเจอร์หลัก:
  - ถ่ายเมนูหรือป้ายด้วยกล้องในแอป
  - เลือกส่วนผสมที่รับประทานไม่ได้
  - ระบุชื่ออาหารจากภาพและแสดงรายละเอียด
  - รองรับภาษาอังกฤษ ญี่ปุ่น และไทย
- ทีม: นักออกแบบ 2 คน วิศวกร 1 คน วิศวกร AI 1 คน (2 สัปดาห์ โครงการความร่วมมือระหว่าง RMUTT และ Hokkaido Information University)
- หน้าที่ของฉัน: วางแผน กำหนดความต้องการ เลือกเทคโนโลยี และเขียนโค้ด

<a id="d-th-1"></a>

### เทคโนโลยีและเหตุผลที่เลือก

- ฟรอนต์เอนด์: Next.js (v16.3) — เคยใช้มาก่อน และเปลี่ยนเนื้อหาตามข้อมูลผู้ใช้ได้ React 19, TypeScript 5.9, Tailwind CSS 4.3
- แบ็กเอนด์: FastAPI (v0.162, Python), Gemini API — ระบุอาหารจากภาพ
- ฐานข้อมูล: Supabase (PostgreSQL) — ตั้งค่าง่าย; ChromaDB (v1.5) — ข้อมูลสำหรับค้นหา
- โครงสร้างพื้นฐาน: Vercel — ทำงานเข้ากับ Next.js ได้ดี; Render — รันแบ็กเอนด์ AI
- ออกแบบ: Figma, Illustrator

<a id="d-th-2"></a>

### แผนภาพ

#### สถาปัตยกรรมระบบ

```mermaid
flowchart LR
  APP["Next.js (Vercel)"]
  AI["FastAPI (Render)"]
  GEM["Gemini API"]
  DB[("Supabase (PostgreSQL)")]
  APP -->|"1. ส่งภาพถ่าย"| AI
  AI -->|"2. ระบุชื่ออาหาร"| GEM
  AI -->|"3. ค้นหาด้วยชื่อ"| DB
  DB -->|"4. ข้อมูลอาหาร"| AI
  AI -->|"5. แสดงผล"| APP
```

#### ฐานข้อมูล (ER diagram เฉพาะคอลัมน์หลัก)

```mermaid
erDiagram
  auth_users ||--|| users : "Google login"
  users ||--o{ user_allergy : has
  users ||--o{ user_nutrition : has
  allergy ||--o{ user_allergy : "allergy_1..30"
  users {
    int user_id PK
    uuid auth_user_id FK
    text diet_style
    timestamptz onboarded_at
  }
  user_allergy {
    int user_id FK
  }
  user_nutrition {
    int user_id FK
  }
  allergy {
    int allergy_id PK
    text allergy_code
  }
  food_items {
    int food_id PK
    string name_en
    string name_th
    string name_jp
    json ingredients
    json allergens
  }
```

<a id="d-th-3"></a>

### ปัญหาและการแก้ไข

- การทำให้กรอบครอบตัดและการสัมผัสหน้าจอทำงานได้ดั่งใจเป็นเรื่องยาก → ปรับสไตล์และโค้ดโดยใช้ AI ช่วยจนสำเร็จ
- การส่งภาพที่ถ่ายโดยตรงทำให้ประมวลผลมีปัญหาจากรูปแบบไฟล์ → แปลงเป็น JPEG ไม่เกิน 1 MB ตั้งแต่ตอนถ่าย

<a id="d-th-4"></a>

### การรันในเครื่อง

สิ่งที่ต้องมี: Node.js 20.9 ขึ้นไป, npm, Python 3.12 ขึ้นไป

```bash
git clone https://github.com/Seigo2058/iWDC-1.git
cd iWDC-1
```

**web (Next.js)**

สร้างไฟล์ `web/.env.local`

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
AI_API_ORIGIN=http://localhost:8000
```

```bash
cd web
npm install
npm run dev      # http://localhost:3000
```

**ai (FastAPI)**

สร้างไฟล์ `ai/.env`

```
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME
GEMINI_API_KEY=
```

```bash
cd ai
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload      # http://localhost:8000/docs
```

ต้องมีโปรเจกต์ Supabase ที่มีข้อมูลอาหาร สำหรับการล็อกอินด้วย Google ดูที่ [docs/google-oauth-setup.md](docs/google-oauth-setup.md) (ภาษาญี่ปุ่น)

<a id="d-th-5"></a>

### แผนในอนาคต

- เพิ่มข้อมูลอาหารในฐานข้อมูล เพื่อให้อาหารที่ระบุได้แสดงรายละเอียดได้มากขึ้น
- ทดสอบกับนักท่องเที่ยวและปรับปรุงการใช้งาน

---

<a id="d-ja"></a>

## 日本語

食物アレルギーや宗教上の食の制限があり、海外の料理に何が入っているかわからず困る旅行者向けのWebアプリです。メニューや料理をカメラで撮るだけで確認できます。

- デモURL: https://iwdc-1-allerqual.vercel.app/

<a id="d-ja-0"></a>

### 概要・背景

- ターゲット: 食物アレルギーや宗教上の食の制限がある旅行者
- 解決する課題: 現地語のメニューは料理の名前や写真だけでは中身がわからない。タイの学生に食堂のメニューを説明した経験から気づきました
- 主な機能:
  - アプリ内のカメラでメニュー表や看板を撮影
  - 食べられない食材の選択
  - 画像から料理名を判別し、詳細を表示
  - 英語・日本語・タイ語に対応
- 開発体制: デザイナー×2、エンジニア×1、AI開発エンジニア×1（2週間、RMUTTと北海道情報大学の「国際コラボレーション」）
- 私の担当: 企画・要件定義・技術選定・コーディング

<a id="d-ja-1"></a>

### 技術スタック・選定理由

- フロントエンド: Next.js (v16.3) — 使用経験があり、ユーザーの情報をもとに内容を動的に変えられるため。React 19、TypeScript 5.9、Tailwind CSS 4.3
- バックエンド: FastAPI (v0.162、Python)、Gemini API — 画像からの料理判別
- DB: Supabase（PostgreSQL）— 環境構築が容易なため。ChromaDB (v1.5) — 検索用データ
- インフラ: Vercel — Next.jsとの親和性が高いため。Render — AI側の実行
- デザイン: Figma、Illustrator

<a id="d-ja-2"></a>

### 構成図

#### システム構成

```mermaid
flowchart LR
  APP["Next.js (Vercel)"]
  AI["FastAPI (Render)"]
  GEM["Gemini API"]
  DB[("Supabase (PostgreSQL)")]
  APP -->|"1. 写真を送信"| AI
  AI -->|"2. 料理名を判別"| GEM
  AI -->|"3. 料理名で照合"| DB
  DB -->|"4. 料理データを返す"| AI
  AI -->|"5. 結果を表示"| APP
```

#### データベース（ER図・主なカラム）

```mermaid
erDiagram
  auth_users ||--|| users : "Google login"
  users ||--o{ user_allergy : has
  users ||--o{ user_nutrition : has
  allergy ||--o{ user_allergy : "allergy_1..30"
  users {
    int user_id PK
    uuid auth_user_id FK
    text diet_style
    timestamptz onboarded_at
  }
  user_allergy {
    int user_id FK
  }
  user_nutrition {
    int user_id FK
  }
  allergy {
    int allergy_id PK
    text allergy_code
  }
  food_items {
    int food_id PK
    string name_en
    string name_th
    string name_jp
    json ingredients
    json allergens
  }
```

<a id="d-ja-3"></a>

### 工夫した点・苦労した点

- 切り抜きの要素の挙動とタッチ操作が納得のいく形にならない → AIを活用しつつ、スタイルとプログラムを調整して完成
- 撮影画像をそのまま送ると、フォーマットが原因で処理に問題が発生 → 撮影時にJPEG形式・1MB以内へ変換してから送信

<a id="d-ja-4"></a>

### ローカル起動手順

必要なもの: Node.js 20.9 以上、npm、Python 3.12 以上

```bash
git clone https://github.com/Seigo2058/iWDC-1.git
cd iWDC-1
```

**web (Next.js)**

作成するファイル: `web/.env.local`

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
AI_API_ORIGIN=http://localhost:8000
```

```bash
cd web
npm install
npm run dev      # http://localhost:3000
```

**ai (FastAPI)**

作成するファイル: `ai/.env`

```
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME
GEMINI_API_KEY=
```

```bash
cd ai
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload      # http://localhost:8000/docs
```

料理データを登録したSupabaseプロジェクトが必要です。Googleログインの設定は [docs/google-oauth-setup.md](docs/google-oauth-setup.md) を参照してください。

<a id="d-ja-5"></a>

### 今後の展望

- 料理データを増やし、判別した料理の詳細を表示できる範囲を広げる
- 旅行者に使ってもらい、使いやすさを改善する

---

<a id="docker"></a>

## ai with Docker

To run it with Docker:

```bash
cd ai
docker build -t iwdc-ai .
docker run --rm -p 8000:8000 --env-file .env iwdc-ai
```

`GET /` is a quick connectivity check.
