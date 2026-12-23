# SimpleSDD · Simple spec-driven development for vibe coders

For new and existing projects

✓ You vibe code as usual<br>
✓ The specs update automatically<br>
✓ You confirm specs and control your project

![Vibe code as usual: chat with your AI agent, try the result, change it. The spec is updated automatically. Confirm it in the dashboard when you want.](docs/daily.svg)

**Confirm when you want.** You do not read the code. You read what your product does, and you confirm it with one click.

**The specs are always live.** Your agent renews them with every change, so they never get old. A changed spec loses your confirmation.

**The dashboard shows how many are confirmed.** To open it, ask in chat, “Open my SimpleSDD dashboard.”

[![The dashboard of the example “Chat App”. 6 of 10 specs are confirmed. “Friends” and “Add a friend” have a green check mark. “Find a friend” is yellow: it changed since the confirmation, from “by name” to “by phone number”. “Remove a friend” is new and gray.](docs/shot-specs.png)](https://simplesdd.dev/dashboard.html)

[![The map with one spec open. “Block” has a blue frame, and its spec stands right under it. It is yellow and shows the words that changed.](docs/shot-map-spec.png)](https://simplesdd.dev/dashboard.html)

[Try the example dashboard →](https://simplesdd.dev/dashboard.html) · No sign-in

**The top row** shows how many specs you confirmed, how many spec items an end-to-end test covers, and which AI models built them.

**A spec group is on top.** One sentence says what its spec items are for. You confirm it like a spec item. Click its title to fold the group.

**Click the title of a spec item** to read the full spec. Click the gray check on the right to confirm it. It turns green and shows **You**. Click again to undo.

**Chosen by the agent** lists what your agent decided and you did not ask for. To change one, say so in chat.

**Under each spec item** you see which AI model built it and at which effort. **✓ E2E** means an end-to-end test covers it: a test that uses the product as a person would. **No E2E** means none does.

**The tabs.** **Specs** shows what your product does. **Visuals** shows tables and pictures that explain several specs at once. **Architecture** shows what you cannot see in the product: where it runs, what is kept, who can get in and what it costs. **Constitution** shows the rules you set for your agent.

**See the specs as a map.** Above the specs, switch from **List** to **Map**. Each spec is a dot: green is confirmed, gray is new, yellow has changed since you confirmed it. A question mark means that you cannot confirm it yet. Gray lines join a spec to its group, blue lines to the specs that it names. Point at a dot to see what belongs together. Click it: its spec opens beside it, and you can confirm it there.

**A visual is the quickest to confirm.** One table, picture or animation shows what several specs say, like who can do what. One click confirms it and every spec listed under it, also the details that the visual leaves out. Your agent offers a visual when it helps. You can also ask: “Show me this as a table.” When one of its specs changes, the visual asks for a new confirmation and shows what changed.

**Review changes.** **New** means that you have not confirmed it yet. **Changed** means that the text changed since you confirmed it, and the card shows how. Confirmed items that disappeared are listed too.

**Set your rules in chat.** Type `simplesdd-constitution`. Your agent reads the project and suggests short, numbered rules. Reply “1 and 3” to save just those two.

<details>
<summary>How do I refresh the dashboard?</summary>

Ask in chat again, “Open my SimpleSDD dashboard.” Your agent runs `npx @simplesdd/cli dashboard`. You can also run it in your project folder.

This browser saves the last text you confirmed for this page. Clearing browser data can remove confirmations and saved text. Confirming an item leaves the repo untouched.

Older dashboards saved only the date of confirmation. You can compare changes once this dashboard has saved the text.

</details>

<details>
<summary>How do specs fit together?</summary>

In the Pet Store example, **Shopping for pet food** is a spec group. One sentence says what it is for. It has no details of its own. **Store pickup** is one spec item and holds the exact behaviour. Confirm each separately. Changing one keeps the other’s confirmation.

One file holds one spec group and its spec items. A spec item that stands alone needs no group. Each `##` title must be unique in the project. For a spec item in a group, the agent puts `Parent:` and the group’s exact title before the summary.

```markdown
## Store pickup
<!-- id: store-pickup -->

Parent: Shopping for pet food

> Shoppers can reserve a bag of food for free. The store holds it for 24 hours. A bag that nobody collects goes back on sale.

### Chosen by the agent
- A shopper can reserve one bag at a time.
- Shoppers must leave a phone number.

### Details
- Food that is out of stock cannot be reserved.
- The store uses the phone number only for that order.
- Shoppers see the pickup deadline in the store’s local time.
```

`### Chosen by the agent` lists what your agent decided and you may want to change: money, times, who sees what. If there is nothing to list, the heading is left out.

The optional ID lets the dashboard follow a spec through a rename. The agent keeps one row per spec in `simplesdd/specs/INDEX.md`.

```markdown
| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Store pickup | shopping.md | src/pickup/ | Fable 5.2 (high) | e2e/pickup.spec.ts |
```

**Built by** is the AI model and the effort that last changed the code. **E2E** is the end-to-end test that covers the spec, or `-` when there is none. Your agent fills in both.

[See the Pet Store files](examples/pet-store/)

</details>

<details>
<summary>How do I add, change or remove a rule?</summary>

**With your agent.** Type `simplesdd-constitution` in the project chat. Your agent shows the exact wording before and after each proposed change. Pick changes by number, ask for a revision or say “none”.

**In a terminal.** Run `npx @simplesdd/cli constitution` in your project to add, edit or remove a rule without AI. You can pick a starter rule by number. Check the preview and type `yes` to save.

**You decide.** Your constitution starts empty. A good rule is a promise that holds in the whole product, whatever you build next: “Never sell more bags than the store has in stock.” Keep each rule short. There is no limit on the number of rules.

**Your agent compares.** With each proposal it says what in your product breaks the rule today. If you add the rule, the spec or the architecture topic says so until that is fixed.

The workflow tells your agent to wait for your consent before changing a rule or making an exception. It does not lock the file.

**Watch for changes.** In the Constitution tab, choose “Remember these rules” to save a copy in this browser. An updated dashboard shows any changes to the rules, even if someone edited the file directly.

</details>

<details>
<summary>What goes in each file?</summary>

**Constitution.** You decide what must always hold. Pet Store has a rule in `CONSTITUTION.md` that it can never sell more bags than it has in stock.

**Specs.** Your agent writes the exact behaviour in `specs/`. The store holds a bag for 24 hours, then puts it back on sale.

**Architecture.** `ARCHITECTURE.md` answers what you cannot see in the product: where it runs, what is kept, who can get in, which companies get data and what costs money. At Pet Store a copy of the data is made every night, and the server costs about 12 € a month. Your agent keeps it current and leaves out secrets.

An architecture topic has the same format as a spec: a `##` title, an optional ID, a summary, `### Chosen by the agent` and `### Details`. It needs no parent or index.

**Visuals.** A table or a picture that explains several specs stands in `visuals/`, one file each. The file names the specs that it explains. Pet Store shows in one table what happens to a bag from reservation to pickup.

**Decisions.** What you tried and dropped stands in `decisions/INDEX.md`, one row for each choice, with the reason. Pet Store tried 48-hour holds. Walk-in shoppers found empty shelves, so the store switched to 24 hours.

</details>

## Commands

| You want to | Do this | New project | Existing project |
| :--- | :--- | :---: | :---: |
| Install SimpleSDD | Terminal: `npx @simplesdd/cli init` | ✓ | ✓ |
| Create specs from your code | Chat: “Write specs for what this project already does.” | – | ✓ |
| Build something and get its spec | Chat: “Add a button” | ✓ | ✓ |
| Open the dashboard | Terminal: `npx @simplesdd/cli dashboard`<br>Chat: “Open my SimpleSDD dashboard.” | ✓ | ✓ |
| Set your rules | Chat: `simplesdd-constitution` | ✓ | ✓ |
| Update SimpleSDD | Terminal: `npx @simplesdd/cli@latest update` | ✓ | ✓ |

Run the commands in your project folder. They need Node.js 18 or newer. SimpleSDD never commits.

## Why not Spec Kit or OpenSpec?

**They start with a spec.** The default feature workflows in Spec Kit and OpenSpec ask for a spec, a plan and a task list before the code.

**With SimpleSDD,** you chat and try. Your agent writes and updates the specs and architecture. You confirm them when you want.

<details>
<summary>Compare SimpleSDD, Spec Kit and OpenSpec</summary>

| | SimpleSDD 0.1 | Spec Kit 1.5 | OpenSpec 2.4 |
| :--- | :--- | :--- | :--- |
| Install | `npx @simplesdd/cli init`, or paste one prompt | A Python CLI, then `specify init` | A CLI, then `openspec init` |
| You need | An AI agent. Node.js 18+ for the command | Python 3.11+ and uv, pipx or pip | The install script, or Node.js 22.20+ with npm |
| Commands to learn | Plain words work | 9 commands. The short path uses 5. One terminal command can run 4 of them in order | Plain words work. 7 skills by default, 13 in all |
| One feature is | One block in the file of its spec group, or in its own file | A feature folder. The `lean` preset uses 3 files | A change folder with a proposal, design, tasks and spec changes. The agent archives it after updating the specs |
| Plan and task list before code | No | Yes | Yes |
| Specs stay current in one place | Yes | The team chooses how to keep specs current | Yes |
| How the agent finds specs | `specs/INDEX.md` | The active feature folder | `openspec list --specs` |
| Project rules | You choose the rules. Your agent can draft them | A constitution with principles, sections and governance | `context` and `rules` in `config.yaml` |
| Remembers rejected options | Yes, for the whole project | Inside one feature folder | Inside one change folder |
| Dashboard | A local page. It comes with the install | Not built into the standard workflow | `openspec view` in the terminal |
| Format checks | `npx @simplesdd/cli check` | Scripts check required files. The agent checks the content. | `openspec validate` |
| Agents | Any that reads `AGENTS.md` or its own instruction file | 41 named agents, plus `generic` for other agents | 45 named tools in the support table, plus `agents` for other tools |

Checked on 2026-12-22 against [Spec Kit](https://github.com/github/spec-kit) 1.5.1 and [OpenSpec](https://github.com/Fission-AI/OpenSpec) 2.4.2. Something wrong or out of date? Open a pull request.

</details>

## Install once

Works with any AI coding agent: **Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, Windsurf** and any other that follows project instructions and edits files.

With Node.js 18 or newer, run this in your project folder or ask your agent to run it.

```sh
npx @simplesdd/cli init
```

Start a new chat in the same project and ask for a feature as usual.

**One install.** The dashboard comes with it. There is nothing more to install.

<details>
<summary>What files change?</summary>

```text
simplesdd/
  WORKFLOW.md          Instructions for the agent
  CONSTITUTION.md      The rules you choose
  ARCHITECTURE.md      Where it runs, what is kept, what it costs
  specs/INDEX.md       Specs with their code, model and e2e test
  visuals/README.md    How the agent makes tables and pictures
  decisions/INDEX.md   What you tried and dropped
```

`init` adds two lines to `AGENTS.md`, creating it if needed. It also updates existing `CLAUDE.md`, `.claude/CLAUDE.md` and `GEMINI.md` files unless they import `AGENTS.md` or already point to the workflow.

Your agent adds files like `specs/shopping.md` as you work. SimpleSDD never commits.

</details>

<details>
<summary>How do I connect another agent?</summary>

If your agent skips `AGENTS.md`, ask it to add this line to its project instructions. Then start a new chat.

> Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.

</details>

<details>
<summary>Install with a prompt instead</summary>

Copy this prompt and paste it into the chat with your agent. Only the dashboard needs Node.js 18 or newer.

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

## Update or remove

<details>
<summary>Update · npx @simplesdd/cli@latest update</summary>

```sh
npx @simplesdd/cli@latest update
```

**Replaces** `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md`, including local edits. Keep your rules in `CONSTITUTION.md`.

**Repairs** `simplesdd/specs/INDEX.md` if a required column is missing (`Spec`, `Code`, `Built by` or `E2E`), and `simplesdd/decisions/INDEX.md` if `Why` is missing. Existing rows and older columns stay. If either index, `CONSTITUTION.md` or `ARCHITECTURE.md` is missing, the command restores its starter file.

**Leaves alone** existing project rules, architecture, specs, visuals, decisions, agent instructions and app code.

</details>

<details>
<summary>Remove SimpleSDD and keep your code</summary>

1. Remove the `## SimpleSDD` heading and the instruction below it from each agent file that received them. Delete `AGENTS.md` only if SimpleSDD created it and nothing else is in it.
2. Move `simplesdd/` outside the repo to keep your history, or delete it to remove the workflow, rules, architecture, specs and decisions.
3. Optionally delete the dashboard file in `~/.cache/simplesdd/` and clear its browser data. Your app and tests stay in place.

</details>

[Installation guide](INSTALL.md) · [Version 0.1.0.](CHANGELOG.md) · [MIT](LICENSE)
