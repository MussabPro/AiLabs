# Project Title:
AI Chatbot for Students
<!-- Copy this whole file into PROPOSAL.md in your repository. Replace every [square bracket]
     with your own text, then delete all of these comments. -->

## Team

| Name        | Roll Number        | GitHub                        |
| Muhammad Siddique Haider| 24014119-115 | https://github.com/haidersiddique606-code|
| Sadia Bibi | 24014119-197| [https://github.com/sadiabibi659-rgb |
| Urooj Fatima | 24014119-065 | https://github.com/areejfatimah418-alt
## Idea

**One sentence:** An AI chatbot that helps students understand difficult topics and answer academic questions.

**Who uses it and why:**Students use this chatbot to get quick answers, understand difficult topics, and receive study assistance. It helps them save time and learn more easily.

## Agent Design

**What it perceives (input):** It receives questions and messages from students through a chat interface.

**How it decides:** It uses an AI language model to understand the student's question and generate a relevant answer.

**What it does (output / action):** It provides answers, explains difficult topics, and gives study-related guidance to students

### Diagram

        [ Student ]
             |
             v
 [ Open AI Student Chatbot ]
             |
             v
     [ Enter Question ] <---------------+
             |                          |
             v                          |
 [ AI Agent Receives Question ]         |
             |                          |
             v                          |
     [ Analyze Question ]               |
             |                          |
             v                          |
 [ Retrieve Information from           |
   Knowledge Base ]                     |
             |                          |
             v                          |
 [ Process Question Using AI Model ]    |
             |                          |
             v                          |
     < Answer Available? >              |
        |            |                  |
       Yes           No                 |
        v            v                  |
 [ Generate     [ Show Error            |
   Answer ]       Message ]             |
        |            |                  |
        v            |                  |
 [ Display Answer    |                  |
   to Student ]      |                  |
        |            |                  |
        +-----+------+                  |
              v                         |
   < Ask Another Question? > --Yes------+
              |
              No
              v
      [ End Session ]

```mermaid
flowchart TD
    A["Student opens AI Chatbot"] --> B["Enter question"]
    B --> C["Send question to AI Agent"]
    C --> D["Process question using AI"]
    D --> E{"Is the question valid?"}
    E -->|Yes| F["Generate answer"]
    E -->|No| G["Ask student to re-enter question"]
    F --> H["Display answer to student"]
    G --> B
    H --> I["Student asks another question"]
    I --> B

#
## Tools and Libraries

| Need | What we will use |
|---|---|
| Getting data | Student questions and study-related information |
| Processing | Python |
| Decision making | AI Model and chatbot logic |
| Output | Chatbot interface and text responses |
| AI Integration | OpenAI API |
| Development | VS Code |
| Version Control | Git and GitHub |


**How to run it:**

1. Clone the project repository from GitHub.
2. Install Python on your computer.
3. Install the required libraries using:

`pip install -r requirements.txt`

4. Configure the API key in the environment file.
5. Run the main Python file using:

`python main.py`

6. Open the chatbot and enter a student-related question.
7. The AI chatbot will generate and display an answer.



## Constraints Check

- [x] Runs from a Python script on a local computer
- [x] Does not use n8n, Zapier, GitHub Actions or a hosting service
- [x] Setup steps will be in the README and requirements.txt is included
- [x] No API keys are committed (.env is in .gitignore, .env.example is included)
- [x] Can be shown working in about five minutes



## Plan

| Milestone | Goal | Owner |
|---|---|---|
| 1 | Smallest working chatbot that accepts questions and gives answers | Everyone |
| 2 | Integrate AI model and student-related question answering | Everyone |
| 3 | Improve chatbot interface and response quality | Everyone |
| 4 | README, testing on a fresh clone, and demo practice | Everyone |

## Risks


## Risks

| What could go wrong | What we will do about it |
|---|---|
| AI API may fail or become unavailable | Show an error message and handle API failures |
| AI may generate incorrect answers | Encourage students to verify important information |
| We may run out of time | Complete the basic chatbot first and add extra features later |
| API key may be exposed | Store API keys in .env and add .env to .gitignore |
