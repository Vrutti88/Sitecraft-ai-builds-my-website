# AI Builds My Website (Sitecraft)

A Laravel REST API + React + Tailwind CSS + MySQL application that turns whatever a small business owner already has (business name, city, social links, Google Business link, PDFs, price lists, and photos) into a verified, editable, ready-to-publish website.

## Core Principles

- **Accept Any Mix of Inputs:** Works whether the user provides only a PDF menu, only a business name + city, or a combination of links, notes, and photos.
- **Golden Rule — Never Invent Facts:** Every generated claim traces back to a parsed source or an explicit owner confirmation. Missing phone numbers, hours, or prices are asked for—never hallucinated.
- **Edge-Case Handling:**
  - **Duplicate business names:** Surfaces candidate matches during verification so the owner picks the exact business (or opts to use only uploaded files).
  - **Conflicting sources:** Detects disagreements (e.g., two different phone numbers across a PDF and web search) and lets the owner pick or override.
  - **Scraping-blocked social sites:** Detects Instagram/Facebook/LinkedIn login walls and HTTP 403/429 responses gracefully, keeps the outbound social link, and offers an inline paste fallback.

## Tech Stack

- **Backend:** Laravel 13 (PHP 8.6) REST API + SSR public site rendering (`/site/{slug}`)
- **Database:** MySQL (normalized tables: `projects`, `project_sources`, `project_assets`, `project_facts`, `project_clarifications`, `website_sections`)
- **Frontend:** React + Vite + Tailwind CSS
- **AI:** Google Gemini (`gemini-3.5-flash-lite`) with Google Search Grounding + Multimodal Vision (for photos and price-list images)
- **PDF Extraction:** `smalot/pdfparser`

## Project Structure

```text
ai-builds-my-website/
├── backend/                  # Laravel REST API, MySQL migrations, Services, & /site/{slug} renderer
│   ├── app/Http/Controllers/
│   ├── app/Models/
│   ├── app/Services/         # IngestionService, GeminiService, WebsiteBuilderService
│   ├── database/migrations/
│   ├── resources/views/site/ # Public published site template
│   └── .env.example
├── frontend/                 # React + Vite + Tailwind CSS studio UI
│   └── src/components/       # IntakeForm, VerificationGate, StudioEditor, SitePreviewFrame
├── DECISIONS.md
└── README.md
```

## Local Setup

### 1. Prerequisites
- PHP 8.2+, Composer
- Node.js 18+, npm
- MySQL 8.0+
- A Gemini API key from Google AI Studio (`https://aistudio.google.com/apikey`)

### 2. Configure Database & Backend

```bash
cd backend
cp .env.example .env
composer install
php artisan key:generate
php artisan storage:link
```

Create the MySQL database and update `backend/.env`:

```sql
CREATE DATABASE ai_builds_website CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Set your credentials in `backend/.env`:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=ai_builds_website
DB_USERNAME=root
DB_PASSWORD=your_mysql_password

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Run migrations and start the Laravel API server:

```bash
php artisan migrate
php artisan serve
```

### 3. Start the React Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173`. Vite proxies `/api`, `/storage`, and `/site` directly to Laravel at `http://127.0.0.1:8000`.

## Running Tests

```bash
cd backend
php artisan test
```
