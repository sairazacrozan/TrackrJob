<div align="center">

# 💼 TrackrJob

### A Clean, Modern SaaS Job Application Tracker & Career Pipeline Manager

Organize applications across a drag-and-drop Kanban pipeline, manage tailored resume versions in private cloud storage, explore curated engineering roles, and monitor real-time pipeline analytics — all in a distraction-free white SaaS interface.

<p>
  <a href="https://trackr-job.vercel.app/">
    <img src="https://img.shields.io/badge/Live%20Demo-trackr--job.vercel.app-3867E8?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/sairazacrozan/TrackrJob">
    <img src="https://img.shields.io/badge/GitHub-Repository-202938?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-18.3.1-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-6.2.0-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-3.4.17-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Supabase-Auth%20%7C%20DB%20%7C%20Storage-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/%40hello--pangea%2Fdnd-18.0.1-3867E8?style=flat-square" alt="hello-pangea/dnd" />
  <img src="https://img.shields.io/badge/Lucide%20React-Icons-F56565?style=flat-square" alt="Lucide React" />
  <img src="https://img.shields.io/badge/Deployed%20on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
</p>

[Live Deployment](https://trackr-job.vercel.app/) · [System Architecture](#-system-architecture) · [Setup Guide](#-local-installation--setup) · [Database & Storage](#-supabase-database--storage-setup)

</div>

---

## 📖 Project Overview

Job hunting across spreadsheets, scattered bookmarks, and local folders of resume files makes it easy to lose track of where each application stands and which resume version was submitted.

**TrackrJob** solves this by unifying the entire job search workflow into a Linear- and Notion-inspired **white SaaS workspace**:
- **Pipeline Management:** Track every opportunity from initial discovery (`Wishlist`) through `Applied`, `Interviewing`, `Offer`, or `Rejected` with optimistic drag-and-drop updates.
- **Document Control:** Store multiple resume versions (`.pdf`, `.doc`, `.docx`) in a private Supabase Storage bucket, preview PDFs in-app, and link the exact resume used to each job card.
- **Discovery & Insights:** Search curated engineering roles in **Explore Jobs** for one-click pipeline import, and track conversion metrics at a glance with keyboard-first search (`⌘K` / `Ctrl+K`).

---

## 🌐 Live Demo

- **Production URL:** [https://trackr-job.vercel.app/](https://trackr-job.vercel.app/)

> **Note:** Local builds pass (`vite build`), while end-to-end production authentication and password recovery on the Vercel deployment require matching Supabase URL Configuration and Vercel environment variables to be verified against your active Supabase project before full production sign-off.

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Framework** | React `18.3.1` | Component-based UI with hooks and responsive state management |
| **Build Tool** | Vite `6.2.0` | Fast HMR development server and optimized production bundling |
| **Styling** | Tailwind CSS `3.4.17` | White SaaS design system (`#FFFFFF`, `#F7F8FA`, `#3867E8`), Inter typography, custom shadows |
| **Drag & Drop** | `@hello-pangea/dnd` `18.0.1` | Smooth multi-column Kanban card movement |
| **Icons** | `lucide-react` `1.16.0` | Clean, consistent vector iconography |
| **Backend & Auth** | `@supabase/supabase-js` `2.49.1` | Authentication, PostgreSQL persistence, Row Level Security, and private file storage |
| **Hosting** | Vercel | Production hosting with SPA fallback rewrites (`vercel.json`) |

---

## ✨ Key Features (Implemented)

- **Clean White SaaS Interface:** High-clarity light theme inspired by Linear and Notion, featuring a persistent desktop sidebar, mobile navigation drawer, and toast feedback notifications.
- **Interactive 5-Stage Kanban Board:** Drag-and-drop job cards across stages with instant optimistic UI updates and automatic rollback if server sync fails.
- **Curated Job Explorer (`Explore Jobs`):** Browse curated engineering roles (with category filters like `All`, `Remote`, `Frontend`, `Backend`, `Fullstack` and keyword search) and add roles to your `Wishlist` in one click.
- **Dedicated Resume Manager:** Upload, rename, preview, download, delete, and designate a default resume across multiple tailored versions.
- **Resume-to-Application Linking:** Attach a specific uploaded resume (`resume_id`) when creating a job application and preview it directly from the Kanban card.
- **Real-Time Pipeline Analytics:** Live summary metrics for total applications, active progress, interview conversion, and offers received, paired with `⌘K` / `Ctrl+K` quick filtering.
- **Authentication & Password Recovery Flow:** Email/password Sign Up, Sign In, Forgot Password email requests with dynamic origin redirects, and in-app `Set New Password` recovery modal.

---

## 📋 Kanban-Based Application Tracking Workflow

TrackrJob structures your job search into five distinct pipeline columns inside `KanbanBoard.jsx`:

1. **Wishlist** — Saved roles or opportunities imported from **Explore Jobs** (`job_url`, `salary_range`, `location`, `notes`).
2. **Applied** — Submitted applications with recorded application date and attached resume.
3. **Interviewing** — Active interview loops tracked alongside notes and role links.
4. **Offer** — Received offers counted in pipeline success metrics.
5. **Rejected** — Closed applications retained for historical reference.

Each card (`JobCard.jsx`) displays a deterministic pastel company avatar, role title, location, salary range, applied date, expandable notes, external job posting link, optional linked resume preview button, and delete confirmation. Moving cards updates the `applications.status` field in Supabase immediately with rollback protection on network or database errors.

---

## 📄 Resume Management & Association

The **Resumes** workspace (`ResumeManager.jsx` & `ResumePreviewModal.jsx`) provides end-to-end document management backed by Supabase PostgreSQL and private Supabase Storage:

- **Supported Formats & Validation:** Accepts `.pdf`, `.doc`, and `.docx` files up to **5 MB**, validated on both the frontend and Storage bucket configuration.
- **Drag-and-Drop Upload:** Includes duplicate filename awareness, custom display naming, upload progress tracking, and automatic storage rollback if metadata insertion fails.
- **Version Actions:**
  - **In-App PDF Preview:** Renders PDF resumes inside `ResumePreviewModal` via short-lived (300-second) signed URLs.
  - **Download:** Generates secure signed download URLs for PDF, DOC, and DOCX files.
  - **Rename & Delete:** Updates metadata or deletes both the storage object and database record cleanly.
  - **Default Resume:** Marks a primary resume (`is_default`) that auto-selects inside `AddJobModal`.
- **Job Application Linking:** `AddJobModal.jsx` allows selecting any uploaded resume (`resume_id` foreign key on `applications`), displaying a clickable resume badge directly on the corresponding `JobCard`.

---

## 📊 Application Analytics

`MetricsBar.jsx` computes real-time statistics directly from your synced `applications` state:

- **Total Pipeline:** Total tracked opportunities and count currently in progress (`Applied + Interviewing`).
- **Applied:** Total submitted applications and percentage share of your pipeline.
- **Interviews:** Count of applications in `interviewing` along with pipeline-to-interview conversion percentage.
- **Offers Received:** Offer count and overall success rate percentage.
- **Instant Filtering (`⌘K` / `Ctrl+K`):** Keyboard-accessible global search filtering across company name, job title, location, and notes.

---

## 🔐 Authentication & Password Recovery

Authentication (`Auth.jsx`, `UpdatePasswordModal.jsx`, `App.jsx`, `src/lib/supabase.js`) uses Supabase Auth:

- **Sign In & Sign Up:** Email/password authentication with password visibility toggle, validation, and `emailRedirectTo` support for email confirmation.
- **Forgot Password & Recovery Handling:**
  - `getAuthRedirectUrl()` resolves `window.location.origin` in the browser so local development (`http://localhost:5173`) and deployed environments (`https://trackr-job.vercel.app`) generate environment-appropriate recovery links.
  - `initialAuthUrlState` and `consumeEarlyPasswordRecovery()` capture `PASSWORD_RECOVERY` signals, URL hash tokens, and `token_hash` query parameters before URL cleanup to reliably open `UpdatePasswordModal`.
  - Expired or invalid recovery links (`otp_expired`, missing recovery session) display clear error messages and offer a direct **Request New Link** path.
- **Categorized Error Handling:** Distinguishes network/Supabase connectivity failures (`AuthRetryableFetchError`, `5xx`), invalid API configuration (`401`), unconfirmed email (`email_not_confirmed`), rate limits (`429`), and actual invalid credentials (`invalid_credentials`).

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    User["User Browser (Desktop / Mobile)"] --> Vercel["Vercel Hosting (SPA Rewrite via vercel.json)"]
    Vercel --> App["React 18 + Vite App (App.jsx)"]

    subgraph Frontend["Frontend Modules"]
        App --> AuthUI["Auth & Recovery (Auth.jsx / UpdatePasswordModal.jsx)"]
        App --> Metrics["Pipeline Analytics (MetricsBar.jsx)"]
        App --> Kanban["Kanban Board (KanbanBoard.jsx / JobCard.jsx)"]
        App --> Explorer["Explore Jobs (AvailableJobs.jsx)"]
        App --> ResumesUI["Resume Manager (ResumeManager.jsx / ResumePreviewModal.jsx)"]
    end

    Frontend --> Client["Supabase JS Client (src/lib/supabase.js)"]

    subgraph Supabase["Supabase Backend"]
        Client --> SupaAuth["Supabase Auth (Email/Password & Recovery)"]
        Client --> SupaDB["PostgreSQL + RLS (applications & resumes tables)"]
        Client --> SupaStorage["Private Storage Bucket: resumes (Signed URLs)"]
    end
```

---

## 📁 Project Folder Structure

```text
TrackrJob/
├── index.html                        # App shell, Inter font, page metadata
├── package.json                      # Dependencies & Vite scripts
├── postcss.config.js                 # PostCSS configuration
├── tailwind.config.js                # Custom white SaaS colors, typography, shadows
├── vite.config.js                    # Vite config (port 5173, strictPort)
├── vercel.json                       # Vercel SPA rewrite configuration
├── supabase_resume_schema.sql        # Resumes table, applications FK, private bucket & RLS SQL
└── src/
    ├── main.jsx                      # React root entry point
    ├── index.css                     # Tailwind directives & custom scrollbar/utility styles
    ├── App.jsx                       # Auth lifecycle, sidebar/mobile nav, state & view routing
    ├── lib/
    │   └── supabase.js               # Supabase client, config validation & redirect URL helper
    ├── data/
    │   └── availableJobs.js          # Curated tech job openings dataset
    └── components/
        ├── Auth.jsx                  # Sign In, Sign Up & Forgot Password screen
        ├── UpdatePasswordModal.jsx   # Password recovery update modal
        ├── MetricsBar.jsx            # Pipeline analytics cards & Ctrl/Cmd+K search bar
        ├── KanbanBoard.jsx           # 5-column drag-and-drop board (@hello-pangea/dnd)
        ├── JobCard.jsx               # Draggable application card with linked resume preview
        ├── AddJobModal.jsx           # Modal to create applications with resume selection
        ├── AvailableJobs.jsx         # Curated job explorer with filters & 1-click track
        ├── ResumeManager.jsx         # Upload, manage, rename, set default & delete resumes
        ├── ResumePreviewModal.jsx    # Signed URL in-app PDF viewer & file download modal
        └── Toast.jsx                 # Non-blocking status & error toast notifications
```

---

## 💻 Local Installation & Setup

### Prerequisites

- **Node.js** `v18+` and **npm**
- A **Supabase** project (Auth, PostgreSQL, and Storage enabled)

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/sairazacrozan/TrackrJob.git
   cd TrackrJob
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file in the project root (see [Environment Variable Configuration](#-environment-variable-configuration)).

4. **Set up Supabase tables, storage bucket, and RLS policies**
   Run the SQL migration described in [Supabase Database & Storage Setup](#-supabase-database--storage-setup).

5. **Start the development server**
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:5173` (`strictPort: true` in `vite.config.js`).

6. **Build or preview production bundle**
   ```bash
   npm run build
   npm run preview
   ```

---

## ⚙️ Environment Variable Configuration

Create a `.env` file in the root directory (`.env` and `.env.local` are excluded in `.gitignore`):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key

# Optional fallback origin when window.location is unavailable
# VITE_SITE_URL=http://localhost:5173
```

> **Security Warning:** Only use your Supabase **`anon` (public)** key in frontend variables. Never expose your `service_role` key in client code or `.env` files prefixed with `VITE_`. `src/lib/supabase.js` explicitly checks and blocks `service_role` JWTs at runtime.

---

## 🗄️ Supabase Database & Storage Setup

### 1. `applications` Table
Ensure your Supabase `public.applications` table exists with RLS enabled for `auth.uid() = user_id` and includes the core fields used by the frontend:
- `id` (UUID primary key)
- `user_id` (UUID referencing `auth.users(id)`)
- `company_name` (`TEXT`)
- `job_title` (`TEXT`)
- `location` (`TEXT`, nullable)
- `salary_range` (`TEXT`, nullable)
- `status` (`TEXT`: `wishlist`, `applied`, `interviewing`, `offer`, `rejected`)
- `job_url` (`TEXT`, nullable)
- `applied_date` (`DATE` / `TEXT`, nullable)
- `notes` (`TEXT`, nullable)
- `created_at` (`TIMESTAMPTZ`)

### 2. Resumes Schema, Foreign Key & Storage Policies
Open **Supabase Dashboard → SQL Editor → New Query**, paste the contents of [`supabase_resume_schema.sql`](./supabase_resume_schema.sql), and click **Run**.

This migration safely:
- Creates `public.resumes` with `user_id`, `name`, `file_name`, `file_path`, `file_type`, `file_size`, `is_default`, and `created_at`.
- Adds a nullable `resume_id` foreign key (`ON DELETE SET NULL`) to `public.applications`.
- Creates and configures the **private** `resumes` storage bucket (`public = false`, `5 MB` limit, PDF/DOC/DOCX MIME restrictions).
- Enables and applies RLS policies for both `public.resumes` and `storage.objects`.

### 3. Authentication URL Configuration
In **Supabase Dashboard → Authentication → URL Configuration**, configure:
- **Site URL:** `https://trackr-job.vercel.app` (or `http://localhost:5173` for local-only testing)
- **Redirect URLs:**
  - `https://trackr-job.vercel.app`
  - `https://trackr-job.vercel.app/**`
  - `http://localhost:5173`
  - `http://localhost:5173/**`

---

## ▲ Vercel Deployment Instructions

1. Push your repository to GitHub and import it in **Vercel**.
2. Keep the default **Vite** framework preset:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. In **Vercel Project Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL` — Your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` — Your Supabase `anon` public key
   - *(Optional)* Do not set `VITE_SITE_URL` to `localhost`; let `window.location.origin` resolve dynamically per deployment.
4. `vercel.json` is included in the repository to rewrite client routes cleanly to `/index.html`.
5. Redeploy and ensure your Vercel domain is listed in Supabase **Redirect URLs**.

---

## 🛡️ Security & Row Level Security (RLS)

TrackrJob enforces tenant isolation across both PostgreSQL and Supabase Storage:

- **Database RLS (`public.resumes` & `public.applications`):** Authenticated users can `SELECT`, `INSERT`, `UPDATE`, and `DELETE` only rows where `auth.uid() = user_id`.
- **Private Storage Bucket (`resumes`):** Public access is disabled (`public = false`). Files are stored under user-scoped paths (`<user_id>/<timestamp>-<filename>`).
- **Folder-Isolated Storage Policies (`storage.objects`):** `INSERT`, `SELECT`, `UPDATE`, and `DELETE` policies verify `bucket_id = 'resumes'` and match the leading folder segment against `auth.uid()::text`.
- **Signed URL Access:** In-app previews and downloads generate temporary signed URLs (`300` seconds TTL) rather than exposing permanent public links.
- **Frontend Key Guard:** `src/lib/supabase.js` inspects JWT claims and blocks accidental usage of `service_role` keys on the client.

---

## 🚀 Future Enhancements (Planned)

*The following capabilities are planned for upcoming iterations and are not yet implemented:*

- **Edit Existing Applications:** Inline editing modal for updating salary, notes, URL, and linked resume on existing Kanban cards.
- **Timeline & Charts Visualization:** Time-series application activity charts and interview stage funnel analytics.
- **Follow-Up Reminders & Deadlines:** Scheduled reminders for interview prep and recruiter follow-ups.
- **Live Job Board API Integration:** Connecting external job feeds alongside the curated openings dataset.
- **CSV / JSON Export:** One-click export of tracked job applications for offline reporting.

---

## 👨‍💻 Developer

**Saira Zac Rozan**

- GitHub: [@sairazacrozan](https://github.com/sairazacrozan)
- Project Repository: [https://github.com/sairazacrozan/TrackrJob](https://github.com/sairazacrozan/TrackrJob)

---

<div align="center">

**Track smarter. Apply better. Grow faster.**

</div>
