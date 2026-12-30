# ALLERQUAL

<p align="center"><img src="https://raw.githubusercontent.com/Seigo2058/portfolio/main/src/assets/works/thumbs/allerqual-card.webp" alt="ALLERQUAL" width="640"></p>

**https://iwdc-1-allerqual.vercel.app/**

## Table of Contents / สารบัญ / 目次

- [English](#en)
  - [Overview](#en-0)
  - [Background](#en-1)
  - [Features](#en-2)
  - [Tech stack](#en-3)
  - [Architecture](#en-4)
  - [Challenges and solutions](#en-5)
  - [Timeline](#en-6)
  - [Setup](#en-7)
- [ภาษาไทย](#th)
  - [ภาพรวม](#th-0)
  - [ที่มาและปัญหา](#th-1)
  - [ฟีเจอร์หลัก](#th-2)
  - [เทคโนโลยีที่ใช้](#th-3)
  - [สถาปัตยกรรมระบบ](#th-4)
  - [ปัญหาและการแก้ไข](#th-5)
  - [ไทม์ไลน์](#th-6)
  - [การติดตั้ง](#th-7)
- [日本語](#ja)
  - [概要](#ja-0)
  - [制作背景・課題](#ja-1)
  - [主な機能](#ja-2)
  - [使用技術](#ja-3)
  - [構成図と技術選定の理由](#ja-4)
  - [課題と解決方法](#ja-5)
  - [制作時期・更新履歴](#ja-6)
  - [セットアップ](#ja-7)
- [Developer reference](#dev)

---

<a id="en"></a>

## English

ALLERQUAL is a web app that lets travellers with food allergies or religious dietary restrictions check foreign dishes with their camera. We built it in the International Collaboration between Rajamangala University of Technology Thanyaburi (RMUTT, Thailand) and Hokkaido Information University (Japan).

Live site: https://iwdc-1-allerqual.vercel.app/

<a id="en-0"></a>

### Overview

| Item | Detail |
| --- | --- |
| Duration | 2 weeks |
| Team | 2 designers, 1 engineer, 1 AI engineer |
| My role | Planning, requirements definition, technology selection, coding |

<a id="en-1"></a>

### Background

The theme was tourism. When students from Thailand visited our university, the cafeteria menu showed only Japanese text and sample photos, so we had to explain the ingredients to them. That made us realise that abroad, a dish name or photo often does not tell you what is in it. We used the Design Thinking process (empathize, define, ideate, design, prototype) to shape the app.

<a id="en-2"></a>

### Features

- **Capture:** photograph a menu or sign written in the local language with the in-app camera
- **Allergy selection:** choose the ingredients you cannot eat because of allergies or religion
- **Dish details:** the dish name is identified from the image, and you can read its details
- **Languages:** English, Japanese and Thai

<a id="en-3"></a>

### Tech stack

| Item | Detail |
| --- | --- |
| App | TypeScript, React, Next.js, Tailwind CSS |
| AI | Python, FastAPI, Gemini API |
| Database | Supabase, ChromaDB |
| Infrastructure | Vercel, Render |
| Design | Figma, Illustrator |

<a id="en-4"></a>

### Architecture

We needed content that changes with user information, a database for dish data, and a language that is easy to build a web app with in a short time. We chose Next.js, which I had used before; Supabase, which makes PostgreSQL easy to set up; and Vercel, which works well with Next.js.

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

<a id="en-5"></a>

### Challenges and solutions

**Cropping interaction**  
The behaviour of the crop elements and touch gestures was hard to get right. We finished it by adjusting styles and code, with help from AI.

**Sending images**  
Sending captured photos as they were caused processing errors because of the image format. We now convert them to JPEG under 1 MB at capture time.


<a id="en-6"></a>

### Timeline

| Item | Detail |
| --- | --- |
| Aug 19 – 29, 2026 | Workshop, first half (Hokkaido) |
| Sep 6 – 16, 2026 | Workshop, second half (Thailand) |
| Oct – Dec 2026 | Added login and My Page, revised UI/UX |

<a id="en-7"></a>

### Setup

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

---

<a id="th"></a>

## ภาษาไทย

ALLERQUAL เป็นเว็บแอปที่ช่วยให้นักท่องเที่ยวที่แพ้อาหารหรือมีข้อจำกัดด้านอาหารตามหลักศาสนา ตรวจสอบอาหารต่างประเทศได้ด้วยกล้อง พัฒนาขึ้นในโครงการความร่วมมือระหว่างประเทศ ระหว่างมหาวิทยาลัยเทคโนโลยีราชมงคลธัญบุรี (RMUTT) และ Hokkaido Information University ประเทศญี่ปุ่น

เว็บไซต์: https://iwdc-1-allerqual.vercel.app/

<a id="th-0"></a>

### ภาพรวม

| รายการ | รายละเอียด |
| --- | --- |
| ระยะเวลาพัฒนา | 2 สัปดาห์ |
| ทีม | นักออกแบบ 2 คน วิศวกร 1 คน วิศวกร AI 1 คน |
| หน้าที่ของฉัน | วางแผน กำหนดความต้องการ เลือกเทคโนโลยี และเขียนโค้ด |

<a id="th-1"></a>

### ที่มาและปัญหา

หัวข้อของเวิร์กช็อปคือ "การท่องเที่ยว" เมื่อนักศึกษาไทยมาที่มหาวิทยาลัยของเรา เมนูในโรงอาหารมีเพียงภาษาญี่ปุ่นและรูปตัวอย่างอาหาร เราจึงต้องอธิบายส่วนผสมให้ฟัง ทำให้เราตระหนักว่าในต่างประเทศ ชื่อหรือรูปอาหารอย่างเดียวมักไม่บอกว่ามีอะไรอยู่ในนั้น เราใช้กระบวนการ Design Thinking (ทำความเข้าใจผู้ใช้ นิยามปัญหา ระดมความคิด ออกแบบ สร้างต้นแบบ) ในการพัฒนา

<a id="th-2"></a>

### ฟีเจอร์หลัก

- **ถ่ายภาพ:** ถ่ายเมนูหรือป้ายภาษาท้องถิ่นด้วยกล้องในแอป
- **เลือกการแพ้อาหาร:** เลือกส่วนผสมที่รับประทานไม่ได้จากการแพ้หรือเหตุผลทางศาสนา
- **รายละเอียดอาหาร:** ระบุชื่ออาหารจากภาพ แล้วแสดงรายละเอียด
- **ภาษา:** อังกฤษ ญี่ปุ่น และไทย

<a id="th-3"></a>

### เทคโนโลยีที่ใช้

| รายการ | รายละเอียด |
| --- | --- |
| แอป | TypeScript, React, Next.js, Tailwind CSS |
| AI | Python, FastAPI, Gemini API |
| ฐานข้อมูล | Supabase, ChromaDB |
| โครงสร้างพื้นฐาน | Vercel, Render |
| ออกแบบ | Figma, Illustrator |

<a id="th-4"></a>

### สถาปัตยกรรมระบบ

ข้อกำหนดหลักคือ เนื้อหาต้องเปลี่ยนตามข้อมูลผู้ใช้ ต้องมีฐานข้อมูลเก็บข้อมูลอาหาร และต้องพัฒนาเว็บแอปได้ง่ายในเวลาสั้น เราจึงเลือก Next.js ที่เคยใช้มาก่อน เลือก Supabase ที่ตั้งค่า PostgreSQL ได้ง่าย และ Vercel ที่ทำงานเข้ากับ Next.js ได้ดี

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

<a id="th-5"></a>

### ปัญหาและการแก้ไข

**การครอบตัดภาพ**  
การทำให้กรอบครอบตัดและการสัมผัสหน้าจอทำงานได้ดั่งใจเป็นเรื่องยาก เราปรับสไตล์และโค้ดอย่างละเอียดโดยใช้ AI ช่วยจนสำเร็จ

**การส่งข้อมูลภาพ**  
การส่งภาพที่ถ่ายโดยตรงทำให้ระบบประมวลผลมีปัญหาจากรูปแบบไฟล์ เราจึงแปลงเป็น JPEG ขนาดไม่เกิน 1 MB ตั้งแต่ตอนถ่าย


<a id="th-6"></a>

### ไทม์ไลน์

| รายการ | รายละเอียด |
| --- | --- |
| 19 – 29 ส.ค. 2026 | เวิร์กช็อปช่วงแรก (ฮอกไกโด) |
| 6 – 16 ก.ย. 2026 | เวิร์กช็อปช่วงหลัง (ประเทศไทย) |
| ต.ค. – ธ.ค. 2026 | เพิ่มระบบล็อกอินและหน้า My Page ปรับปรุง UI/UX |

<a id="th-7"></a>

### การติดตั้ง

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

---

<a id="ja"></a>

## 日本語

ALLERQUALは、食物アレルギーや宗教上の食の制限がある人が、海外の料理をカメラで簡単に確認できるWebアプリです。タイの大学(RMUTT)と北海道情報大学の「国際コラボレーション」に参加し、制作しました。

公開URL: https://iwdc-1-allerqual.vercel.app/

<a id="ja-0"></a>

### 概要

| 項目 | 内容 |
| --- | --- |
| 制作期間 | 2週間 |
| 開発人数 | デザイナー×2、エンジニア×1、AI開発エンジニア×1 |
| 私の担当 | 企画・要件定義・技術選定・コーディング |

<a id="ja-1"></a>

### 制作背景・課題

ワークショップのテーマは「ツーリズム」でした。北海道情報大学にタイの学生が訪れた際、食堂のメニューは日本語と料理のサンプル写真だけで、私たちが料理の内容を説明していました。そこで、外国では料理の名前や写真だけでは何が入っているのかわからないことが多いと気づきました。デザインシンキング（共感・定義・アイデア出し・設計・試作）の流れで開発を進めました。

<a id="ja-2"></a>

### 主な機能

- **撮影画面:** 現地の言語で書かれたメニュー表や看板を、アプリ内のカメラで撮影します
- **アレルギー選択画面:** アレルギーや宗教上の理由で食べられない食材を選択できます
- **料理詳細画面:** 画像から料理名を判別し、料理の詳細を閲覧できます
- **対応言語:** 英語・日本語・タイ語

<a id="ja-3"></a>

### 使用技術

| 項目 | 内容 |
| --- | --- |
| アプリ側 | TypeScript、React、Next.js、Tailwind CSS |
| AI側 | Python、FastAPI、Gemini API |
| DB | Supabase、ChromaDB |
| インフラ | Vercel、Render |
| デザイン | Figma、Illustrator |

<a id="ja-4"></a>

### 構成図と技術選定の理由

主な要件は、ユーザーの情報をもとに内容を動的に変えられること、料理の情報を保存するデータベースがあること、短期間でWebアプリを作れることの3点でした。以前に使った経験のあるNext.js、PostgreSQLの環境構築が容易なSupabase、Next.jsとの親和性が高いVercelを採用しました。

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

<a id="ja-5"></a>

### 課題と解決方法

**切り抜きの操作感**  
切り抜く際の要素の挙動とタッチ操作が、なかなか納得のいく形になりませんでした。AIを活用しつつ、細かいスタイルの変更とプログラムの調整で完成させました。

**データの送信**  
撮影した画像をそのまま送信すると、画像のフォーマットが原因で処理に問題が発生しました。撮影時にJPEG形式かつ1MB以内に変換してから送信するようにしました。


<a id="ja-6"></a>

### 制作時期・更新履歴

| 項目 | 内容 |
| --- | --- |
| 2026年8月19日〜8月29日 | ワークショップ前半（北海道） |
| 2026年9月6日〜9月16日 | ワークショップ後半（タイ） |
| 2026年10月〜12月 | ログイン機能の実装とマイページの追加、UI・UXデザインの修正 |

<a id="ja-7"></a>

### セットアップ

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

---

<a id="dev"></a>

## Developer reference

### Directory structure

```
iWDC-1/
├── web/                    ← Next.js
│   ├── app/                # App Router
│   ├── components/         # Shared UI components
│   ├── public/
│   ├── package.json
│   └── ...
├── ai/                     ← FastAPI
│   ├── app/
│   │   ├── main.py         # FastAPI entry point
│   │   ├── config.py       # Settings loaded from environment variables
│   │   ├── routers/        # Endpoints
│   │   ├── services/       # OCR, embedding and RAG logic
│   │   ├── db/             # PostgreSQL and ChromaDB connections
│   │   └── schemas/        # Request / response models
│   ├── requirements.txt
│   └── Dockerfile
├── docs/
└── README.md
```

### web commands

| Command         | Description                                            |
| --------------- | ------------------------------------------------------ |
| `npm run dev`   | Start the development server                            |
| `npm run build` | Create a production build                               |
| `npm run start` | Serve the production build (run `npm run build` first)  |
| `npm run lint`  | Check the code with ESLint                              |

### ai with Docker

To run it with Docker:

```bash
cd ai
docker build -t iwdc-ai .
docker run --rm -p 8000:8000 --env-file .env iwdc-ai
```

`GET /` is a quick connectivity check.

### Troubleshooting

- **Port 3000 is already in use**: specify another port, e.g. `npm run dev -- -p 3001`.
- **Dependency installation fails**: try a clean install with `rm -rf node_modules && npm install`.
- **Stale build output**: remove the build cache with `rm -rf .next` and run the command again.
