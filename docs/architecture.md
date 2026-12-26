# AI Lab — Architecture Notes

## Separation of Concerns

The repository separates public course material, frontend/build code, generated site data, documentation, and private instructor tooling:

- **Course Material (`handbooks/`, `slides/`, `labs/`, `agents/`, `tasks/`):** Untouched teaching content indexed at build time. Never contains `.env` files, tokens, or student records.
- **Application Code (`src/`):**
  - `src/scripts/`: Python build tools (`pptx_to_pdf.py` and `build_site_data.py`).
  - `src/components/{ui,charts,explorer,viewer,workflow}/`: Reusable monochrome React + TypeScript components.
  - `src/features/{course,breakdown,student,teacher}/`: Top-level screens (**Course**, **Marks Breakdown**, **My Result**, **Teacher**).
  - `src/styles/`: Shared CSS custom property tokens (`tokens.css`), base rules (`global.css`), and component layouts (`components.css`).
- **Generated Data (`data/`):** `catalog.json`, `formula.json`, `marks-breakdown.json`, `marks-breakdown.pdf`, visual slide PDFs (`data/slides/*.pdf`), and git-ignored encrypted bundles (`data/students/*.json`, `data/teacher.enc.json`).
- **Private Teacher Project (`teacher/`, git-ignored):** Self-contained project with its own `src/`, `data/` (`section_c/` and `section_d/` strictly separate), `docs/`, and `Makefile`. Can be moved unchanged into a dedicated private repository.

## Client-Side Cryptography

- **Student Records:** Each record is encrypted individually at build time using **PBKDF2-HMAC-SHA256** (`150,000` iterations, random 16-byte salt) and **AES-256-GCM** (random 12-byte IV). The key is derived from `NORMALISED_ROLL::NORMALISED_REPO_URL`, and the file is stored under a truncated SHA-256 lookup digest so filenames reveal neither roll numbers nor repositories.
- **Teacher Bundle:** Encrypted with the same PBKDF2-SHA256 + AES-256-GCM construction using `TEACHER_PASSWORD` from `.env` (or GitHub Actions secrets). Decrypted strictly in browser memory via Web Crypto (`crypto.subtle`).
