# Photonics and Radiometry · Exam Trainer

Open `index.html` in any browser (double-click). It works offline: everything it needs is in this folder.

Modes
- **Exercises**: 39 types of numerical exercise with new numbers every time. The app checks the results (a few per cent of tolerance), recognises typical mistakes, and gives a hint and the full solution. You can write `1.5e-9`, `1.5x10^-9` or `1.5n`. Second tab: the 102 solved exercises of the exercise book.
- **Drill**: 112 prompts (Say it / Derive it / Check / Connect / Exam) with spaced repetition by days: 1, 2, 4, 8, 16, 32.
- **Build**: 36 derivations and exam plans cut into steps; put them back in order.
- **Book**: the exercise book (text) and the study book (pages of the PDF without the margin), linked to each other and to the PDFs in `pdf/`.
- **Lab**: 13 interactive simulations.
- **Exam**: 1 exercise + 1 theory question with a timer: the 38 exam calls 2016-2025, 6 mocks, or a random paper. You grade yourself out of 30. A running exam survives a reload. The real duration is not in the documents: 90 minutes by default, you can change it.
- **Bank**: exam calls by date and by type, the 23 official theory questions with plan and model answer (you rate how confident you are), the 23 class problems.
- Quiz (89), Cards (52), Lightning (60 true/false), Review (your mistakes), Formulas (108, 58 by heart).

Quantum optics is only an extra at the end of the Book: not done in class, not in the exam.

Progress is saved in the browser (key `prt-trainer-v1`), separate from the Solid State and the Photonics apps.
Sync between devices (footer, Sync): paste a GitHub token with only the `gist` scope; progress goes to its own secret gist (`prt-progress.json`).

Files: `book.js`, `data.js`, `drill.js` (content), `exer.js` (numerical exercises), `lab.js` (simulations), `app.js` (the app), `study/` (pages of the study book), `figs/`, `pdf/`, `katex/` (formulas).
