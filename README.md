<div align="center">

<p><a href="https://simplesdd.dev"><img src="docs/favicon.svg" width="56" height="56" alt=""></a><br><b>SimpleSDD</b></p>

<h1>Simple spec-driven development<br>for vibe coders</h1>

For new and existing projects

[Website](https://simplesdd.dev) · [Example dashboard](https://simplesdd.dev/dashboard.html) · [Commands](#commands) · [Questions](#questions)

<table align="center"><tr><td>

Install in your project folder

```sh
npx @simplesdd/cli init
```

Open the dashboard

```sh
npx @simplesdd/cli dashboard
```

</td></tr></table>

</div>

<h2 align="center">Main idea</h2>

<p align="center">
<picture>
<source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/scene-mobile-dark.png">
<source media="(max-width: 600px)" srcset="docs/readme/scene-mobile.png">
<source media="(prefers-color-scheme: dark)" srcset="docs/readme/scene-dark.png">
<img src="docs/readme/scene.png" alt="You vibe code as usual. The specs update automatically. You confirm specs and control your project. In the picture you asked: “Add a button”, then “Make it bigger”. The page shows the bigger button, and the spec says: “The page has a big button”. A gray checkmark waits for your click.">
</picture>
</p>

<div align="center">

Works with any AI coding agent: **Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, Windsurf** and any other that follows project instructions and edits files.

</div>

<h2 align="center">Screenshots</h2>

<p align="center">Example project: <b>Chat App</b></p>

<p align="center">
<a href="docs/shot-specs.png"><img src="docs/readme/small-specs.png" width="172" alt="Specs. The dashboard of the example “Chat App”. 6 of 10 specs are confirmed. “Friends” and “Add a friend” have a green check mark. “Find a friend” is yellow: it changed since the confirmation, from “by name” to “by phone number”. “Remove a friend” is new and gray."></a>
<a href="docs/shot-map.png"><img src="docs/readme/small-map.png" width="172" alt="Map. The same specs as a map. Two groups, Friends and Chats, with lines to their spec items. Six dots are green, two are yellow and two are gray."></a>
<a href="docs/shot-map-spec.png"><img src="docs/readme/small-map-spec.png" width="172" alt="Spec on the map. The map with one spec open. “Block” has a blue frame, and its spec stands right under it. It is yellow and shows the words that changed."></a>
<a href="docs/shot-visual.png"><img src="docs/readme/small-diagram.png" width="172" alt="Diagram. A diagram: Tom sends Eva a request. When Eva says yes, they are friends and can write. When she says no, they cannot. Under it: confirms Add a friend and Send a message."></a>
</p>
<p align="center">
<a href="docs/shot-table.png"><img src="docs/readme/small-table.png" width="172" alt="Table. A table: what a friend, somebody else and anybody blocked can do, like write a message or see the profile photo. Under it: confirms Send a message, Send a photo and Block."></a>
<a href="docs/shot-architecture.png"><img src="docs/readme/small-architecture.png" width="172" alt="Architecture. Architecture topics: where the app runs, what is kept and who can get in. The first one is confirmed."></a>
<a href="docs/shot-rules.png"><img src="docs/readme/small-rules.png" width="172" alt="Rules. Four rules of the project, like: never let anybody write to a person who did not say yes."></a>
<a href="https://simplesdd.dev/dashboard.html"><img src="docs/readme/small-try.png" width="172" alt="Try the example dashboard"></a>
</p>

<h2 align="center">Who writes what</h2>

<p align="center">
<picture>
<source media="(max-width: 600px)" srcset="docs/readme/files-mobile.png">
<img src="docs/readme/files.png" alt="Constitution: rules that always hold. You decide. Your agent suggests, and nothing changes without your yes. Specs: what your product does. Automatic: your agent writes them, and you confirm them when you want. Architecture: where it runs, what it costs. Automatic: your agent writes it, and you confirm it when you want.">
</picture>
</p>

<p align="center">Something is wrong or missing? Say it in chat, and your agent corrects the file.</p>

<h2 align="center">Commands</h2>

| You want to | Do this | New project | Existing project |
| :--- | :--- | :---: | :---: |
| Install SimpleSDD | Terminal: `npx @simplesdd/cli init` | ✓ | ✓ |
| Create specs from your code | Chat: “Write specs for what this project already does.” | – | ✓ |
| Build something and get its spec | Chat: “Add a button” | ✓ | ✓ |
| Open the dashboard | Terminal: `npx @simplesdd/cli dashboard`<br>Chat: “Open my SimpleSDD dashboard.” | ✓ | ✓ |
| Set your rules | Chat: `simplesdd-constitution` | ✓ | ✓ |
| Add to the architecture | Chat: “Where is my data kept?” | ✓ | ✓ |
| Update SimpleSDD | Terminal: `npx @simplesdd/cli@latest update` | ✓ | ✓ |

Run the commands in your project folder. They need Node.js 18 or newer. SimpleSDD never commits.

After the install, start a new chat in the same project and ask for a feature as usual.

<h2 align="center">Questions</h2>

<details>
<summary>Do I have to write the constitution, specs and architecture?</summary>

**No.** Your agent writes the files. You only decide the rules.

**Constitution:** your promises, like “Never show ads, and never sell a phone number.” Your agent asks before it breaks one. You can start with none. To get suggestions, type `simplesdd-constitution` in chat.

**Specs:** what your product does, like “People find a friend by phone number.” Ask for something in chat. Your agent builds it and writes the spec.

**Architecture:** what you cannot see on the screen: where the app runs, what is kept, who can get in and what it costs. Like “The app runs on Azure, on the Basic plan, for 12 euros a month.” Your agent adds to it as it works.

</details>

<details>
<summary>Why not Spec Kit or OpenSpec?</summary>

**They start with a spec.** The default feature workflows in Spec Kit and OpenSpec ask for a spec, a plan and a task list before the code.

**With SimpleSDD,** you chat and try. Your agent writes and updates the specs and architecture. You confirm them when you want.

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

<details>
<summary>What does init change?</summary>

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

**One install.** The dashboard comes with it. There is nothing more to install.

</details>

<details>
<summary>What goes in each file?</summary>

**Constitution.** You decide what must always hold. Pet Store has a rule in `CONSTITUTION.md` that it can never sell more bags than it has in stock.

**Specs.** Your agent writes the exact behaviour in `specs/`. The store holds a bag for 24 hours, then puts it back on sale.

**Architecture.** `ARCHITECTURE.md` answers what you cannot see in the product: where it runs, what is kept, who can get in, which companies get data and what costs money. At Pet Store a copy of the data is made every night, and the server costs about 12 € a month. Your agent keeps it current and leaves out secrets. To add something, ask in chat: “Where is my data kept?”

An architecture topic has the same format as a spec: a `##` title, an optional ID, a summary, `### Chosen by the agent` and `### Details`. It needs no parent or index.

**Visuals.** A table or a picture that explains several specs stands in `visuals/`, one file each. The file names the specs that it explains. Pet Store shows in one table what happens to a bag from reservation to pickup.

**Decisions.** What you tried and dropped stands in `decisions/INDEX.md`, one row for each choice, with the reason. Pet Store tried 48-hour holds. Walk-in shoppers found empty shelves, so the store switched to 24 hours.

</details>

<details>
<summary>How do I read the dashboard?</summary>

**Confirm when you want.** You do not read the code. You read what your product does, and you confirm it with one click.

**The specs are always live.** Your agent renews them with every change, so they never get old. A changed spec loses your confirmation.

**The dashboard shows how many are confirmed.** To open it, ask in chat, “Open my SimpleSDD dashboard.”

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

</details>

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
<summary>What if my agent does not use it?</summary>

If your agent skips `AGENTS.md`, ask it to add this line to its project instructions. Then start a new chat.

> Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.

</details>

<details>
<summary>Can I install it without Node.js?</summary>

Yes. Copy this prompt and paste it into the chat with your agent. Only the dashboard needs Node.js 18 or newer.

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
<summary>What does update change?</summary>

```sh
npx @simplesdd/cli@latest update
```

**Replaces** `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md`, including local edits. Keep your rules in `CONSTITUTION.md`.

**Repairs** `simplesdd/specs/INDEX.md` if a required column is missing (`Spec`, `Code`, `Built by` or `E2E`), and `simplesdd/decisions/INDEX.md` if `Why` is missing. Existing rows and older columns stay. If either index, `CONSTITUTION.md` or `ARCHITECTURE.md` is missing, the command restores its starter file.

**Leaves alone** existing project rules, architecture, specs, visuals, decisions, agent instructions and app code.

</details>

<details>
<summary>How do I remove SimpleSDD?</summary>

1. Remove the `## SimpleSDD` heading and the instruction below it from each agent file that received them. Delete `AGENTS.md` only if SimpleSDD created it and nothing else is in it.
2. Move `simplesdd/` outside the repo to keep your history, or delete it to remove the workflow, rules, architecture, specs and decisions.
3. Optionally delete the dashboard file in `~/.cache/simplesdd/` and clear its browser data. Your app and tests stay in place.

</details>

<div align="center">

<br>
<p><img src="docs/readme/author.png" width="56" height="56" alt="Photo of Marius Kazlauskas"><br>Created by <b>Marius Kazlauskas</b><br>Questions or ideas? <a href="https://www.linkedin.com/in/marius-kazlauskas/">Find me on LinkedIn ↗</a></p>

[Installation guide](INSTALL.md) · [Version 0.1.0.](CHANGELOG.md) · [MIT](LICENSE)

</div>
