# Project Title

<!-- Copy this whole file into PROPOSAL.md in your repository. Replace every [square bracket]
     with your own text, then delete all of these comments. -->

## Team

| Name        | Roll Number        | GitHub                        |
| ----------- | ------------------ | ----------------------------- |
| [Full name] | [Full roll number] | [https://github.com/username] |

## Idea

**One sentence:** [What does your agent do?]

**Who uses it and why:** [Who has this problem, and what is painful about it today? Two or three sentences.]

## Agent Design

**What it perceives (input):** [Where does it get information? A website, files, an API, the user?]

**How it decides:** [Rules, calculations, a model, a search? Be specific.]

**What it does (output / action):** [What does it produce or change?]

### Diagram

<!-- Replace this starter with your own flowchart (steps and decisions). One clear flowchart is enough. -->

```mermaid
flowchart TD
    A["User starts the agent"] --> B["Perceive: fetch data from website / API / files"]
    B --> C{"Decide: condition or rule?"}
    C -- "Yes" --> D["Act: take action A"]
    C -- "No" --> E["Act: take action B"]
    D --> F["Show / save result"]
    E --> F
```

## Tools and Libraries

| Need              | What we will use                        |
| ----------------- | --------------------------------------- |
| [Getting data]    | [e.g. requests, BeautifulSoup]          |
| [Processing]      | [e.g. Pandas, NumPy]                    |
| [Decision making] | [e.g. rules, a local model, OpenRouter] |
| [Output]          | [e.g. terminal, a file, Pygame window]  |

**How to run it:** [The exact commands someone would type after cloning, for example `pip install -r requirements.txt` then `python main.py`.]

## Constraints Check

- [ ] Runs from a Python script on a local computer
- [ ] Does not use n8n, Zapier, GitHub Actions or a hosting service
- [ ] Setup steps will be in the README and `requirements.txt` is included
- [ ] No API keys are committed (`.env` is in `.gitignore`, `.env.example` is included)
- [ ] Can be shown working in about five minutes

## Plan

| Milestone | Goal                                              | Owner    |
| --------- | ------------------------------------------------- | -------- |
| 1         | [Smallest version that runs end to end]           | [Name]   |
| 2         | [Main feature]                                    | [Name]   |
| 3         | [Second feature or polish]                        | [Name]   |
| 4         | [README, testing on a fresh clone, demo practice] | Everyone |

## Risks

| What could go wrong                     | What we will do about it                      |
| --------------------------------------- | --------------------------------------------- |
| [e.g. the website changes or blocks us] | [e.g. save sample pages locally to demo from] |
| [e.g. we run out of time]               | [e.g. we will cut feature X first]            |
