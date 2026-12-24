# IBM SkillsBuild AI Builders Challenge Submission

## Project Title

Nexus AI: Career Readiness Coach for College Students

## Submission Deadline

July 31, 2026 at 11:59 PM ET

## One-Sentence Pitch

Nexus AI helps college students turn scattered internship preparation into a trackable career workspace with readiness scoring, skill-gap analysis, priority alerts, and weekly next actions.

## Problem

Students often manage internship preparation across job boards, spreadsheets, notes apps, resume drafts, saved links, and disconnected advice. That makes it difficult to know which applications need attention, which skills are missing, which projects prove readiness, and what to do next each week.

## Target User

College students preparing for internships, fellowships, and early-career roles, especially students who are building portfolios while balancing classes, certifications, networking, and applications.

## Solution

Nexus AI gives students one workspace for:

- Applications
- Certifications
- Projects
- Networking
- Interview preparation
- Skills
- Resume notes
- Goals

The system converts that workspace data into:

- Career readiness score
- Priority alerts
- Target-role skill gaps
- Resume coaching checklist
- Weekly career action plan
- Backend-generated workspace report

## AI Builder Angle

Nexus AI is designed around AI-assisted decision support. The current version uses transparent rule-based coaching logic so students can see why each recommendation appears. The next version can connect IBM Granite or watsonx to generate natural-language coaching while keeping the same evidence-based structure.

This approach keeps the AI accountable: recommendations are tied to visible student data such as target role, skills, project proof, application status, networking activity, and deadlines.

## How The App Works

1. A student starts with a blank workspace.
2. The student saves a target role, major, graduation timeline, and weekly focus hours.
3. The student adds applications, certifications, projects, skills, networking contacts, interviews, goals, and resume notes.
4. Nexus calculates readiness signals from the workspace.
5. The dashboard shows priority alerts, skill gaps, analytics, coaching cards, and weekly next actions.
6. The student can export a workspace snapshot or connect to the FastAPI backend for persistent CRUD workflows.

## Tech Stack

- HTML
- CSS
- JavaScript
- Python
- FastAPI
- SQLite
- Render
- GitHub Pages

## Current Links

- Live app: https://jasonbinong.github.io/beyond-apply/
- Backend health check: https://nexus-ai-api-upkl.onrender.com/health
- GitHub repository: https://github.com/jasonbinong/beyond-apply
- Portfolio case study: https://jasonbinong.github.io/nexus-case-study.html

## Walkthrough Video Requirements

- Publicly accessible video
- Maximum length: 3 minutes
- Structure: why, how, product walkthrough, impact

## Suggested Project Page Description

Nexus AI is an AI-assisted career readiness workspace for college students preparing for internships and fellowships. It helps students track applications, certifications, projects, networking, interviews, skills, resume notes, and goals in one dashboard. The app turns that data into readiness scoring, skill-gap analysis, priority alerts, and weekly action plans so students know what to do next. The current version uses transparent recommendation logic and a FastAPI plus SQLite backend, with a roadmap toward IBM Granite or watsonx-powered coaching.

## Judging Story

Nexus AI is not only a tracker. It shows how AI systems can support practical decision-making by turning user-maintained data into explainable recommendations. The product focuses on student impact, transparency, and usability: every alert and next step is tied to evidence the student can see and update.
