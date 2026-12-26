# AI Lab — Visual Design Review

Two full visual critique iterations were performed across desktop (`1440×900`, `@2x`) and mobile (`390×844`, `@2x`) viewports against the monochrome Apple Human Interface Guidelines and Microsoft Fluent quality bar. All student names and roll numbers shown in screenshots were replaced in DOM memory with synthetic placeholder identities prior to capture so no student record enters version control.

---

## Critique Pass 1 (`v1-before` → `v2-pass1`)

### Faults Identified in `v1-before`

1. **Duplicated `EXPLORER` Toolbar in Mobile Drawer (`03-course-drawer-phone.png`):**
   - The native `<dialog>` wrapper rendered its own `EXPLORER` header above `<FileExplorer />`, which rendered a second `EXPLORER` bar directly below it—violating the single-title rule.
2. **Chromatic Default Link Color Inside Notebooks (`02-course-notebook-laptop.png`):**
   - Unstyled `<a>` tags inside `.prose` inherited the browser's default `#0000ee` blue, breaking the strictly monochrome specification.
3. **Workflow Studio Horizontal Clipping & Localhost Preflight (`10-teacher-workflow-laptop.png`):**
   - The 5-column DAG stage (`1184px`) exceeded the `1072px` content width of `.page-container`, clipping the `Build site` node on a `1440px` laptop and truncating `Weights & expo...` inside `Final marks`.
   - `flask-cors` wildcard matching treated `"http://127.0.0.1:*"` literally instead of matching arbitrary localhost ports.
4. **Records Table Caption Clipping & Multi-Line Row Jitter on Mobile (`09-teacher-records-phone.png`):**
   - Placing visible help text in `<caption>` caused it to stretch to the full scrollable table width (`~820px`) and clip at the `390px` viewport edge.
   - Long names wrapped across three lines, breaking uniform spreadsheet row rhythm.
5. **Redundant Section Naming on Overview Charts (`07-teacher-overview-laptop.png`):**
   - Chart headers repeated `— Section C` even though `Section C` was already selected in the segmented control directly above, and `Export Section C CSV` appeared on tabs (`Overview`, `Workflow Studio`) unrelated to tabular export.
6. **Dangling Middle-Dot Separator on Mobile Student Summary (`06-student-report-phone.png`):**
   - Inline `·` separators left a trailing dot at the end of line 1 when the repository name wrapped onto line 2 on narrow screens.

### Fixes Applied in Pass 1

- Consolidated drawer dismissal into `FileExplorer`'s single toolbar (`onCloseDrawer`).
- Styled `.prose a` strictly monochrome (`color: var(--fg-primary)` with neutral underline).
- Resized the 5-column DAG to `1044px` (`NODE_W = 164`) so all eight nodes fit without clipping at `1440px`, and replaced `flask-cors` with an explicit localhost regex CORS hook.
- Moved visible record count metadata above `.table-region` (keeping `<caption class="visually-hidden">` for screen readers) and constrained `.cell-name` to a single crisp line with ellipsis.
- Removed `— Section X` suffixes from Overview chart titles and relocated `Export CSV` to the Records toolbar.
- Replaced literal `·` nodes with flex column gaps in `.report-meta`.

---

## Critique Pass 2 (`v2-pass1` → `v3-final`)

### Faults Identified in `v2-pass1`

1. **Duplicate `Workflow Studio` Heading & Unused Section Toggle (`v2-pass1/10-teacher-workflow-laptop.png`):**
   - `Workflow Studio` appeared twice vertically (active segmented tab and panel `<h3>`), while the `Section C | Section D` switcher remained visible even though workflow execution operates across the pipeline as a whole.
   - Subtitle `AES-GCM out...` inside `Build site` still truncated by three characters, and port `5055` collided when an older server process was already bound.
2. **Mobile KaTeX Font Scaling & Stray Inner Divider (`v2-pass1/06-student-report-phone.png`):**
   - Setting `font-size` on `.katex-wrap` did not override KaTeX's internal `.katex { font-size: 1.21em }`, causing the symbolic equation to clip mid-parenthesis on `390px` phones.
   - Source-order specificity in `components.css` left a vertical border to the left of `FINAL MARK` on mobile even after `.report-final-box` wrapped below a horizontal divider.
3. **Automatic Input Focus Ring Collision in Mobile Drawer (`v2-pass1/03-course-drawer-phone.png`):**
   - Opening the mobile `<dialog>` placed initial focus on `Filter files`, creating a heavy `2px` focus ring pressed tight against the toolbar border before user interaction.

### Fixes Applied in Pass 2

- Replaced the duplicate `Workflow Studio` `<h3>` with the live runner status tag (`Local runner connected` / static view-only notice), hid the `Section C | Section D` switcher while on the `Workflow Studio` tab, shortened `Build site`'s subtitle to `Static bundle`, and added `[5056, 5055]` port probing.
- Targeted `.katex-wrap .katex` directly under `@media (max-width: 640px)` and reordered the `.report-final-figure` media query so the mobile summary card uses a single clean horizontal rule with flush-left export and flush-right mark.
- Directed initial `<dialog>` focus to the `Close explorer` control (`autoFocus`).

---

## Before & After Visual Comparison

### 1. Course Workspace — Visual PPTX Slide Viewer & Notebook Renderer (Laptop `1440×900`)

| Initial (`v1-before`) | Final (`v3-final`) |
| --- | --- |
| ![Course slides initial](screenshots/v1-before/01-course-slides-laptop.png) | ![Course slides final](screenshots/v3-final/01-course-slides-laptop.png) |
| ![Notebook blue links before](screenshots/v1-before/02-course-notebook-laptop.png) | ![Notebook monochrome links after](screenshots/v3-final/02-course-notebook-laptop.png) |

### 2. Mobile Explorer Drawer (`390×844`)

| Initial — Duplicate Toolbar (`v1-before`) | Final — Unified Toolbar & Clean Focus (`v3-final`) |
| --- | --- |
| ![Mobile drawer duplicate header](screenshots/v1-before/03-course-drawer-phone.png) | ![Mobile drawer clean](screenshots/v3-final/03-course-drawer-phone.png) |

### 3. Student Result Report (Laptop `1440×900` & Phone `390×844`)

| Initial (`v1-before`) | Final (`v3-final`) |
| --- | --- |
| ![Student report laptop before](screenshots/v1-before/05-student-report-laptop.png) | ![Student report laptop final](screenshots/v3-final/05-student-report-laptop.png) |
| ![Student report phone before](screenshots/v1-before/06-student-report-phone.png) | ![Student report phone final](screenshots/v3-final/06-student-report-phone.png) |

### 4. Teacher Area — Overview, Records Table & Student Modal

| Initial (`v1-before`) | Final (`v3-final`) |
| --- | --- |
| ![Teacher overview before](screenshots/v1-before/07-teacher-overview-laptop.png) | ![Teacher overview final](screenshots/v3-final/07-teacher-overview-laptop.png) |
| ![Teacher records phone before](screenshots/v1-before/09-teacher-records-phone.png) | ![Teacher records phone final](screenshots/v3-final/09-teacher-records-phone.png) |

#### Teacher Records Desktop & Row Drill-Down Modal (`v3-final`)

![Teacher records laptop](screenshots/v3-final/08-teacher-records-laptop.png)

![Teacher student record modal](screenshots/v3-final/11-teacher-student-modal-laptop.png)

### 5. Workflow Studio — Clipped Static State vs Connected Live Runner + Toast

| Initial — Right Node Clipped & Disconnected (`v1-before`) | Final — Full 8-Node DAG, Live Runner & Toast (`v3-final`) |
| --- | --- |
| ![Workflow studio before](screenshots/v1-before/10-teacher-workflow-laptop.png) | ![Workflow studio final](screenshots/v3-final/10-teacher-workflow-laptop.png) |
