# Beyond Apply

[Architecture and decisions](#architecture-and-decisions)

[![Project checks](https://github.com/jasonbinong/beyond-apply/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/jasonbinong/beyond-apply/actions/workflows/quality.yml)

[Open the app](https://jasonbinong.dev/beyond-apply/) · [Market Intelligence](https://jasonbinong.dev/beyond-apply/?view=intelligence) · [Case study](https://jasonbinong.dev/beyond-apply-case-study.html)

![Beyond Apply career intelligence](assets/beyond-apply.png)

Beyond Apply helps students compare openings, track applications and practice interviews using evidence from their résumé.

For You uses Nomic embeddings to identify related skills in your profile and job postings. Find similar roles uses TF-IDF and cosine similarity to compare job titles and skills across listings.

 Try **Intelligence → Internships → Python**, then open a listing and select **Find similar roles**.

The catalog refresh workflow runs twice daily. Check the displayed timestamps and confirm availability on the employer’s site.

## Interview evidence checks

The coach retrieves excerpts in memory and asks the model to select a job requirement and a resume example. Only complete quotes with matching IDs and source types pass after whitespace normalization. Practice questions use templates. The expandable evidence summary shows exact matches and rejected lines for this response, plus checker accuracy on 14 synthetic fixtures. This does not measure semantic relevance, honesty or overall model accuracy. A paraphrase may fail even if correct.

Run `node test-evidence.cjs` and `node test-coach.cjs` to check retrieval, invented skills, changed numbers, negation, missing citations and source mix-ups. Both run in CI.

## Career Journey

New visitors start with an empty workspace. Existing browser data stays in place.

## Personalization and privacy

For You compares the target role and skills from the résumé and projects with catalog mentions. Exact skill matches receive three points and related skills receive half a point at a Nomic embedding cosine similarity of at least 0.88. Scores are normalized by the number of skills in the posting. These signals help sort results and do not measure hiring odds.

Compare up to three roles across searches. Annual pay filters use the upper end of explicit USD ranges. Closing dates require a labeled date or provider field. Check the original listing. Status history starts at first observation. Follow-ups appear in Applications after seven days.

AI interview prep uses the browser LanguageModel API when available. For local use, serve on localhost with Ollama running qwen3.5:2b. Review the posting and résumé before generating. AI output may be incorrect.

The optional cloud integration uses Supabase Auth and owner-only database policies in backend/cloud.sql. Only configure sync.js with a project reference and publishable key after testing account isolation. Sessions stay in memory. Load an existing workspace once per signed-in session. Optional two-way sync uploads edits after 1.5 seconds and checks for newer revisions every 30 seconds while visible and idle. Conflicts pause syncing.

- Explore searches public Greenhouse and Lever boards and ranks titles by overlap with the target role and saved skills. Confirm availability on the employer site.
- Role match compares recognized terms with your resume. What If previews keyword coverage without changing your resume.
- Growth turns a missing skill into a weekly goal draft. Review the draft before saving.
- Applications supports drag and drop and status menus. Counts describe current stages, not historical conversion rates.

## Job catalog

Use `python backend/discover.py` for employer discovery from Simplify’s [internship](https://github.com/SimplifyJobs/Summer2027-Internships) and [graduate](https://github.com/SimplifyJobs/New-Grad-Positions) directories. Optionally run `python backend/expand.py` after initializing the catalog to verify extra Greenhouse employers from [Open ATS Feed](https://github.com/veresk06/open-ats-feed) under its [MIT license](backend/open-ats-feed.LICENSE). Review `backend/boards.json`. Candidate boards without current postings are omitted from search. Ashby availability varies.

Run `python backend/catalog.py` from the project root to refresh the separate SQLite file `backend/catalog.db` and export `employers.js` and `jobs.json` for static hosting. Each successful board replaces its previous listings atomically. Failed boards retain their last successful snapshot for up to 24 hours in the export. No profile or resume data enters the catalog.

Explore uses the exported catalog and flags snapshots older than 24 hours. A selected employer can be checked live on Greenhouse, Lever or Ashby. Failed live checks fall back to saved listings with a warning. Details and filters use the snapshot. Graduation years and pay ranges are text matches, sponsorship is based on explicit phrases, and experience is inferred from titles. Check the linked posting. Duplicates are merged by canonical URL or by identical normalized employer, role and nonempty location across providers. Similar roles can be merged and aliases can survive.

The workflow is scheduled for 03:17 and 15:17 UTC on the GitHub default branch with Actions enabled and write access. It discovers new boards before refreshing known employers, checks up to 40 additional candidates on Sunday mornings, and runs search tests before updating repository files. Discovery errors in the internship directories do not block known boards. For local expansion run `python backend/expand.py --limit 40` after the initial refresh, followed by `python backend/export_jobs.py`. Hosting must separately deploy the updated files. Failed refreshes below 75% responding sources preserve the previous export. Exports with at least 1,000 previous roles are also protected against drops exceeding 25% in either board count or role count. Run `python -m unittest discover -s backend -p test_catalog.py` for fixture checks.

## IBM SkillsBuild AI Builders Challenge

Beyond Apply was submitted and published for the July 2026 IBM SkillsBuild AI Builders Challenge. The challenge version frames Beyond Apply as an AI-assisted career readiness coach for students.

Challenge materials:

- [Published Challenge Page](https://aibuilderschallenge-bobhub.bemyapp.com/#/projects/6a640b7cc60ad6cff6085095)
- [Product Walkthrough Video](https://raw.githubusercontent.com/jasonbinong/beyond-apply/main/assets/nexus-ai-ibm-walkthrough.webm)
- [IBM SkillsBuild Credential](https://www.credly.com/badges/148ff22f-6c4f-4d73-bdac-06cd532d004d)
- [IBM AI Builders Submission Notes](IBM_AI_BUILDERS_SUBMISSION.md)
- [IBM Walkthrough Video Script](IBM_WALKTHROUGH_VIDEO_SCRIPT.md)
- [IBM Submission Checklist](IBM_SUBMISSION_CHECKLIST.md)

Challenge pitch:

> Beyond Apply helps college students turn scattered internship preparation into a trackable career workspace with readiness scoring, skill-gap analysis, priority alerts, and weekly next actions.

## Live Links

- [Live App](https://jasonbinong.dev/beyond-apply/)
- [Backend Health Check](https://nexus-ai-api-upkl.onrender.com/health)
- [Portfolio Case Study](https://jasonbinong.dev/beyond-apply-case-study.html)
- [Portfolio](https://jasonbinong.dev/)

## Problem

Students often manage career preparation across scattered tools: job boards, spreadsheets, notes apps, resume drafts, calendar reminders, saved links, and disconnected advice. That makes it hard to know what is urgent, what proof is missing, and what to do next.

Beyond Apply turns that scattered workflow into a single dashboard where a student can track progress, save evidence, compare readiness, and generate a weekly action plan.

## What It Does

- Starts every new user with a blank workspace and guided onboarding
- Starts from a clean workspace so students enter their own real career data
- Tracks applications, certifications, projects, networking, interviews, skills, goals, and resume notes
- Scores career readiness from workspace activity and proof
- Compares saved skills against a target role
- Generates priority alerts for overdue items, thin pipelines, missing project links, and role-fit gaps
- Produces weekly action plans with priority, reason, timing, and next steps
- Exports and imports workspace snapshots as JSON
- Connects a GitHub Pages frontend to an optional FastAPI backend on Render

## Privacy And First-Run Behavior

Beyond Apply should never open with a real person's profile as the default workspace.

- New users start with blank profile fields
- Name, email, major, target role, graduation, and weekly hours are not prefilled
- The public app opens blank so no personal profile, role, email, or application data is prefilled
- Local mode stores data in the user's browser with `localStorage`
- Backend mode syncs workspace data only when the Render API is selected or detected
- The live backend reset endpoint clears the shared workspace used for public testing

## Project Snapshot

| Area | Details |
| --- | --- |
| Status | Flagship portfolio product and startup exploration |
| Users | College students preparing for internships and early-career roles |
| Frontend | HTML, CSS, JavaScript, localStorage |
| Backend | Python, FastAPI, SQLite |
| Deployment | GitHub Pages frontend, Render backend |
| Core Product Value | Career workspace, readiness scoring, and next-step planning |

## Product Walkthrough

![Beyond Apply product walkthrough](assets/nexus-ai-product-walkthrough.gif)

## Feature Modules

| Module | Purpose |
| --- | --- |
| Dashboard | Shows readiness score, alerts, recent activity, deadlines, and next actions |
| Onboarding | Helps a first-time user set target role, major, graduation, weekly focus hours, and primary goal |
| Applications | Tracks company, role, status, deadline, link, and next action |
| Certifications | Tracks provider, progress, target date, and credential links |
| Projects | Stores project stack, stage, public links, and impact statements |
| Networking | Tracks people, organizations, status, follow-up dates, and message context |
| Interviews | Tracks target roles, companies, interview type, date, and practice focus |
| Skills Lab | Stores skills, confidence levels, categories, and proof |
| Resume | Saves resume notes and generates coaching suggestions from workspace data |
| Goals | Tracks career goals, categories, progress, deadlines, and next steps |
| Case Study | Documents the product problem, system design, roadmap, and build evidence |

## Architecture

```mermaid
flowchart LR
  A[Employer boards] --> B[Python catalog refresh]
  B --> C[Validated jobs.json]
  C --> D[Browser search and ranking]
  D --> E[Related roles]
  D --> F[Application tracker]
  F --> G[Browser storage]
  F -. Optional API .-> H[FastAPI]
  H --> I[SQLite]
```

The app works in two modes:

- `Local mode`: uses browser `localStorage` and can be opened directly from GitHub Pages.
- `API mode`: connects to the Render backend for CRUD operations, readiness analytics, reports, import/export, and reset.

## Backend API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Verify API status, version, configured origins, and collections |
| `GET` | `/snapshot` | Return full workspace state |
| `GET` | `/analytics/readiness` | Return readiness score and target-role skill gap analysis |
| `GET` | `/workspace/report` | Return backend-generated summary, alerts, weekly actions, readiness, and skill gaps |
| `PUT` | `/profile` | Update profile fields |
| `PUT` | `/resume` | Update saved resume notes |
| `GET` | `/{collection}` | List records in a workspace collection |
| `POST` | `/{collection}` | Create a record |
| `PUT` | `/{collection}/{item_id}` | Edit a record |
| `DELETE` | `/{collection}/{item_id}` | Delete a record |
| `POST` | `/workspace/import` | Import a JSON workspace snapshot |
| `DELETE` | `/workspace/reset` | Clear the workspace |

Supported collections: `applications`, `certifications`, `projects`, `skills`, `networking`, `interviews`, and `goals`.

## Tech Stack

- HTML
- CSS
- JavaScript
- Python
- FastAPI
- SQLite
- Render
- GitHub Pages

## What Reviewers Should Notice

- Full-stack product direction with a usable frontend and deployed backend
- Blank first-run workflow instead of personal default data
- CRUD API design for career-workspace collections
- Relational data modeling with SQLite
- Readiness analytics tied to applications, skills, projects, goals, networking, and deadlines
- Product thinking around student career workflows
- Clear roadmap toward authentication, PostgreSQL, private accounts, and real AI coaching

## Run Locally

Open the static app:

```bash
python -m http.server 8070
```

Then visit:

```text
http://127.0.0.1:8070/
```

Run the backend:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Then visit:

```text
http://127.0.0.1:8000/docs
```

See [backend configuration](DEPLOYMENT.md#connect-frontend-to-backend) for optional local API access.

## Tests And Checks

Run the backend API contract test:

```bash
python -m pytest backend/test_api_contract.py
```

Run the SQLite smoke test:

```bash
python backend/smoke_test.py
```

Check the deployed backend:

```text
https://nexus-ai-api-upkl.onrender.com/health
```

## Portfolio Materials

- [Architecture](ARCHITECTURE.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Auth and PostgreSQL Plan](AUTH_POSTGRESQL_PLAN.md)
- [Roadmap](ROADMAP.md)
- [Presentation Script](PRODUCT_WALKTHROUGH_SCRIPT.md)
- [Walkthrough Video Script](PRODUCT_VIDEO_SCRIPT.md)
- [Resume Entry](RESUME_ENTRY.md)
- [Security Policy](SECURITY.md)
- [Privacy Notes](PRIVACY.md)

## Roadmap

- Add authentication with Clerk or Firebase
- Move production persistence from SQLite to PostgreSQL
- Add private user accounts and role-based access controls
- Connect CareerLens recommendations into Beyond Apply skill planning
- Add LLM-powered resume feedback and weekly coaching
- Add frontend unit tests and broader backend coverage
- Add mentor/peer feedback workflows

## Explore

For You matches title terms against the saved target and skills in the browser. It gives extra weight to target words, excludes tracked URLs, and limits internship targets to internship titles. Saved searches store filters only. Restoring a search opens All jobs.

Read job description and Compare resume request a posting directly from Greenhouse or Lever. Up to 20 descriptions remain in tab memory until refresh. The employer link is available when a description cannot load. Matching employer icons are bundled from [Simple Icons](https://github.com/simple-icons/simple-icons) with the [license](assets/brands/LICENSE.txt). Other cards use initials.

### Hiring insights

Explore counts each recognized skill once per available job description in the filtered results. Selecting a skill narrows the current search. Keyword coverage compares those mentions against the saved resume locally. Mentions can include preferred skills and are not a hiring prediction. The vocabulary in skills.js is shared with the Python importer. Keep existing indexes stable when extending it.

Published filters use the original publication timestamp when provided, never the feed refresh or last update. Missing dates stay visible in unrestricted searches. Work arrangements come from the provider field or explicit labels in the title or location. Missing or conflicting labels stay unspecified. New live-only listings may lack these fields until the next catalog import.

## Market Intelligence

Select Internships and a skill to open the corresponding Explore results. Counts describe the catalog snapshot and depend on coverage of employer boards and skill extraction. They do not measure historical trends.

Find similar roles ranks listings by cosine similarity using binary TF-IDF weights for title words and skill IDs. Scores describe posting similarity, not hiring odds. Run `node test-intelligence.cjs` and `node test-search.cjs` to check the catalog and search behavior.


## Architecture and decisions

```mermaid
flowchart LR
 A[Employer APIs] --> B[SQLite] --> C[Static catalog] --> D[Browser search]
 D --> E[Local workspace]
 E -->|Opt in| F[Supabase RLS]
```

A partial provider outage should never empty the catalog. Volume checks protect the previous export. Cloud writes use the last loaded revision so conflicting edits pause autosave instead of silently replacing newer work.
