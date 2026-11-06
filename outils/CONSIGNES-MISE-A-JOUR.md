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

## 3. Validate and build
Run `node outils/verifier.js` (checks syntax, duplicate ids, answer indexes). Fix any error, then run `node build.js`.

## 4. Claude page (optional)
If the `Artifact` tool is available, republish `Quiz-LLCER.html` to https://claude.ai/artifact/7Y9xjEyyYa9KRnuAhmJ5cB
(read it first if required, keep its capabilities). If the tool is not available, skip this step silently.

## 5. Report
End with a short summary in French: which files were read, which modules were created or enriched,
how many questions/essays were added, and anything that could not be read.
