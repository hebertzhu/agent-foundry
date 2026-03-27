# Workflow Session Drafts

Draft workflow session runs belong here.

Keep drafts honest: a real blocked or failed host session can still become committed evidence later, but it must never be rounded up into a success.

Use `python scripts/scaffold_workflow_session_run.py ...` to create a draft, fill it from real host behavior, then validate and promote it with:

```bash
python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<run-id>
python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<run-id> --promote-target workflows/runs
```
