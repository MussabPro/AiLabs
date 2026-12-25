# Folder Tidy Agent

> **This is an example with made-up people.** It shows the level of detail we expect. Do not copy the idea. Your project must be different.

## Team

| Name       | Roll Number  | GitHub                          |
| ---------- | ------------ | ------------------------------- |
| Ali Khan   | 00000000-007 | https://github.com/example-ali  |
| Sara Ahmed | 00000000-012 | https://github.com/example-sara |
| Omar Raza  | 00000000-031 | https://github.com/example-omar |

## Idea

**One sentence:** An agent that looks through a messy folder, works out where each file belongs, shows a plan, and only moves files after the user approves.

**Who uses it and why:** Students whose Downloads folder holds hundreds of files with names like `final_v2 (1).pdf`. Sorting them by hand takes a long time, and automatic sorters that move files without asking can lose things.

## Agent Design

**What it perceives (input):** The folder the user points it at. For every file it reads the name, extension, size and modified date, and for text-like files such as PDFs and notes it reads the first few lines.

**How it decides:** It tries rules first, for example extension `.jpg` goes to `Pictures`, and names containing "invoice" go to `Finance`. Files the rules cannot place are handed to an optional local language model that picks one of the existing folder names. If no model is available, they go to `Unsorted`.

**What it does (output / action):** It builds a plan (a table of file, destination and reason), prints it, and waits for yes or no. On yes it moves the files and writes an undo log so everything can be put back.

### Diagram

```mermaid
flowchart TD
    A["Start: python main.py --folder Downloads"] --> B["Scan files and read metadata"]
    B --> C{"For each file: rule matched?"}
    C -- "Yes" --> D["Assign destination folder by rule"]
    C -- "No" --> E{"Local model available?"}
    E -- "Yes" --> F["Model picks best existing folder"]
    E -- "No" --> G["Mark as Unsorted"]
    D --> H["Build plan (file, destination, reason)"]
    F --> H
    G --> H
    H --> I{"More files left?"}
    I -- "Yes" --> C
    I -- "No" --> J["Show plan and ask user (yes / no)"]
    J --> K{"Approved?"}
    K -- "Yes" --> L["Move files and write undo log"]
    L --> M["Print summary report"]
    K -- "No" --> N["Exit without changing any files"]
```

## Tools and Libraries

| Need                          | What we will use                                          |
| ----------------------------- | --------------------------------------------------------- |
| Reading files and moving them | `pathlib`, `shutil` (built in)                            |
| Reports and the plan table    | Pandas                                                    |
| Reading PDF text              | `pypdf`                                                   |
| Handling unclear files        | A small local model, optional, with a rules-only fallback |
| Output                        | Terminal table and a `report.csv` file                    |

**How to run it:**

```bash
pip install -r requirements.txt
python main.py --folder sample_messy_folder          # shows the plan only (dry run)
python main.py --folder sample_messy_folder --apply  # asks for approval, then moves files
python main.py --undo                                # restores the last run
```

## Constraints Check

- [x] Runs from a Python script on a local computer
- [x] Does not use n8n, Zapier, GitHub Actions or a hosting service
- [x] Setup steps will be in the README and `requirements.txt` is included
- [x] No API keys are needed, so none are committed
- [x] Can be shown working in about five minutes using a generated sample folder

## Plan

| Milestone | Goal                                                                           | Owner    |
| --------- | ------------------------------------------------------------------------------ | -------- |
| 1         | Scan a folder and print file details                                           | Ali      |
| 2         | Rule engine and the plan table, dry run only                                   | Sara     |
| 3         | Approval step, moving files, undo log                                          | Omar     |
| 4         | Optional model for unclear files, README, test on a fresh clone, demo practice | Everyone |

## Risks

| What could go wrong                    | What we will do about it                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Files are moved to the wrong place     | Dry run is the default, nothing moves without approval, and there is an undo command                  |
| No local model on a classmate's laptop | The agent works with rules only, and the model is just an extra                                       |
| Running out of time                    | Cut the model and PDF reading first. The scan, rules, approval and undo already make a complete agent |
