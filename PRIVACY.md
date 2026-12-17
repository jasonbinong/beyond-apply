# Privacy Notes

Nexus AI is designed around student control of career data.

## Public App

Workspace data uses localStorage by default. Anyone using the same browser profile and origin can access it. Demo sessions use sample data in memory. Role match drafts remain in the tab unless you explicitly save related information, such as a goal.

Live search contacts Greenhouse directly when requested. It retrieves employer listings and filters them locally. Comparing a listing requests its description by posting ID. These requests do not include your resume or profile. The site also loads fonts and PDF libraries from external providers.

## Local Backend Mode

When the FastAPI backend is explicitly configured and running locally, Nexus AI stores workspace data in a local SQLite database at:

```text
backend/nexus.db
```

This file is ignored by Git and should not be committed.

## User Control

Users can:

- Start a blank workspace
- Export a JSON snapshot
- Import a JSON snapshot
- Download resume notes
- Download a career plan
- Clear local browser data

## Responsible AI Direction

Future AI coaching features should:

- Explain why a recommendation was made
- Show which workspace data influenced the recommendation
- Avoid presenting career advice as a guaranteed answer
- Let users edit, ignore, or export recommendations
- Avoid collecting unnecessary personal data

## Data Minimization

Nexus AI should only collect data needed to help students organize career preparation and make better decisions.
