# Panduan Penggunaan MintaAI (User Guide)

> **Build with context.**  
> Panduan praktis langkah demi langkah untuk menjalankan, mengonfigurasi, dan memakai **MintaAI** sebagai control plane lokal dalam pengembangan software berbasis AI (terutama bersama **Zed** dan **Obsidian**).

---

## Daftar Isi

1. [Apa Itu MintaAI & Alur Kerja Intinya](#1-apa-itu-mintaai--alur-kerja-intinya)
2. [Prasyarat & Instalasi](#2-prasyarat--instalasi)
3. [Langkah 1 — Konfigurasi AI Provider (`/settings`)](#3-langkah-1--konfigurasi-ai-provider-settings)
4. [Langkah 2 — Membuat & Mengelola Proyek (`/projects`)](#4-langkah-2--membuat--mengelola-proyek-projects)
5. [Langkah 3 — Merencanakan Proyek dengan AI Planner Studio (`/planner`)](#5-langkah-3--merencanakan-proyek-dengan-ai-planner-studio-planner)
6. [Langkah 4 — Mengelola Specs, UI/UX, Tasks DAG, Knowledge & Memory](#6-langkah-4--mengelola-specs-uiux-tasks-dag-knowledge--memory)
7. [Langkah 5 — Menghubungkan Zed & Coding Agent (MCP, `AGENTS.md`, Skills)](#7-langkah-5--menghubungkan-zed--coding-agent-mcp-agentsmd-skills)
8. [Backup Database, Restore & Export Data](#8-backup-database-restore--export-data)
9. [Navigasi Cepat & Keyboard Shortcuts](#9-navigasi-cepat--keyboard-shortcuts)
10. [Referensi Headless CLI (`npx pnpm cli`)](#10-referensi-headless-cli-npx-pnpm-cli)
11. [Keamanan Lokal & Troubleshooting](#11-keamanan-lokal--troubleshooting)

---

## 1. Apa Itu MintaAI & Alur Kerja Intinya

MintaAI adalah **control plane lokal** (berjalan di `http://127.0.0.1:3000`, database SQLite lokal + file Markdown Obsidian) yang menjaga seluruh konteks pengembangan proyek Anda agar tidak tercerai-berai di riwayat chat AI.

Peran tiap komponen di ekosistem Anda:

| Komponen               | Fungsi Utama                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **MintaAI**            | Pusat kendali spesifikasi, roadmap, task DAG, memory, workflow, checkpoint, dan bukti verifikasi.                      |
| **Obsidian Vault**     | Penyimpanan catatan Markdown/YAML yang bisa dibuka bebas dan diindeks otomatis oleh MintaAI via SQLite FTS5.           |
| **Zed / Coding Agent** | Eksekutor kode yang terhubung langsung ke MintaAI lewat **MCP Server** (24 tools), file `AGENTS.md`, dan Agent Skills. |
| **Git**                | Sumber kebenaran riwayat kode (dideteksi otomatis oleh MintaAI tanpa shell injection).                                 |

Alur kerja harian yang disarankan:

1. **Setup sekali:** Jalankan server MintaAI, daftarkan AI Provider di `/settings`, dan hubungkan MCP ke Zed.
2. **Mulai proyek:** Buat proyek di `/projects`, lalu lakukan sesi **Grill-Me Discovery** di `/planner` untuk menghasilkan paket spesifikasi (`PRD`, `Requirements`, `Architecture`, `UI/UX`, `Tech Spec`, `Roadmap`).
3. **Bootstrap workspace:** Klik **Approve & Save** (otomatis membuat/sinkron Obsidian Vault & Project Memory), lalu gunakan **Workspace Bootstrapper** untuk langsung membuat milestone, daftar task DAG, dan workflow awal.
4. **Eksekusi di Zed:** Export `AGENTS.md` ke folder proyek, buka proyek di Zed, lalu suruh coding agent mengambil konteks & task lewat MCP MintaAI.
5. **Tutup sesi dengan rapi:** Catat evidence pengujian, Git checkpoint, dan handover packet agar sesi berikutnya tidak mengulang dari nol.

---

## 2. Prasyarat & Instalasi

### Prasyarat

- **Node.js** `>= 22.0.0` (sesuai `.nvmrc` = `22` dan `package.json`)
- **pnpm** `12.x` (di Windows/Git Bash cukup jalankan lewat `npx pnpm ...` tanpa perlu install global)
- **Git** (opsional, untuk deteksi branch/commit otomatis)
- **Zed** atau coding agent lain yang mendukung **MCP** (opsional, untuk orkestrasi coding agent)
- **AI Provider** (lokal seperti Ollama / LM Studio, atau cloud seperti OpenRouter / OpenAI / Google Gemini OpenAI-compatible)

### Instalasi & Menjalankan Server

Jalankan perintah berikut dari root folder `MintaAI`:

```bash
# 1. Install semua dependency monorepo
npx pnpm install

# 2. (Opsional) Salin konfigurasi environment contoh jika ingin mengubah path DB atau URL CLI
cp .env.example .env

# 3. Jalankan server lokal (hanya listen di localhost: http://127.0.0.1:3000)
npx pnpm dev
```

Setelah server aktif, buka browser ke:

```text
http://127.0.0.1:3000
```

> **Catatan:** Selama Anda ingin memakai UI web, Headless CLI, atau MCP Server di Zed, biarkan terminal `npx pnpm dev` tetap berjalan. Untuk mode produksi, jalankan `npx pnpm build` lalu `npx pnpm --filter @mintaai/web start`.
>
> **Environment Variable Utama:**
>
> - `MINTAAI_DB_PATH` — Lokasi file database SQLite (default: `./data/mintaai.db`).
> - `MINTAAI_URL` — URL target untuk Headless CLI `npx pnpm cli` (default: `http://127.0.0.1:3000`).

### Perintah Verifikasi Kualitas (Opsional)

```bash
npx pnpm lint       # Cek ESLint
npx pnpm typecheck  # Cek TypeScript di semua 4 paket monorepo
npx pnpm test       # Jalankan test suite Vitest
npx pnpm build      # Build produksi Next.js
npx pnpm smoke      # Smoke test E2E (butuh server aktif di 127.0.0.1:3000)
```

---

## 3. Langkah 1 — Konfigurasi AI Provider (`/settings`)

AI Planner Studio membutuhkan minimal satu provider aktif yang kompatibel dengan OpenAI API.

1. Buka menu **Settings** (`/settings`) atau tekan shortcut `G` lalu `S`.
2. Di bagian **AI Providers**, klik **Add Provider** atau pilih salah satu dari **5 preset cepat**:
   - **Ollama (Local):** Base URL `http://127.0.0.1:11434/v1` (API Key opsional / boleh dikosongkan).
   - **LM Studio (Local):** Base URL `http://127.0.0.1:1234/v1` (API Key opsional).
   - **OpenRouter:** Base URL `https://openrouter.ai/api/v1`.
   - **OpenAI:** Base URL `https://api.openai.com/v1`.
   - **Gemini (Compat):** Base URL `https://generativelanguage.googleapis.com/v1beta/openai`.
   - **Custom (`openai_compatible`):** Untuk router lokal atau gateway OpenAI-compatible lainnya (misal BakpaoToba atau proxy internal).
3. Klik **Test Connection** untuk memastikan endpoint merespons dengan benar (`ok`).
4. Tandai provider sebagai **Default** atau aktifkan/nonaktifkan lewat toggle tanpa menghapus konfigurasi.

> **Keamanan:** API Key disamarkan (redacted) di seluruh respons UI, log aktivitas, dan JSON snapshot export. MintaAI juga otomatis memblokir URL metadata cloud (seperti `169.254.169.254`, IPv6 link-local/IMDS) demi mencegah SSRF.

---

## 4. Langkah 2 — Membuat & Mengelola Proyek (`/projects`)

1. Buka halaman **Projects** (`/projects`) atau tekan `G` lalu `P`.
2. Klik **New Project** (atau lewat `Ctrl+K` → _New Project_).
3. Isi detail proyek:
   - **Nama Proyek:** Nama aplikasi/proyek Anda (slug kustom dibuat otomatis, atau bisa diubah lewat _Opsi lanjutan_).
   - **Ide Proyek / Ringkasan Singkat (opsional):** Jelaskan singkat aplikasi yang ingin dibuat.
   - **Folder Proyek Lokal (opsional):** Ketik path folder lokal proyek Anda **atau** klik tombol **Browse / Pick Folder** untuk memilih direktori langsung dari komputer tanpa mengetik manual.
4. Pilih salah satu dari 2 aksi di bagian bawah form:
   - **Buat & Langsung Rencanakan dengan AI (1 langkah):** Menyimpan proyek lalu otomatis membuka **AI Planner** — dan jika Anda sudah mengisi _Ide Proyek_, AI Planner langsung memulai sesi wawancara Round 1 dari ide tersebut tanpa perlu mengetik ulang.
   - **Buat Proyek Saja:** Menyimpan proyek ke daftar tanpa langsung pindah ke AI Planner (cocok jika Anda hanya ingin mendaftarkan repositori lokal terlebih dahulu).
5. Jika folder proyek memiliki repositori `.git`, MintaAI otomatis mendeteksi branch aktif dan status Git-nya.

### Mengarsipkan vs Menghapus Permanen Proyek

Di halaman detail proyek atau daftar proyek tersedia dua opsi pengelolaan siklus hidup:

- **Archive Project:** Menyembunyikan proyek dari daftar aktif sambil menyimpan seluruh riwayat di database (masih bisa ditampilkan dengan filter arsip).
- **Delete Permanently:** Menghapus seluruh data proyek (specs, tasks, memory, sessions, evidence, workflow) dari database SQLite MintaAI secara permanen. **File kode dan folder Obsidian Vault di disk komputer Anda TIDAK pernah ikut terhapus.**

---

## 5. Langkah 3 — Merencanakan Proyek dengan AI Planner Studio (`/planner`)

Halaman **Planner & Chat** (`/planner`, shortcut `G` lalu `L`) adalah tempat mengubah ide mentah menjadi spesifikasi teknis yang rapi dan siap dikerjakan coding agent.

### Alur Grill-Me Discovery sampai Workspace Siap Pakai

1. **Pilih Proyek & Mode:** Pilih proyek target dan AI Provider di header Planner.
2. **Mulai Sesi Grill-Me:** Jelaskan ide fitur atau produk Anda. AI akan mengajukan pertanyaan terstruktur bertahap (multi-round discovery) untuk menggali batasan teknis, alur pengguna, edge cases, dan prioritas sebelum menulis spesifikasi.
3. **Generate Multi-File Spec Bundle:** Setelah diskusi cukup matang, minta AI menghasilkan paket spesifikasi lengkap. Planner dapat membuat sekaligus hingga 6 dokumen terkoordinasi:
   - `PRD` (Product Requirements Document)
   - `Requirements` (Kebutuhan fungsional & non-fungsional)
   - `Architecture` (Arsitektur sistem & data)
   - `UI/UX` (Alur layar, komponen, dan panduan desain)
   - `Tech Spec` (Detail implementasi teknis)
   - `Roadmap` (Tahapan milestone pengiriman)
4. **Revisi Secara Percakapan:** Jika ada bagian spesifikasi yang perlu diubah, cukup tulis permintaan revisi di chat—bundle spesifikasi akan diperbarui tanpa harus mengulang dari awal.
5. **Batalkan Permintaan (Cancel + Prompt Rollback):** Jika AI sedang memproses jawaban yang terlalu lama atau arahnya salah, klik **Cancel**. Request dibatalkan penuh sampai server (`HTTP 499`), tanpa menulis data setengah jadi ke database, dan prompt terakhir Anda otomatis dikembalikan ke kotak input untuk diedit.
6. **Approve & Setup Workspace (1-Klik):** Saat paket spesifikasi sudah sesuai, klik **Approve & Setup Workspace** (opsi detail seperti folder vault dan target export bisa dibuka kapan saja lewat tombol _Pengaturan lanjutan_):
   - Seluruh dokumen disimpan sebagai spesifikasi berversi di proyek dan disinkronkan ke Obsidian Vault (otomatis dibuat jika belum ada/terhapus) + `docs/mintaai/` (jika folder workspace terhubung).
   - Keputusan Grill-Me otomatis disimpan ke **Project Memory**.
   - **Auto-Bootstrap Workspace** langsung membuatkan Milestones & DAG Tasks (`tasks`), Architecture Decision Records (`adrs`), Memory inti (`memory`), Workflow Run awal (`workflow`), dan Checklist Verifikasi (`evidence_checklist`).
   - **`AGENTS.md` otomatis di-export** ke root folder workspace Anda sehingga proyek langsung siap dibuka dan dikerjakan di Zed.
   - Jika suatu saat Anda mengubah spesifikasi atau membuat proyek manual tanpa Planner, tombol sekunder **Refresh ... from Specs** (atau CTA **Generate ... with AI** saat halaman masih kosong) tetap tersedia di halaman Tasks, Decisions, Workflow, Memory, dan Evidence.

> **Diskusi Bebas (Opsional):** Di kanan atas halaman `/planner`, tersedia tab sekunder **Diskusi Bebas** untuk percakapan bebas tersimpan per thread (filter _Proyek ini_ / _Semua_, mendukung 7 mode: `plan`, `brainstorm`, `requirements`, `architecture`, `research`, `review`, `general`) tanpa mengubah dokumen spesifikasi proyek.

---

## 6. Langkah 4 — Mengelola Specs, UI/UX, Tasks DAG, Knowledge & Memory

Saat Anda membuka sebuah proyek (`/projects/[id]`), sidebar proyek hanya menampilkan **6 menu inti** yang ringkas dan fokus (`Overview`, `Specs`, `Tasks`, `Workflow`, `Memory`, `Evidence`):

| Sub-halaman                                                           | Kegunaan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Overview** (`/projects/[id]`)                                       | Ringkasan status proyek, _Document Progress Checklist_ (klik dokumen yang sudah ada untuk langsung membukanya di tab Specs), info Git, tombol cepat salin Project ID / Context / `AGENTS.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Specs** (`/projects/[id]/specs`)                                    | **Unified Specs Hub bertab** untuk seluruh 14 jenis dokumen spesifikasi (`All`, `PRD`, `Requirements`, `Architecture`, `UI/UX`, `Tech Spec`, `Roadmap`, `Decisions (ADRs)`, plus jenis dokumen lain jika ada) dengan tampilan default **Preview Markdown rapi** + toggle **Raw MD**, bar tarik resize tinggi & tombol **Expand/Compact**, modal konfirmasi hapus, pencarian, filter status (`draft`, `in_review`, `approved`, `superseded`), approval protection, dan export bundle Markdown 1-klik. URL lama (`/prd`, `/requirements`, `/architecture`, `/ui-ux`, `/tech-spec`, `/roadmap`, `/decisions`) tetap bekerja dan langsung membuka tab yang sesuai. |
| **Tasks & DAG** (`tasks`)                                             | Kelola milestone dan task dengan 7 status (`backlog`, `ready`, `in_progress`, `in_review`, `blocked`, `done`, `cancelled`), 4 prioritas (`critical`, `high`, `medium`, `low`), dan acceptance criteria. Mendukung **dependensi DAG** (otomatis menolak dependency cycle dengan `409`), **claim/release single-owner lock**, rekomendasi **Next Task** deterministik, dan **Change-Impact Analyzer** (melihat radius dampak bila sebuah task berubah).                                                                                                                                                                                                          |
| **Vault** (`vault` → `/knowledge`) & **Knowledge Hub** (`/knowledge`) | Sinkronisasi aman folder Obsidian (otomatis mengecualikan `.obsidian`, `.git`, `.env`), parsing YAML frontmatter/tag/wikilink, pencarian instan **SQLite FTS5**, dan deep-link `obsidian://`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Memory** (`memory`)                                                 | Penyimpanan memori terstruktur 9 kategori (`architecture_decision`, `convention`, `constraint`, `troubleshooting`, `domain_fact`, `workflow_note`, `preference`, `lesson_learned`, `handover`) lengkap dengan status verifikasi & asal-usul (provenance).                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Workflow & Checkpoints** (`workflow`)                               | Melacak status workflow multi-langkah (`active`, `paused`, `blocked`, `completed`, `cancelled`) dan catatan Git checkpoints terverifikasi.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Evidence** (`evidence`)                                             | Buku besar bukti verifikasi 8 jenis (`lint`, `typecheck`, `unit_test`, `integration_test`, `e2e_test`, `build`, `security_check`, `manual_review`) dengan status `passed`, `failed`, atau `skipped`.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

---

## 7. Langkah 5 — Menghubungkan Zed & Coding Agent (MCP, `AGENTS.md`, Skills)

MintaAI dirancang **Zed-first**, tetapi tetap bisa dipakai dari coding agent mana pun yang mendukung MCP atau CLI.

### A. Konfigurasi MCP di Zed

Tambahkan server `mintaai` ke file `settings.json` Zed Anda:

```json
{
  "context_servers": {
    "mintaai": {
      "url": "http://127.0.0.1:3000/api/mcp"
    }
  }
}
```

Pastikan server MintaAI sedang berjalan (`http://127.0.0.1:3000`), lalu cek indikator `mintaai` di panel Agent Zed hingga berstatus hijau (aktif). Anda juga bisa mengecek statusnya di halaman `/integrations` atau lewat `npx pnpm cli mcp-tools`.

### B. Export `AGENTS.md` & Agent Skills ke Folder Proyek

Agar coding agent langsung tahu aturan proyek dan cara memakai MintaAI:

1. Buka halaman **Agents & MCP** (`/agents`) → tab **Zed & MCP** (atau dari halaman Overview proyek).
2. Klik **Export `AGENTS.md` to Workspace** (atau jalankan `npx pnpm cli agents-md <projectId> --export`).
3. Untuk skill lokal (seperti `mintaai-grill-me`, `mintaai-project-context`, `mintaai-task-execution`, `mintaai-verification-evidence`, `mintaai-checkpoint-handover`, `mintaai-hallmark-ui-audit`), Anda bisa mengekspornya ke `.agents/skills/<slug>/SKILL.md` langsung dari menu Skills di `/agents`.

### C. Daftar Lengkap 24 MCP Tools (`mintaai-mcp`)

Coding agent yang terhubung ke `/api/mcp` otomatis mendapatkan 24 tool berikut:

- **Proyek, Konteks & Spesifikasi (5 tools):**
  - `mintaai_list_projects` — Daftar semua proyek lokal terdaftar.
  - `mintaai_get_project` — Detail proyek beserta statistik ringkas.
  - `mintaai_get_project_context` — Paket konteks terpadu (specs, memory, tasks aktif, workflow).
  - `mintaai_list_specifications` — Daftar spesifikasi berversi milik proyek.
  - `mintaai_get_handover_packet` — Paket handover Markdown siap pakai untuk sesi baru.
- **Manajemen Task & Change-Impact (7 tools):**
  - `mintaai_list_tasks` — Daftar task (bisa difilter status/milestone).
  - `mintaai_get_next_task` — Rekomendasi task berikutnya yang paling siap dikerjakan (unblocked).
  - `mintaai_create_task` — Membuat task baru lengkap dengan kode, prioritas, dan acceptance criteria.
  - `mintaai_claim_task` — Mengunci (claim) task agar tidak bentrok dengan agent/sesi lain.
  - `mintaai_release_task` — Melepas kunci (claim) pada task.
  - `mintaai_update_task_status` — Memperbarui status progres task.
  - `mintaai_analyze_impact` — Analisis dampak reverse-DAG terhadap task lain yang bergantung padanya.
- **Knowledge Vault & Memory (4 tools):**
  - `mintaai_search_knowledge` — Pencarian FTS5 ke catatan Obsidian Vault & knowledge.
  - `mintaai_list_memories` — Melihat daftar memori proyek.
  - `mintaai_record_memory` — Mencatat memori baru beserta provenance.
  - `mintaai_create_memory` — Membuat item memori terstruktur.
- **Workflow, Checkpoints & Verification Evidence (7 tools):**
  - `mintaai_list_workflows` / `mintaai_create_workflow` / `mintaai_update_workflow` — Kelola persistent workflow run.
  - `mintaai_list_checkpoints` / `mintaai_record_checkpoint` — Melihat dan mencatat Git checkpoint.
  - `mintaai_list_evidence` / `mintaai_record_evidence` — Melihat dan mencatat bukti pengujian/build/lint.
- **Agent Skills (1 tool):**
  - `mintaai_list_skills` — Daftar Agent Skills yang terdaftar di workspace/proyek.

### D. Contoh Prompt Pembuka Siap Pakai di Zed

Saat memulai sesi coding baru di Zed pada proyek yang sudah terhubung:

```text
Baca konteks proyek ini dari MintaAI (mintaai_get_project_context) dan cek task berikutnya yang unblocked (mintaai_get_next_task). Claim task tersebut sebelum mulai coding, jalankan verifikasi setelah selesai, lalu catat hasilnya ke mintaai_record_evidence dan update status task-nya.
```

---

## 8. Backup Database, Restore & Export Data

Semua data terstruktur MintaAI tersimpan di database SQLite lokal dengan mode WAL.

### Backup & Verifikasi Integritas

- **Via Web UI:** Buka **Overview** (`/`) untuk tombol cepat **Quick WAL Backup**, atau buka **Settings** (`/settings`) → bagian **Database Backups**.
- **Via CLI:**
  ```bash
  npx pnpm cli backup    # Membuat backup WAL-safe (VACUUM INTO) + PRAGMA integrity_check
  npx pnpm cli backups   # Melihat daftar file backup yang tersedia
  ```

### Restore Backup dengan Aman

Restore selalu menjalankan verifikasi integritas pada file backup dan otomatis membuat **pre-restore safety backup** dari database saat ini sebelum menimpa data.

- **Via Web UI:** Di `/settings` → pilih file backup → klik **Restore** dan konfirmasi.
- **Via CLI:**
  ```bash
  npx pnpm cli backup-restore <nama-file-backup.db> --confirm
  ```

### Export Snapshot & Activity Log

- **Redacted JSON Snapshot:** Export seluruh data workspace dalam bentuk JSON (API Key otomatis disamarkan) dari `/settings`, `Ctrl+K`, atau `npx pnpm cli snapshot`.
- **Activity Log CSV/JSON:** Buka `/activity` (shortcut `G` lalu `T`) untuk mengekspor log aktivitas secara aman (sudah dilindungi dari CSV formula injection).
- **Markdown Export:** Tersedia tombol 1-klik di Overview, Specs Bundles, Tasks, Knowledge Hub, Memory, Evidence, dan Workflow.

---

## 9. Navigasi Cepat & Keyboard Shortcuts

Tekan `?` di halaman mana saja untuk membuka modal daftar shortcut.

### Shortcut Global

| Shortcut                | Fungsi                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `Ctrl+K` (atau `Cmd+K`) | Buka **Global Search & Command Palette** (cari proyek, task/kode task, spesifikasi, catatan Obsidian, memory, atau jalankan Quick Actions). |
| `Ctrl+B` (atau `Cmd+B`) | Buka / tutup sidebar navigasi kiri.                                                                                                         |
| `?`                     | Buka / tutup modal Keyboard Shortcuts.                                                                                                      |
| `Esc`                   | Tutup modal, Command Palette, atau drawer aktif.                                                                                            |

### Quick Jump (Tekan `G`, lalu tombol tujuan)

| Urutan Tombol | Halaman Tujuan                 |
| ------------- | ------------------------------ |
| `G` lalu `O`  | Overview (`/`)                 |
| `G` lalu `P`  | Projects (`/projects`)         |
| `G` lalu `L`  | Planner & Chat (`/planner`)    |
| `G` lalu `K`  | Knowledge Hub (`/knowledge`)   |
| `G` lalu `A`  | Agents & MCP (`/agents`)       |
| `G` lalu `T`  | Activity Log (`/activity`)     |
| `G` lalu `I`  | Integrations (`/integrations`) |
| `G` lalu `S`  | Settings (`/settings`)         |

---

## 10. Referensi Headless CLI (`npx pnpm cli`)

Selama server lokal aktif (default `http://127.0.0.1:3000`, bisa diubah lewat env `MINTAAI_URL`), Anda dapat mengoperasikan MintaAI langsung dari terminal dengan 22 perintah bawaan:

```bash
npx pnpm cli --help
```

| Kategori               | Perintah                           | Fungsi                                           |
| ---------------------- | ---------------------------------- | ------------------------------------------------ |
| **Sistem & Pencarian** | `health`                           | Cek status API & seluruh integrasi               |
|                        | `search <query>`                   | Cari lintas proyek, task, FTS5 notes & memory    |
| **Proyek & Konteks**   | `projects`                         | Daftar semua proyek lokal                        |
|                        | `context <projectId>`              | Ambil paket konteks proyek terpadu               |
|                        | `specs <projectId> [docType]`      | Daftar spesifikasi berversi proyek               |
| **Task & Dampak**      | `tasks <projectId> [status]`       | Daftar task dan pemilik claim-nya                |
|                        | `next <projectId>`                 | Rekomendasi task berikutnya (unblocked)          |
|                        | `impact <taskId>`                  | Analisis blast-radius reverse-DAG                |
| **Backup & Export**    | `backup`                           | Buat WAL backup + cek integritas SQLite          |
|                        | `backups`                          | Daftar file backup lokal                         |
|                        | `backup-restore <file> --confirm`  | Restore backup terverifikasi (wajib `--confirm`) |
|                        | `snapshot`                         | Cetak redacted JSON workspace snapshot ke stdout |
| **Zed, Agent & MCP**   | `agents-md <projectId> [--export]` | Preview atau export `AGENTS.md` ke workspace     |
|                        | `handover <projectId>`             | Cetak Zed Handover Markdown packet               |
|                        | `sessions [projectId] [status]`    | Daftar sesi agent                                |
|                        | `skills [projectId]`               | Daftar Agent Skills terdaftar                    |
|                        | `mcp-tools`                        | Daftar 24 tool aktif dari `/api/mcp`             |
|                        | `mcp-call <toolName> [jsonArgs]`   | Panggil MCP tool langsung dari terminal          |
| **Audit & Riwayat**    | `evidence <projectId>`             | Daftar bukti verifikasi proyek                   |
|                        | `checkpoints <projectId>`          | Daftar Git checkpoints tercatat                  |
|                        | `workflows <projectId>`            | Daftar persistent workflow runs                  |
|                        | `memories [projectId] [category]`  | Daftar persistent memory                         |

---

## 11. Keamanan Lokal & Troubleshooting

### Ringkasan Perlindungan Bawaan

- **Localhost-Only & CSRF/Host Guard:** Aplikasi hanya melayani host lokal (`127.0.0.1` / `localhost`) dengan strict CSP & HTTP security headers.
- **Path & File Safety:** Semua path workspace dan vault divalidasi (memblokir path traversal, UNC/mixed-slash bypass, karakter kontrol, dan NTFS Alternate Data Streams). Sinkronisasi vault otomatis melewati `.git`, `.obsidian`, dan `.env`.
- **SSRF Guard:** Endpoint AI Provider menolak alamat metadata cloud dan alamat berbahaya saat disimpan maupun dipanggil.

### Masalah Umum & Solusinya

| Gejala                                            | Penyebab & Solusi                                                                                                                                                                                                                  |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`pnpm: command not found` di Windows Git Bash** | Gunakan `npx pnpm <perintah>` (contoh: `npx pnpm dev`, `npx pnpm cli health`).                                                                                                                                                     |
| **MCP `mintaai` di Zed gagal terhubung / merah**  | Pastikan `npx pnpm dev` sedang berjalan di `http://127.0.0.1:3000`, URL di `settings.json` Zed persis `http://127.0.0.1:3000/api/mcp`, lalu tes via `npx pnpm cli mcp-tools` (jika muncul 24 tool, restart context server di Zed). |
| **AI Planner gagal generate / timeout**           | Cek koneksi provider di `/settings` dengan tombol **Test Connection**. Jika memakai Ollama/LM Studio, pastikan server lokalnya sedang aktif dan model yang dipilih sudah terunduh.                                                 |
| **Folder Obsidian Vault sempat terhapus manual**  | Jangan khawatir: lakukan **Approve & Save** di Planner atau jalankan sync ulang dari halaman proyek—MintaAI akan otomatis membuat ulang direktori vault yang dibutuhkan.                                                           |
| **Port `3000` sudah dipakai aplikasi lain**       | Hentikan proses yang memakai port `3000`, atau jalankan MintaAI di port lain lalu sesuaikan env `MINTAAI_URL` untuk CLI serta URL `context_servers.mintaai` di Zed.                                                                |
