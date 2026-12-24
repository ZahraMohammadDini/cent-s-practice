# CEnT-S Practice Studio — revision 3

An independent, original-design exam rehearsal application for an instructor and their students. It replicates the **workflow** of timed, sequential practice sections, without reproducing the proprietary CISIA interface or using official exam questions. This is not an official CISIA service.

## Quick start (local demonstration)

Open the separate **CEnT-S_Studio_Final_Preview.html** file for a teacher-only preview of the entire 45-question December 17 paper. It uses browser-only storage and embeds the answer key for local grading. Do not share that standalone preview with students or host it publicly.

For the hostable project, extract this ZIP, enter the `cent-s-practice` directory and serve it:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. (Do not double-click the project’s index.html: JavaScript modules usually require HTTP.) No package installation or build is needed. The public demonstration contains **12 original questions**, not the intended full mock exam. The separate final teacher-only preview also has a View example detailed report button that shows synthetic counts without creating a real submission. Enter a sample student name, start a test, and submit. Then enter **Instructor area** to view the attempt, filter missed questions, and download CSV. Browser-only mode is not suitable for collecting results from different students' devices.

## December 17 full practice paper

The separately delivered **CEnT-S_December_17_Categorized_Test.json** is a fully converted, instructor-only test file containing all 45 questions, all 225 answer options, the original answer key, the original embedded formula and figure crops, reconstructed table cells, and PDF page references. The full paper is deliberately **not** bundled with this publicly hostable source ZIP.

For the hostable project, open Instructor area → Manage tests → Test JSON, choose the private JSON file and press Publish test. In connected mode the paper and answer key are stored in the private database. Set a class access code and give students the website URL. Never upload the private JSON or standalone preview to the public repository. If you already ran revision 1 or 2 of the SQL setup, rerun this revision's `supabase/setup.sql` before importing the categorized paper. It updates server-side results to compute subject-category aggregates and preserves support for ordered content and option images. Publishing the categorized paper with the same test ID replaces the available version; existing started attempts retain their old snapshot.

## Exam workflow

- Four supported sections, in this order: Reading comprehension, Mathematics, Reasoning on text and data, Physics. No biology or chemistry.
- The intended full-length structure from the supplied screenshots is 10 / 15 / 15 / 5 questions, with 30 / 30 / 30 / 10 minutes respectively (45 questions, 100 minutes). This is a configurable practice format, not a claim about the official current test specification.
- Each section has a circular time and answer progress indicator. You can jump between its questions, move via the arrows alongside the question, choose one of five choices, clear a choice and flag questions. Long passages and figures scroll within the central panel; figures can be enlarged, and display settings change the type size.
- When a section ends or time expires, it is locked. The next section starts on the student's explicit confirmation. No timer is active during that transition.
- Answer choices, current question, flags, and the deadline survive reloads using browser storage. Clearing browser data loses an unfinished attempt.
- Keyboard controls: A–E select, left/right arrow navigate, F flags.
- At submission: correct +1, incorrect −0.25, unanswered 0. Negative raw scores are permitted.
- Students see overall and per-section correct/wrong/unanswered counts and net score, plus a detailed subject report showing correct answers, answers not given, and incorrect answers for every category. The report uses the exact Mathematics, Reasoning and Physics category labels from the supplied results report. Reading uses a separate practice-skills taxonomy, since the example report did not include that section. The Print / Save PDF button opens the browser print dialog; select Save as PDF for a portable report. This works without any PDF plugin or external service. No answer key or full question-level marking is returned by the hosted submission endpoint.
- Teacher: filter by exam and student, view each submission including missed questions, selected/correct choices, flags, topics and optional explanations; see most-missed questions and export a question-level CSV.

## Shared results storage (required before classroom use)

The frontend is static and can run on GitHub Pages or Vercel. Shared tracking uses **Supabase Postgres and Supabase Auth**. A static host alone cannot reliably store private results from students on separate devices.

1. Create a Supabase project (recommend a dedicated project for this application).
2. In its SQL Editor, run the contents of `supabase/setup.sql`. This creates private tables, row-level security, and narrow RPC functions. Students may list published test titles, start a test, and submit an attempt with its unique token. They cannot list other students' results or access the answer keys. Grading occurs in the database, not the student's browser.
3. In Authentication → Users, create your own instructor user with an email and strong password. Ensure the account can sign in. Restrict additional registrations as appropriate; a normal authenticated account is not an instructor unless explicitly allowlisted.
4. In SQL Editor, authorize your account. Substitute your exact instructor email:

   ```sql
   insert into public.studio_teachers(user_id)
   select id from auth.users where email='YOUR_EMAIL_HERE'
   on conflict do nothing;
   ```

5. Under the project's API settings, copy the public project URL and **publishable key** (or legacy anon key). Edit `assets/config.js`:

   ```js
   export const CONFIG = {
     supabaseUrl: "https://YOUR-PROJECT.supabase.co",
     supabaseAnonKey: "YOUR-PUBLIC-PUBLISHABLE-OR-ANON-KEY",
     studioName: "CEnT-S Practice Studio"
   };
   ```

   Never use the service-role key, secret key, database password or instructor password in frontend files or in Git. The public key is intended for browser use. Access control is enforced by the SQL functions.
6. Reload the local server. **Connected** will appear in the header. Open Instructor area, sign in, and use Manage tests to publish your first JSON test privately. Do not commit actual tests with answer keys to the public repository. Set a class access code (recommended), and share it separately with your students.
7. Submit a trial attempt on a separate browser/device, then sign in as instructor and verify the resulting name, score, each question, and correct counts. This live verification is essential before sending students the URL. The project is supplied with the database setup, not an already-connected Supabase service.

### GitHub Pages (static deployment)

Create a repository, upload the contents of the project directory (including `index.html`, `assets` and `test-template.json`) at the repository root, and commit. In repository Settings → Pages, choose deployment from a branch, select the main branch and root directory, then save. Once the Pages build completes, open the provided URL. A `.nojekyll` file is included. Relative paths support project-specific Pages URLs.

The SQL setup runs separately in Supabase; it is not an API on GitHub Pages.

### Vercel (static deployment)

Import the same Git repository into Vercel. Choose the project root and the **Other** framework preset (static site, no framework/build step); serve the repository root as the output. Deploy and visit the assigned domain. No serverless function or Node build is required. Supabase supplies the remote API.

## Test authoring

Use `test-template.json` for future tests, or import the separately delivered private December 17 JSON as described above. The template is only a placeholder with one question per section. Each question can carry a `category` field (official-report category label for maths, reasoning and physics; custom practice category for reading) in addition to its narrower `topic`. Use the exact labels in `REPORT_CATEGORIES` in assets/core.js. An older or untagged test is still graded correctly, but its subjects are marked Unclassified; tags are not sent to students during the exam. In Instructor area → Manage tests, upload the finished JSON; validation checks IDs, supported section order, times and five options with an answer key. Choose **Publish test**.

Example question:

```json
{
  "id": "math-01",
  "topic": "Linear equations",
  "category": "Algebra",
  "prompt": "Solve \\(2x+3=11\\).",
  "options": ["2", "3", "4", "5", "6"],
  "correct": 2,
  "explanation": "Subtract 3 and divide by 2."
}
```

`correct` is a zero-based index: A=0, B=1, C=2, D=3, E=4. Each question ID must be unique within the test. Optional fields: `topic`, `passage`, `explanation`, `image: { "src": "https://…", "alt": "…" }`, and `table: { "caption": "…", "headers": ["…"], "rows": [["…"]] }`. Images can also be relative paths within `assets/`, or embedded PNG/JPEG/WebP/GIF data URLs for private upload. For LaTeX use escaped JSON delimiters `\\(...\\)` and `\\[...\\]`; MathJax loads asynchronously from a public CDN. Without that internet connection, formula text may appear as raw LaTeX. Ordinary Unicode mathematical notation does not require the CDN. The December 17 paper uses Unicode for inline symbols and the source’s own image crops for complex equations and figures, so the complete converted paper does not need the CDN.

For richer prompts, an optional `content` array contains ordered blocks: `{"type":"text","text":"…"}`, `{"type":"image","image":{"src":"…","alt":"…","width":280,"kind":"formula"}}` or `{"type":"table","table":{"headers":["…"],"rows":[["…"]]}}`. An `optionImages` object maps zero-based option indices to image objects; the corresponding option strings supply accessible text and CSV content. A `sourcePage` number lets teachers cross-reference the original paper.

Publishing with an existing test ID replaces its available version. Each started cloud attempt has its own immutable copy of the test; results remain associated with the questions that particular student saw. Archive removes the test from the student catalog without deleting submitted results.

## Important boundaries

- This is a **practice tool** rather than a high-stakes proctoring platform. Timers operate in the client; students can manipulate browser state or self-report names/IDs. Shared code is not student authentication. Cloud scoring uses the private answer key, but it does not enforce section timing on the server. No anti-cheat guarantees.
- Only completed submissions are shown on the instructor dashboard; an in-progress attempt is persisted locally on the original device. If a cloud submission fails, the UI keeps it and allows retry. Repeated submissions of the same attempt are idempotent.
- Local preview mode does not enforce teacher authentication and stores answers/keys in that browser. Never use it to collect real classroom data.
- The cloud database contains student names, optional IDs and submitted answers. Inform students, minimize personal data, and institute retention and deletion practices. In Supabase, remove incomplete abandoned attempts and old student records according to the policy appropriate for your class. Keep the project credentials private. The teacher dashboard currently loads all completed attempts and is intended for a modest-sized class; add pagination and spam/rate limiting for wider use.
- The public source contains the original placeholder demo only. Import the separate private December 17 JSON to use the full paper; it is already embedded in the teacher-only standalone preview.
- Run a trial connected submission before use; backend setup requires your own account and credentials.

## Tests

`npm test` runs the built-in Node tests (no dependencies). It checks grading including negative marking, blanks, validation, answer-key stripping, CSV rules category breakdowns, and a local end-to-end API flow. The browser smoke script in `tests/browser_smoke.py` is optional and requires Python Playwright, a working Chromium browser and a running server at port 8765. The imported full paper was separately validated against all four answer-key pages, with 45 question renders tested using a DOM shim and the 45-point grading flow checked. All 20 subject rows were checked with a mixed correct/incorrect/unanswered attempt, and the print action was exercised with a browser API stub. An actual browser layout could not be rendered in the execution environment; the cloud setup has not been exercised against a live Supabase project.
