# Install SimpleSDD

Works with any AI coding agent: **Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, Windsurf** and any other that follows project instructions and edits files.

With Node.js 18 or newer, run this in your project folder or ask your agent to run it.

```sh
npx simplesdd init
```

Start a new chat in the same project and ask for a feature as usual.

**One install.** The dashboard comes with it. There is nothing more to install.

## What changes

```text
simplesdd/
  WORKFLOW.md          Instructions for the agent
  CONSTITUTION.md      The rules you choose
  ARCHITECTURE.md      How the system works
  specs/INDEX.md       Specs with their code, model and e2e test
  decisions/INDEX.md   Choices and rejected options
```

`init` adds two lines to `AGENTS.md`, creating it if needed. It also updates existing `CLAUDE.md`, `.claude/CLAUDE.md` and `GEMINI.md` files unless they import `AGENTS.md` or already point to the workflow.

Your agent adds files like `specs/orders.md` and `decisions/orders.md` as you work. SimpleSDD never commits.

<details>
<summary>See the output in a new repo</summary>

```text
SimpleSDD 0.1.0 is in this repo.

+ simplesdd/ARCHITECTURE.md
+ simplesdd/CONSTITUTION.md
+ simplesdd/decisions/INDEX.md
+ simplesdd/specs/INDEX.md
+ simplesdd/WORKFLOW.md
+ AGENTS.md

Next
1. Start a new chat and give your coding agent a task as usual.
2. Try the result. Your agent keeps the spec up to date as you make changes.
3. When you’re ready, say in chat: Open my SimpleSDD dashboard
Optional: type simplesdd-constitution in chat to draft your project rules.

The dashboard is included. There is nothing more to install.
Nothing was committed.
```

</details>

<details>
<summary>Install without Node.js</summary>

The prompt copies the Markdown files. The dashboard needs Node.js 18 or newer.

```text
Install SimpleSDD in this repo.
1. If simplesdd/ already exists in the root of this repo, stop and ask me.
2. Copy the top-level folder simplesdd/ from https://github.com/simplesdd/simplesdd (branch main) into the root of this repo. Download it or git-clone it to a temporary folder outside this repo, and delete that folder afterwards. Do not retype the files. It is Markdown only: run nothing.
3. Add these two lines to AGENTS.md. Create the file if it is missing. Change nothing else in it.

   ## SimpleSDD
   Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.

4. If this repo has a CLAUDE.md, .claude/CLAUDE.md or GEMINI.md that does not import AGENTS.md, add the same two lines to it.
5. Do not commit. List the files you added or changed. Tell me I can type simplesdd-constitution in chat to draft my own project rules. Leave the rules empty until I choose them.
```

</details>

<details>
<summary>How do I connect another agent?</summary>

If your agent skips `AGENTS.md`, ask it to add this line to its project instructions. Then start a new chat.

> Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.

</details>

<details>
<summary>What if I already have a project?</summary>

Your agent writes specs for the features it touches and records the architecture it can verify from the project. If `simplesdd/` already exists, `init` stops. Use the update command below for an existing installation.

</details>

## Simple spec-driven development for vibe coders

For new and existing projects

✓ You keep vibe coding as usual<br>
✓ The specs keep up with the code automatically<br>
✓ You confirm specs when you want

![Vibe code as usual: chat with your AI agent, try the result, change it. The spec is updated automatically. Confirm it in the dashboard when you want.](docs/daily.svg)

**Confirm the specs and you control your project.** You do not read the code. You read what your product does, and you confirm it with one click.

**The specs are always live.** Your agent renews them with every change, so they never get old. A changed spec loses your confirmation.

**The dashboard shows how many are confirmed.** To open it, ask in chat, “Open my SimpleSDD dashboard.”

[![Example dashboard with generic names. The top row shows 2 of 4 specs confirmed, 2 of 3 spec items with an end-to-end test, and a bar of the AI models that built them. One spec group holds three spec items.](docs/dashboard.png)](https://simplesdd.dev/dashboard.html)

[Try the example dashboard →](https://simplesdd.dev/dashboard.html) · No sign-in

**The top row** shows how many specs you confirmed, how many spec items an end-to-end test covers, and which AI models built them.

**A spec group is on top.** Its description sums up the spec items under it. You confirm it like a spec item. Click its title to fold the group.

**Click the title of a spec item** to read the full spec. Click the gray check on the right to confirm it. It turns green and shows **You**. Click again to undo.

**Under each spec item** you see which AI model built it and at which effort. **✓ E2E** means an end-to-end test covers it. **No E2E** means none does.

**Three tabs.** **Specs** shows what your product does. **Architecture** shows how it works, from hosting to data storage. **Constitution** shows the rules you set for your agent.

**Review changes.** Confirm each spec or architecture topic separately. Open an updated dashboard to see what’s new, what changed since you last confirmed it and which confirmed items disappeared.

**Set your rules in chat.** Type `simplesdd-constitution`. Your agent reads the project and suggests short, numbered rules. Reply “1 and 3” to save just those two.

<details>
<summary>How do I refresh the dashboard?</summary>

Ask in chat again, “Open my SimpleSDD dashboard.” Your agent runs `npx simplesdd dashboard`. You can also run it in your project folder.

This browser saves the last text you confirmed for this page. Clearing browser data can remove confirmations and saved text. Confirming an item leaves the repo untouched.

Older dashboards saved only the date of confirmation. You can compare changes once this dashboard has saved the text.

</details>

<details>
<summary>Where does the dashboard save files?</summary>

The command writes one offline HTML file under `~/.cache/simplesdd/` and prints its path. It reuses that path per project. To choose another location, run `npx simplesdd dashboard --out dashboard.html --no-open`.

</details>

<details>
<summary>How do specs fit together?</summary>

In the Pet Store example, **Shopping for pet food** is a spec group. Its description is the main idea: a short summary of what its spec items cover. It has no details of its own. **Store pickup** is one spec item and holds the exact behaviour. Confirm each separately. Changing one keeps the other’s confirmation.

Your agent can nest specs across files. A spec item can have spec items of its own. Then it is a spec group too. Each `##` title must be unique in the project. For a child spec, the agent puts `Parent:` and the parent’s exact title before the summary.

```markdown
## Store pickup
<!-- id: store-pickup -->

Parent: Shopping for pet food

> Shoppers can reserve a bag of food for free. The store holds it for 24 hours, then puts it back on sale.

### Details
- Reserve one bag only if it is in stock.
- Show the pickup deadline in the store’s local time.
- Release uncollected stock 24 hours after the reservation.
```

The optional ID lets the dashboard follow a spec through a rename. The agent keeps one row per spec in `simplesdd/specs/INDEX.md`.

```markdown
| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Store pickup | orders.md | src/pickup/ | Fable 5.2 (high) | e2e/pickup.spec.ts |
```

**Built by** is the AI model and the effort that last changed the code. **E2E** is the end-to-end test that covers the spec, or `-` when there is none. Your agent fills in both.

[See the Pet Store files](examples/pet-store/)

</details>

<details>
<summary>How do I add, change or remove a rule?</summary>

**With your agent.** Type `simplesdd-constitution` in the project chat. Your agent shows the exact wording before and after each proposed change. Pick changes by number, ask for a revision or say “none”.

**In a terminal.** Run `npx simplesdd constitution` in your project to add, edit or remove a rule without AI. You can pick a starter rule by number. Check the preview and type `yes` to save.

**You decide.** Your constitution starts empty. Include a rule if it should guide future work even when the technology changes and your agent must ask before making an exception. Keep each rule short. There is no limit on the number of rules.

The workflow tells your agent to wait for your consent before changing a rule or making an exception. It does not lock the file.

**Watch for changes.** In the Constitution tab, choose “Remember these rules” to save a copy in this browser. An updated dashboard shows any changes to the rules, even if someone edited the file directly.

</details>

<details>
<summary>What goes in each file?</summary>

**Constitution.** You decide what must always hold. Pet Store has a rule in `CONSTITUTION.md` that it can never sell more bags than it has in stock.

**Specs.** Your agent writes the exact behaviour in `specs/`. The store holds a bag for 24 hours, then puts it back on sale.

**Architecture.** Your agent records how the system works in `ARCHITECTURE.md`. At Pet Store, the shop and pickup page share one stock count. The agent links to the code or configuration and leaves out secrets and copies of settings.

An architecture topic has a `##` title, an optional ID, a short summary and `### Details`. It needs no parent or index.

**Decisions.** Your agent records choices and reasons in `decisions/`. Pet Store tried 48-hour holds. Walk-in shoppers found empty shelves, so the store switched to 24 hours.

</details>

## Update

```sh
npx simplesdd@latest update
```

**Replaces** `simplesdd/WORKFLOW.md`, including local edits. Keep your rules in `CONSTITUTION.md`.

**Repairs** `simplesdd/specs/INDEX.md` if a required column is missing (`Feature`, `Spec`, `Code`, `Built by` or `E2E`). Existing rows and older columns stay. If either index, `CONSTITUTION.md` or `ARCHITECTURE.md` is missing, the command restores its starter file.

**Leaves alone** existing project rules, architecture, specs, decisions, agent instructions and app code.

<details>
<summary>Show the installed version</summary>

```text
npx simplesdd version
simplesdd 0.1.0
This repo: simplesdd/WORKFLOW.md is version 0.1.0
```

</details>

## Remove

1. Remove the `## SimpleSDD` heading and the instruction below it from each agent file that received them. Delete `AGENTS.md` only if SimpleSDD created it and nothing else is in it.
2. Move `simplesdd/` outside the repo to keep your history, or delete it to remove the workflow, rules, architecture, specs and decisions.
3. Optionally delete the dashboard HTML file and clear its browser data. Your app and tests stay in place.

<details>
<summary>Which lines should I remove?</summary>

```markdown
## SimpleSDD
Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.
```

</details>
