# Consignes : intégrer de nouveaux cours dans l'appli Quiz LLCER

You are updating a revision quiz app for a French L2 LLCER Anglais student
(course "Unwanted Classes: African American and Southern Poor in U.S. Literature").
The working directory is the project folder. New course files are listed at the end of this prompt.

## 1. Read every new file completely
- Text PDFs: extract with `python -I outils/extraire.py "<pdf>"` (prints the text, and saves page images
  to `outils/_pages/<name>/` when a page has little text). Read those images with the Read tool when the text is
  missing or incomplete (scanned pages, slides with pictures, poems laid out as images).
- .docx / .txt / .md files: read them directly (for .docx: `python -I outils/extraire.py "<file>"`).
- Understand what is NEW compared with what `data.js` already covers (read `data.js` first).

## 2. Update `data.js` (ONLY this file for content)
Keep everything that exists. Add, never delete. Follow exactly the existing formats:
- `MODULES`: add a new module `{ id:"mNN", title, tag, icon }` when the file covers a new author/work/lecture
  (next free number). If it deepens an existing module, add to that module instead.
- `SHEETS[moduleId]`: 6 to 12 bullet points in French (HTML `<b>`/`<i>` allowed), the essential facts, dates,
  quotations, notions, as a revision sheet.
- `LEXICON`: add new key terms `["Term", "définition simple en français"]`.
- `QUESTIONS`: for each new module, about 12 to 18 objective questions + 1 or 2 essays:
  - `{ id, m, t:"mcq", q, o:[4 options], a:indexOfCorrect, e, s }`
  - `{ id, m, t:"tf", q, a:true|false, e, s }`
  - `{ id, m, t:"fill", q, a:["accepted answer", "variant"...], e, s }` (short answers, lowercase variants)
  - `{ id, m, t:"essay", q, ctx?(short extract), k:[{p:"expected idea", w:["keyword","variant"]}...] (4-6 items), model:"model paragraph in English, 130-200 words" }`
  - Questions in English (like the exam). `e` = detailed explanation in French that says WHY, quoting the course.
    `s` = a very simple re-explanation in French (one or two short sentences, a memory trick if possible).
  - Make wrong options plausible and of similar length to the correct one. Vary the position is not needed (options are shuffled).
  - ids must be unique: `m14q1`, `m14q2`, `m14e1`... Check existing ids before adding to an existing module.
  - Only use facts that are in the course files or are certain. Never invent page numbers or quotations.
- Use straight double quotes for JS strings and typographic quotes “ ” « » ’ inside them. No unescaped `"` inside strings.

## 2 bis. LECTURE RECORDINGS → a COMPLETE summary (most important part)
For every "LECTURE RECORDING" line, read the WHOLE transcript file (it can be 10,000–40,000 words: read it in
successive chunks with offset/limit until the end — never stop early, never summarize from the beginning only).
The transcript is raw speech-to-text: fix obvious recognition errors in names and titles (Morrison, Sula, Shadrack,
Rankine, O'Connor, Baldwin…), ignore small talk and logistics (except exam/homework information, which you keep).

Then write `resumes/<id>.md` — a COMPLETE, DETAILED course summary, NOT a short abstract. The student must be able to
revise the lecture from it alone, without the recording. Rules:
- Length scales with the lecture: about **1,500 to 2,500 words per hour of lecture** (a 3-hour lecture ≈ 5,000–7,000
  words). Never compress the whole lecture into a few bullet points. If the lecturer spent 20 minutes on something,
  the summary gives it a real section.
- Follow the lecture's own order and structure. Write in **French**, keeping every English quotation, title,
  key term and concept in English (as the exam is in English), with a French explanation when useful.
- Front matter first, exactly:
  ```
  ---
  id: <short-slug, e.g. cm8-sula-postlude>
  title: <CM/TD number if known> — <topic>
  module: <the module id these questions go into, e.g. m9 or a new m14>
  date: <recording date YYYY-MM-DD>
  duration: <duration, e.g. 2 h 05>
  ---
  ```
- Then these sections, as Markdown (`##` for parts, `###` for sub-parts, `####` if needed, lists, `**bold**`,
  `> quotations`, tables):
  1. `## Vue d'ensemble` — the topic, the problem/question of the lecture, where it fits in the semester, the plan.
  2. One `##` section per part of the lecture, in order, with `###` sub-parts. In each: every idea and argument
     developed, every author / work / character / date / historical fact mentioned, the definitions of notions,
     the passages read or analysed and HOW the lecturer analysed them (devices, interpretations), examples, links made
     with other works of the course, and quotations (exact words when they are in the transcript).
  3. `## Ce que l'enseignant(e) a souligné` — points repeated or stressed, "this is important", warnings, methodology advice.
  4. `## Notions et vocabulaire` — a table: term | définition | exemple dans le cours.
  5. `## Citations à retenir` — the key quotations with who/where and what they show.
  6. `## Infos pratiques` — exam, homework, readings for next time (only if mentioned).
  7. `## Pour l'examen` — likely essay questions/topics on this lecture and the arguments + quotations to use.
- The `##`/`###` headings become the mind map in the app: make them short and meaningful (not "Partie 1").
- Never invent content that is not in the transcript or the course files. If a passage is inaudible, say so briefly.
- Also, from the same lecture, add to `data.js` (step 2): the module (or enrich an existing one), its fiche (SHEETS),
  12–20 questions, 1–2 essays, and new LEXICON terms. Use `module:` in the front matter = that module id.
- Check your summary with `node outils/resumes.js` (it prints the word count and number of parts).

## 3. Validate and build
Run `node outils/verifier.js` (checks syntax, duplicate ids, answer indexes). Fix any error, then run `node build.js`.

## 4. Claude page (optional)
If the `Artifact` tool is available, republish `Quiz-LLCER.html` to https://claude.ai/artifact/7Y9xjEyyYa9KRnuAhmJ5cB
(read it first if required, keep its capabilities). If the tool is not available, skip this step silently.

## 5. Report
End with a short summary in French: which files were read, which modules were created or enriched,
how many questions/essays were added, and anything that could not be read.
