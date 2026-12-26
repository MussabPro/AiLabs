# AI Lab

Course workspace, study material, and static web application for **AI Lab** (BS Computer Science, University of Gujrat — Sections C and D).

## Repository Structure

```text
src/            Application source code (Vite + React + TypeScript UI and Python build scripts)
data/           Public build artifacts (catalog.json, formula.json, converted slide PDFs, encrypted bundles)
docs/           Architecture notes, marking scheme, and visual design review
Makefile        Standard commands: setup, mark, studio, build, deploy, test

handbooks/      Course handbooks (PDF)
slides/         Lecture slide decks (PPTX, converted to visual slide PDFs at build time)
labs/           Supporting material (NumPy, Pandas, Matplotlib) and core labs 01–04
agents/         Progressive AI agent labs 01–08 and modular email triage application
tasks/          Student task specifications, proposal templates, and verify.sh

teacher/        Self-contained private marking & Workflow Studio project (git-ignored)
```

## Commands

```bash
make setup      # Install Python and Node.js dependencies
make mark       # Run the marking pipeline inside teacher/ (Sections C and D separately)
make studio     # Start the local Workflow Studio runner on http://127.0.0.1:5055
make build      # Build slide PDFs, encrypted records, and the static production bundle (dist/)
make test       # Compile Python scripts, verify teacher outputs, and type-check TypeScript
```

For local interactive development of the web interface:

```bash
npm run dev
```

## Web Interface Areas

1. **Course:** Non-scrolling VS Code-style workspace with a resizable, collapsible file explorer (drawer on phones) and an integrated viewer for PDFs (page navigation and zoom), converted PPTX slide decks, Jupyter notebooks (code, Markdown, and saved outputs), Python/shell code (line numbers and monochrome syntax highlighting), CSV tables, Markdown, and images.
2. **Marks Breakdown:** Complete grading rubric, KaTeX weighting formula, deadlines, late policies, binary check definitions for Tasks 01–03 sourced from the repository configuration, and the attached 15-mark presentation evaluation PDF (`data/marks-breakdown.pdf`) rendered inline with download support.
3. **My Result:** Student lookup unlocked with roll number and group repository URL, decrypted locally in the browser using PBKDF2-SHA256 and AES-256-GCM.
4. **Teacher:** Password-protected dashboard showing Section C and Section D separately (overview metrics and charts, searchable/sortable records table with sticky header and first column, full student drill-down report, CSV exports, and an n8n-style Workflow Studio canvas backed by `make studio`).

## Branches & Vercel Deployment

- **`main` branch:** Student course repository containing handbooks, slides, NumPy/Pandas/Matplotlib notebooks and datasets, core AI labs, progressive AI agents, coursework tasks, `requirements.txt`, and `.env.example`.
- **`web` branch (this branch):** Full web application ready to deploy directly on **Vercel** (`vercel.json` preconfigured: `npm ci` -> `npm run build` -> `dist/`). Pre-encrypted `AES-256-GCM` + `PBKDF2-SHA256` payloads in `data/students/*.json` and `data/teacher.enc.json` contain zero plaintext identifiers and decrypt strictly in the browser.

## Security

- Student data, spreadsheets, screenshots, cached emails, and credentials live exclusively inside `teacher/` (git-ignored) and can be moved unchanged into a separate private repository.
- No plaintext student record or password is ever written to the built site (`dist/`).
