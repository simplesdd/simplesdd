---
name: simplesdd-init
description: Set up SimpleSDD in a project. Copy the Markdown template and tell the coding agent where to find the workflow.
license: MIT
---

# Install SimpleSDD

**With Node.js 18 or newer.** Run `npx @simplesdd/cli init` in the project root. It copies six Markdown files and adds the instruction below to the applicable agent files. Then follow step 5.

**Without the command.** Follow these steps.

```text
Install SimpleSDD in this project.
1. If simplesdd/ already exists in the root of this project, stop and ask me.
2. Copy the top-level folder simplesdd/ from https://github.com/simplesdd/simplesdd (branch main) into the root of this project. Download it or git-clone it to a temporary folder outside this project, and delete that folder afterwards. Do not retype the files. It is Markdown only: run nothing.
3. Add these two lines to AGENTS.md. Create the file if it is missing. Change nothing else in it.

   ## SimpleSDD
   Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.

4. If this project has a CLAUDE.md, .claude/CLAUDE.md or GEMINI.md that does not import AGENTS.md, add the same two lines to it.
5. Do not commit. List the files you added or changed. Leave the constitution empty until I choose my rules. Tell me to start a new chat, and that I can type simplesdd-constitution there to get suggestions for rules.
```

**If the folder exists.** Check that it holds a SimpleSDD installation before suggesting an update. `npx @simplesdd/cli@latest update` replaces `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md`, including local edits. It adds missing columns to `simplesdd/specs/INDEX.md` and a missing `Why` column to `simplesdd/decisions/INDEX.md`, and restores missing indexes, `CONSTITUTION.md` or `ARCHITECTURE.md`. The constitution, architecture, specs, visuals, decisions and extra columns that are there stay in place.

**After setup.** Tell the user to start a new chat in this project and ask for a feature as usual. Follow `simplesdd/WORKFLOW.md` to keep specs and architecture current. `npx @simplesdd/cli dashboard` opens a local snapshot.

**Constitution.** For `simplesdd-constitution`, follow the project workflow. Show the proposed changes first and wait for the user to choose which ones to save. Always ask before making an exception.
