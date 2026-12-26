# Privacy Notes

Beyond Apply is designed around student control of career data.

## Public App

Workspace data uses localStorage by default. Anyone using the same browser profile and origin can access it. Optional Supabase backups include the workspace, résumé, applications and notes. Automatic uploads require explicit consent per tab session. Sign-out stops uploads but leaves this browser’s local copy intact. Load the existing cloud copy once on each device before enabling autosave. Visible, idle tabs check every 30 seconds for newer revisions. Conflicts pause syncing. Role match drafts remain in the tab unless you explicitly save related information, such as a goal.

Broad searches use the public catalog on the hosting site. A live employer check or description request can contact Greenhouse or Lever directly. These requests do not include your resume or profile. The site also loads fonts and PDF libraries from external providers.

## Local Backend Mode

When the FastAPI backend is explicitly configured and running locally, Beyond Apply stores workspace data in a local SQLite database at:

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

Beyond Apply should only collect data needed to help students organize career preparation and make better decisions.
