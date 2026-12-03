# Task 03: Project Proposal

**Who:** every group, and every member of the group.
**Where:** the repository your group created in [Task 02](../Task02_GroupSetup/README.md).
**Deadline:** Tuesday, 8 December

You will write a short project proposal together, in one file, as a team. The goal is to agree on a project that is big enough to be worth building and small enough to finish, and to practise working in one repository without getting in each other's way.

## Key dates

| When                           | What happens                                                 |
| ------------------------------ | ------------------------------------------------------------ |
| Tuesday, 8 December            | Proposal deadline. `PROPOSAL.md` must be merged into `main`. |
| Before the next Thursday class | Your instructor checks all proposals.                        |
| After that Thursday class      | Rules for presenting your project are shared.                |
| 24 December                    | Last class. Projects are presented as they are completed.    |

Merging happens one member at a time, so start early. Do not leave it to the last evening.

## What you will produce

One file, `PROPOSAL.md`, in the root of your repository on `main`, with every section filled in and a diagram of how your agent works.

- Start from the [proposal template](proposal-template.md). Copy it into `PROPOSAL.md`.
- Not sure what a good one looks like? Read the [example proposal](example-proposal.md).

Every member must have at least one commit in the file's history.

## The diagram

Your proposal must include one **flowchart** of your agent, so that anyone can understand its steps and decisions without reading code. One clear flowchart is better than three crowded diagrams.

Write it as text inside the file, and GitHub draws it for you. The template and the example both show how. In VS Code you can preview it with the _Markdown Preview Mermaid Support_ extension. If you prefer, draw it with any tool, save it as an image in a `docs` folder, and link it from the proposal.

Full syntax help: <https://mermaid.js.org/syntax/flowchart.html>

## What your project needs

It should be a real agent, and bigger than a single script that does one thing. Your agent should do all three of these:

1. **Perceive:** take in information (a website, files, an API, a dataset, user input).
2. **Decide:** make choices with logic, calculation, search or a model, not just pass data through.
3. **Act:** produce something or change something (a report, a plan, a file, a game move, a message).

The email generator we build in class is a demonstration, and it is **not** accepted as a project, nor is a close copy of it. Aim for something with at least three working parts, for example data collection, processing and a useful output.

## Project constraints

**Allowed**

- Plain Python scripts, run on your own computer.
- Python libraries: NumPy, Pandas, `requests`, web scraping libraries and similar.
- An external API or an LLM, local or through a service such as OpenRouter.
- A game or visual interface made with a Python library such as Pygame, in 2D or 3D.

**Not allowed**

- Automation platforms and no-code tools such as n8n, Zapier or Make.
- Anything that has to run on GitHub Actions or on a hosting service. Your project must run on a local machine.

**Always required**

- Anyone should be able to clone your repository and run the project with a short, documented sequence of commands. Include a `requirements.txt` and test it on a fresh clone if you can.
- If you use an API key, store it in a `.env` file, add `.env` to `.gitignore`, and commit a `.env.example` showing which keys are needed. Your repository is public. If a key is ever committed, revoke it immediately. Deleting it in a later commit is not enough.
- Do not put your phone number, email or other private details in the repository.
- Keep the scope realistic. It must be shown working in about five minutes, and finished by your group in the time available. If unsure, make it smaller and make it work.
- Scrape only public pages, respect each site's rules, and keep requests slow and few.

## Need an idea?

Choose your own, or start from one of these. Each is only a starting point, so make it yours by changing the topic, the data or the output.

### 1. Product price watcher

An agent that scrapes product pages from a shop, keeps a price history, spots real price drops, and writes a short buying recommendation.

- **Perceives:** product pages (a practice site such as <https://books.toscrape.com> is a safe place to start).
- **Decides:** whether a change is a genuine drop, compared with the history it has stored.
- **Acts:** a daily report listing what to buy now and what to wait on.
- **Uses:** `requests`, BeautifulSoup, Pandas, a CSV or SQLite file.
- **Stretch:** a chart of each product's price over time.

### 2. Research paper digest

An agent that collects new papers on topics you choose, ranks them, and writes a weekly reading list.

- **Perceives:** the free arXiv API (no key needed).
- **Decides:** which papers match your interests, using keyword scoring or a model, and removes duplicates.
- **Acts:** a Markdown digest with a short summary of each paper and why it was picked.
- **Uses:** `requests`, Pandas, optionally an LLM for the summaries.
- **Stretch:** it learns from papers you mark as useful.

### 3. Personal finance analyst

An agent that reads your exported bank or wallet statements, sorts spending into categories, and answers questions about it.

- **Perceives:** CSV exports (use made-up data in your public repository, never real statements).
- **Decides:** the category of each transaction (rules first, a model for the unclear ones) and which spending looks unusual.
- **Acts:** a monthly summary with warnings, and answers to questions like "how much did I spend on food?".
- **Uses:** Pandas, NumPy, a terminal menu, optionally an LLM for the questions.
- **Stretch:** forecast next month's spending.

### 4. Agent arena (game)

A game where several kinds of agents we study in class compete or cooperate in the same world, so you can watch how each one behaves.

- **Perceives:** the game world around each agent.
- **Decides:** each agent type uses a different strategy (a simple reflex agent, a goal-based agent, a search-based agent and so on).
- **Acts:** moves, collects, defends or escapes, and a scoreboard compares the strategies.
- **Uses:** Pygame, in 2D or 3D (2D is much safer).
- **Stretch:** let the user write their own agent in a short function and drop it in.

A simple game that works is better than an ambitious one that does not. Marks will follow the agents' behaviour, not the graphics.

## How the group works on it

Work in order of roll number, smallest first. Member 1 starts the file, then each member adds their part after the previous member's work has been merged.

| Member   | Writes                                                               | Example commit                           |
| -------- | -------------------------------------------------------------------- | ---------------------------------------- |
| Member 1 | Creates `PROPOSAL.md` from the template, fills in the title and team | `add: proposal file with title and team` |
| Member 2 | The idea section                                                     | `update: idea section`                   |
| Member 3 | The agent design section and the diagram                             | `update: agent design and diagram`       |
| Member 4 | Tools, plan and risks                                                | `update: tools, plan and risks`          |

In a group of 2 or 3, split the remaining sections between you. Everyone should still make at least one commit. Talk to each other as much as you like. Only the commits have to happen in order.

### Steps for each member

Do this on your own branch, never directly on `main`. Replace `firstname-code` with your branch name.

```bash
git switch firstname-code
git pull origin main
```

The second command brings in everyone's merged work. Do it every time before you edit.

Open `PROPOSAL.md` in VS Code, make your change, save, then:

```bash
git add PROPOSAL.md
git commit -m "update: idea section"
git push origin firstname-code
```

On GitHub, open a pull request from your branch into `main` and merge it using **Create a merge commit**. Do not delete your branch. Then tell the next member that they can continue.

### If you get a merge conflict

It happens when two people change the same lines. Stay in your own section and it will be rare. If GitHub shows a conflict, ask a teammate to sit with you, keep both people's text, and commit the result with a `fix:` message.

## Commit messages

Use one of three prefixes, in lowercase, followed by a colon and a short description.

| Prefix    | Use it when                                | Example                                  |
| --------- | ------------------------------------------ | ---------------------------------------- |
| `add:`    | you create something new                   | `add: proposal file with title and team` |
| `update:` | you change or extend something that exists | `update: idea section`                   |
| `fix:`    | you correct a mistake                      | `fix: typo in team table`                |

Keep the description short and specific. `update: stuff` and `changes` will not be accepted.

## How to submit

Once `PROPOSAL.md` is merged into `main`, one member per group submits by sending an email to **`me@mussab.tech`**:

- **Subject format:** `AI Lab Task 03 Proposal - <Repository Name>` (for example, `AI Lab Task 03 Proposal - AI-F26-Project-007-012-031`)
- **What to include:** your group repository link and the exact `PROPOSAL.md` file from the `main` branch. (No specific email body format is required.)

## Done when

- [ ] `PROPOSAL.md` is on `main` with every section filled in.
- [ ] It includes a diagram that renders on GitHub.
- [ ] The project is an agent that perceives, decides and acts, and is not the class email generator.
- [ ] Every member has at least one commit, using the `add:`, `update:` or `fix:` format.
- [ ] Each member's work was merged through a pull request from their own branch.
- [ ] No keys or private details are in the repository.
- [ ] One member has emailed the repository link and the exact `PROPOSAL.md` from `main` to `me@mussab.tech`.

Your instructor will review the proposal and tell you if anything needs changing before you start building.
