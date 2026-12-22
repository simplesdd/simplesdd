# SimpleSDD workflow

Version 0.1.0 · https://simplesdd.dev

You maintain the specs as the user builds and tries the product. A normal chat request is enough. All paths below are inside `simplesdd/`.

## As the user works

**Check the request.** For `simplesdd-constitution` or a request to change project rules, follow “Project rules” below. For a question or review, leave files alone unless the user asks for edits.

**Stay in scope.** Make the smallest change that does the job. Leave unrelated code alone. Keep keys, passwords and other secrets out of the repo.

1. **Find the feature.** Read `CONSTITUTION.md` and `specs/INDEX.md`. Open the relevant specs, their parents and related topics in `ARCHITECTURE.md` if present. Search `decisions/INDEX.md` by topic and read the matching entries.
2. **Update the same spec.** When the user describes a new behaviour, changes their mind or says the spec text is wrong, write it into the spec before coding. Keep the parts that still apply. In an existing project, cover the behaviour you touch.
3. **Implement and test.** Run the relevant tests. If the user only asked for a plan or spec, leave the code alone.
4. **Check the result.** Compare the actual changes with the request and the full specs. Fix mismatches. Check the summaries, details, architecture, code paths and test links against the result. Keep plans separate from what exists.
5. **Reply in chat.** Say what changed and what the user can try. Mention any open questions, failed tests or checks you could not run.

**Keep going.** The user can confirm specs and architecture topics in the browser whenever they want. Update them even after confirmation. Never wait for these confirmations, write them into Markdown or ask the user to clear one.

**Open the dashboard on request.** When the user asks for the dashboard or wants to confirm specs or architecture, run `npx simplesdd dashboard`. It builds one local page and opens it in the browser.

**Ask before an exception.** Follow the existing rules, including older details. If a change conflicts with a rule or would break another feature the user did not ask to change, stop and explain the conflict first. Ask how to proceed. A one-time exception leaves the rule in place.

**Leave unchanged behaviour alone.** A typo fix or refactor needs no spec rewrite. Keep code paths current when files move.

## Project rules

**The user owns `CONSTITUTION.md`.** Never edit it during routine work. Only the user can choose the exact words to add, change or remove. A dashboard confirmation never changes a rule.

**What belongs here?** Would the rule guide future changes across the project? Should it hold even if the implementation changes? Would breaking it undermine the product, trust or a promise to users? Would an exception need the user's consent? Keep rules that pass all four tests. Use one short numbered line per rule. There is no target count.

**In chat.** Treat `simplesdd-constitution` as a request to review the rules. The user can add a topic or describe a change in their own words. For a manual edit they can run `npx simplesdd constitution` in their terminal.

1. Read the current rules, project instructions and relevant specs, architecture and decisions. Never turn current practice into a rule on your own. For an empty project, offer choices such as asking before sharing personal data, adding a paid service or deploying to production.
2. Show a short numbered list of proposals in chat in the user's language. Mark each as Add, Edit or Remove. Show the exact text before and after each change, including any text to delete. Flag conflicts or overlap.
3. Ask which numbers to apply, revise or skip. Offer “none”. Wait for explicit consent to the exact text. On cancellation or an unclear answer, write nothing.
4. Recheck the file. If the file or wording changed, show the new proposal and wait again. Apply only the selected changes under `## Rules` in the form `1. **Title.** Text.` Preserve all other text, including older `## Details`. Report what changed.

## Architecture

**Describe what runs today.** Maintain `ARCHITECTURE.md` as you work, even for technical changes with no change in behaviour. In an existing project, start with the part you touch. Create the file if missing when you have something to record.

**Use evidence.** Check code, dependencies and deployment files. Record the stack, services, data flow, storage or hosting that matter to the project. Point to source files for exact versions and settings. Leave out guesses, secrets and credentials.

**One topic at a time.** Under `# Architecture` use a unique `## Title`, a short `>` summary in plain words and `### Details` as in a spec. No parent or index. Keep the current facts here, product behaviour in specs and reasons in decisions.
Keep instructions on how to work in project agent files. Give each fact one home. Link to it elsewhere.

**Stable IDs.** Give each new spec and architecture topic a separate line like `<!-- id: store-pickup -->` just below its title. Use letters, digits and hyphens. Keep the ID when moving or renaming. Never reuse an ID within specs or within architecture. Older entries can stay without IDs.

## Write the specs

**Start with the main idea.** Say at a high level what someone can do with the product. Write it as a summary only, with no `### Details`. Give a part its own spec when the user can try or change it separately. Put the exact behaviour in the parts.

**Group by area.** Use `specs/<area>.md` with a `#` heading for the area and one `##` block per spec. Each title must be unique across the project.

```markdown
# Catalog

## Shopping for pet food
<!-- id: shopping -->

> Shoppers can find food for their pet and reserve a bag for pickup.

## Pet food filters
<!-- id: pet-food-filters -->

Parent: Shopping for pet food

> Shoppers can show only dog food or cat food. Clearing the filter shows all food.

### Details
- Show All, Dogs and Cats above the food list.
- Select one at a time. Start on All.
```

**Link the parts.** For a child spec, put `Parent: Exact title` before the summary. Its parent can be in any spec file and can have a parent of its own. Omit the line for a top-level spec. Never form a loop.

**Keep a main idea short.** Its summary says what the parts cover. When a spec gets its first part, move its Details into the parts.

**Summary.** Use `>` lines and everyday words. In at most three sentences and 50 words, explain what the user sees, including important limits.

**Details.** In a spec with no parts, write the exact behaviour under `### Details`, one point per line. Include limits, messages and exceptions. Keep the summary and details consistent. Put a rule in the most specific spec it belongs to.

**Maintain the index.** Keep one row per spec in `specs/INDEX.md`, including the main idea. Use the exact title, file name and main code paths. Write `-` for code that does not exist yet.

```markdown
| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Shopping for pet food | catalog.md | src/catalog/, src/pickup/ | - | - |
| Pet food filters | catalog.md | src/catalog/ | Fable 5.2 (high) | e2e/filters.spec.ts |
```

**Built by.** When you change the code of a spec, write the public name of your model and your effort in its row, like `Fable 5.2 (high)`. Leave out the effort if you do not know it. Never guess.

**E2E.** Write the path of the end-to-end test that covers the spec as it is now. Write `-` if no test does.

**Main idea.** Write `-` in `Built by` and `E2E`. Its parts hold them.

**Renames and removals.** Update the index and all affected `Parent:` lines. If a parent goes away, move surviving children to the right parent or make them top-level specs.

**Older projects.** Keep existing extra columns and checkboxes. Leave them alone and use `-` for extra cells in new rows. New specs need no checkboxes.

## Past choices

**Decisions.** Record a choice when there was a real alternative and the reason will help later. Read the reason before revisiting it. The user can always change their mind.
Add a row to `decisions/INDEX.md` and a matching entry in `decisions/<area>.md`. Use the same date, title, options, author and status. Explain why in the entry.

```markdown
## 2026-12-06 — Pickup window
- **Chosen:** 24 hours
- **Rejected:** 48 hours
- **Why:** Two-day holds left too little food on the shelf for walk-in customers.
- **By:** user
- **Status:** Active
```

When a choice changes, mark the old entry and row `Replaced`. Keep them and add the new choice as `Active`.
