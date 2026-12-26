<div align="center">

<p><a href="https://simplesdd.dev"><img src="docs/favicon.svg" width="56" height="56" alt=""></a><br><b>SimpleSDD</b></p>

<h1>Simple spec-driven development<br>for vibe coders</h1>

For new and existing projects

[Website](https://simplesdd.dev) · [Example dashboard](https://simplesdd.dev/dashboard.html) · [Commands](#commands) · [Questions](#questions)

<table align="center"><tr><td>

```sh
npx @simplesdd/cli init
```

```sh
npx @simplesdd/cli dashboard
```

</td></tr></table>

Free and open source

</div>

<h2 align="center">Build fast and stay in control</h2>

<p align="center">See what your app does in simple specs</p>

<p align="center">
<picture>
<source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/scene-mobile-dark.png">
<source media="(max-width: 600px)" srcset="docs/readme/scene-mobile.png">
<source media="(prefers-color-scheme: dark)" srcset="docs/readme/scene-dark.png">
<img src="docs/readme/scene.png" alt="You vibe code as usual. The specs update automatically. You can read and confirm specs any time. In the picture you asked: “Add a button”, then “Make it bigger”. The page shows the bigger button, and the spec says: “The page has a big button”. The checkmark is gray: you have not confirmed the spec yet.">
</picture>
</p>

<div align="center">

Works with any AI coding agent: **Claude Code, Codex, GitHub Copilot, Grok Build (was Cursor), Devin Desktop (was Windsurf), Antigravity** and any other that follows project instructions and edits files.

</div>

<h2 align="center">Screenshots</h2>

<p align="center">Your specs say what your app does. You can read and confirm them in the dashboard, a page in your browser.<br>Example project: <b>Pet Store</b></p>

<p align="center">
<a href="docs/shot-specs.png"><img src="docs/readme/small-specs.png" width="172" alt="Specs. The dashboard of the example “Pet Store”. 5 of 7 specs are confirmed: they have a green checkmark. “Pay” and “Delivery” have a gray one with the word “Confirm”. Under each title stands what the app does, like: people can search for food and toys by name."></a>
<a href="docs/shot-map.png"><img src="docs/readme/small-map.png" width="172" alt="Map. The same specs as a map. “Shopping” stands in the middle, with lines to its six specs. Five dots are green: they are confirmed. “Pay” and “Delivery” are empty."></a>
<a href="docs/shot-map-spec.png"><img src="docs/readme/small-map-spec.png" width="172" alt="Confirm a spec. The map with one spec open. “Pay” has a blue frame, and its spec stands under it: people see the price and pay by card, and if the payment fails, nothing is charged. Beside it stands a gray checkmark with the word “Confirm”."></a>
<a href="docs/shot-rules.png"><img src="docs/readme/small-rules.png" width="172" alt="Constitution. The constitution of the app: three rules, like: never ask people for personal data that the app does not need. It names the file, CONSTITUTION.md. Each rule has a button to edit it and one to remove it, and under the rules stands “Add a rule”."></a>
</p>
<p align="center">
<a href="docs/shot-architecture.png"><img src="docs/readme/small-architecture.png" width="172" alt="Architecture. Architecture topics: where the app runs, the tech stack and what is saved. The first one is confirmed."></a>
<a href="docs/shot-changed.png"><img src="docs/readme/small-changed.png" width="172" alt="Changed spec. The map with a spec that changed after the confirmation. “Pay” is yellow, and its spec shows the old and the new words: people now see the full price, with delivery."></a>
<a href="https://simplesdd.dev/dashboard.html"><img src="docs/readme/small-try.png" width="172" alt="Try the example dashboard"></a>
</p>

<h2 align="center">Who writes what</h2>

<p align="center">Examples from <b>Pet Store</b></p>

<p align="center">
<picture>
<source media="(max-width: 600px)" srcset="docs/readme/files-mobile.png">
<img src="docs/readme/files.png" alt="Constitution: rules your agent must follow. You decide: your agent suggests rules and writes only the ones you choose. Specs: what your app does. Automatic: your agent writes them, and you confirm them when you want. Architecture: where your app runs, what it costs. Automatic: your agent writes it, and you confirm it when you want.">
</picture>
</p>

<p align="center">Is something wrong or missing? Say it in chat, and your agent corrects it.</p>

<h2 align="center">Commands</h2>

| You want to | Do this | New project | Existing project |
| :--- | :--- | :---: | :---: |
| Install SimpleSDD | Terminal: `npx @simplesdd/cli init` | ✓ | ✓ |
| Create specs from your code | Chat: “Write specs for what this project already does.” | – | ✓ |
| Build something and get its spec | Chat: “Add a button” | ✓ | ✓ |
| Open or refresh the dashboard | Terminal: `npx @simplesdd/cli dashboard`<br>Chat: “Open my SimpleSDD dashboard.” | ✓ | ✓ |
| Change the constitution | Chat: `simplesdd-constitution` | ✓ | ✓ |
| Ask about the architecture | Chat: “Where is my data saved?” | ✓ | ✓ |
| Update SimpleSDD | Terminal: `npx @simplesdd/cli@latest update` | ✓ | ✓ |

Run the terminal commands in your project folder, or ask your agent to run them. The first time, npx asks “Ok to proceed?”: press Enter. With pnpm, yarn 2+ or bun, write `pnpm dlx`, `yarn dlx` or `bunx` in place of `npx`.

In chat, use your own words and your own language. Your agent writes the specs in your language too.

<h2 align="center">Questions</h2>

<details>
<summary>What are the constitution, the specs and the architecture?</summary>

**Three kinds of text files about your app,** in the folder `simplesdd/`. You choose the rules in the constitution. Your agent writes the rest.

**Constitution:** the list of your rules, like “Never ask people for personal data that the app does not need.” Your agent asks you before it breaks a rule. The list can stay empty. To change it, say so in chat. For ideas, type `simplesdd-constitution` there.

**Specs:** what your app does, like “People can search for food and toys by name.” Ask for something in chat. Your agent builds it and writes the spec. So you can check the result without reading code. And your agent reads the specs before each change, so it does not forget what you asked for.

**Architecture:** what you cannot see on the screen, like “The app runs on Azure Static Web Apps, on the Free plan.” It also says what the app is built with, what is saved, who can log in and what it costs. Your agent writes it while building. Is something missing? Ask in chat: “Where is my data saved?” Your agent adds the answer.

</details>

<details>
<summary>What happens when I confirm a spec?</summary>

**The checkmark turns green.** It means: you read this text, and it is right.

**The spec is not locked.** When your agent changes it later, it turns yellow and shows the old and the new words. To confirm the new text, click **Reconfirm**.

**You do not have to confirm.** Your agent never waits for it.

**Your confirmations are saved in your browser,** not in your project. In another browser, on another computer or in a copy of the project folder, all specs are gray again. The same happens when you clear the browser data, or move or rename the project folder. SimpleSDD sends nothing to the internet.

</details>

<details>
<summary>How do I change the constitution?</summary>

**Say in chat what you want to change,** like “Add a rule: never show ads.” or “Remove rule 2.” The constitution is the list of your rules. Your agent shows you the change first, and saves it only after your yes.

**In the dashboard,** open the tab **Constitution**. Click the pencil to edit a rule, the bin to remove it, or “Add a rule”. You get a message for your agent. To edit or add a rule, write your words in it. Then copy it and send it in chat.

**Do you want ideas?** Type `simplesdd-constitution` in chat. Your agent suggests rules with numbers. Answer “1 and 3” to save only these two.

**In a terminal, without AI.** Run `npx @simplesdd/cli constitution` in your project folder. There you add, edit or remove a rule yourself.

**What is a good rule?** One that is true for the whole app, like “Never ask people for personal data that the app does not need.” A wish about one feature belongs in the spec of that feature.

**Does your app already break a new rule?** Your agent tells you before you choose.

**The file is not locked.** Your agent changes it only after your yes, but people who work on your project can edit it too. If your project uses Git, its history shows every change.

</details>

<details>
<summary>How do I use the dashboard?</summary>

**To open it,** say in chat: “Open my SimpleSDD dashboard.” The page does not change by itself, and a reload does not help. To see the newest specs, say it again.

| Tab | What is there |
| :--- | :--- |
| **Specs** | What your app does. Click the title of a spec to read everything |
| **Visuals** | Tables and diagrams that explain several specs at once. You see this tab after your first visual |
| **Architecture** | What you cannot see in your app: where it runs, what it is built with, what is saved, who can log in, what it costs |
| **Constitution** | The list of your rules, with buttons to edit, remove or add one |

| You see | It means |
| :--- | :--- |
| Green, **You** | You confirmed it. To undo, click the checkmark again |
| Gray, **Confirm** | You have not confirmed it yet. To confirm it, click **Confirm** |
| Yellow, **Reconfirm** | It changed after you confirmed it. You see the old and the new words. To confirm the new text, click **Reconfirm** |
| **Removed**, at the top | You confirmed it, and it is no longer there. **Confirm removal** only takes it off this list |
| **Chosen by the agent** | Your agent decided this without asking you. To change it, say so in chat |
| **Built by** | The AI model that last changed the code, and its effort setting, like “high” |
| **✓ E2E** | An end-to-end test covers it: a test that uses your app as a person would. **No E2E**: there is no such test yet. To get one, ask in chat |

**The map** shows which specs belong together. With two specs or more, click **Map** above them. Each dot is a spec. The big ones are the groups. Click a dot to read and confirm its spec.

| On the map | It means |
| :--- | :--- |
| Green dot | You confirmed the spec |
| Empty dot | You have not confirmed it yet |
| Yellow dot | It changed after you confirmed it |
| Gray line | The spec belongs to this group |
| Blue line | One spec mentions the other |
| Question mark | The spec is not finished. Ask your agent to finish it |

**The numbers above the specs.** Pet Store has 6 specs in one group, **Shopping**. The group has its own checkmark, so the dashboard counts 6 + 1 = 7: “5 of 7 specs confirmed”. This checkmark confirms only the one sentence of the group, not its specs. Only the 6 specs can have a test: “5 of 6 with E2E”.

</details>

<details>
<summary>What does a spec look like?</summary>

This is one spec of Pet Store. Your agent writes it, so you do not have to learn this format:

```markdown
## Return
<!-- id: return -->

Parent: Shopping

> People can send an order back within 30 days.

### Chosen by the agent
- People pay for sending it back.
- Opened food cannot be sent back.

### Details
- The 30 days start on the day when the order comes.
- The money goes back to the same card.
```

**Shopping** is its group. Specs that belong together are in one group, and one sentence says what they are for.

**Chosen by the agent** lists what your agent decided without asking you. To change it, say so in chat.

All specs are in one list, `simplesdd/specs/INDEX.md`. **Feature** is the name of the spec, **Spec** is its file:

```markdown
| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Return | shopping.md | src/shopping/return/ | Opus 5.6 (high) | - |
```

[See all files of Pet Store](examples/pet-store/)

</details>

<details>
<summary>What are visuals and decisions?</summary>

**A visual** is a table or a diagram that explains several specs at once.

**One click confirms a visual and its specs.** Your agent offers a visual when it helps. You can also ask: “Show me this as a table.”

**A decision** is an idea that you dropped, with the reason. In Pet Store people first had 14 days to send an order back. People on holiday asked for more time, so now they have 30.

**Your agent reads the decisions before it builds,** so it does not suggest the same thing again.

Visuals are in `simplesdd/visuals/`, decisions in `simplesdd/decisions/INDEX.md`.

</details>

<details>
<summary>Why not Spec Kit or OpenSpec?</summary>

**They start with a spec.** Spec Kit and OpenSpec are two other tools for spec-driven development. By default they ask for a spec, a plan and a task list before the code.

**SimpleSDD starts with your chat.** You try things, and your agent writes the specs while it builds. You confirm them when you want.

| | SimpleSDD 0.1 | Spec Kit 1.5 | OpenSpec 2.4 |
| :--- | :--- | :--- | :--- |
| Install | `npx @simplesdd/cli init`, or paste one prompt | A Python CLI, then `specify init` | A CLI, then `openspec init` |
| You need | An AI agent. Node.js 18+ for the terminal commands | Python 3.11+ and uv, pipx or pip | The install script, or Node.js 22.20+ with npm |
| Commands to learn | Plain words work | 9 commands. The short path uses 5. One terminal command can run 4 of them in order | Plain words work. 7 skills by default, 13 in all |
| Where one feature is written | In one part of a spec file | In its own folder. The `lean` preset uses 3 files | In a change folder with a proposal, design, tasks and spec changes. The agent archives it after updating the specs |
| Plan and task list before code | No | Yes | Yes |
| Specs stay up to date in one place | Yes | The team chooses how to keep them up to date | Yes |
| How the agent finds specs | In one list, `specs/INDEX.md` | In the active feature folder | With `openspec list --specs` |
| Rules for your agent | A constitution. You choose the rules, your agent can suggest them | A constitution with principles, sections and governance | `context` and `rules` in `config.yaml` |
| Remembers what you tried and dropped | Yes, for the whole project | Inside one feature folder | Inside one change folder |
| Dashboard | A page in your browser. It comes with the install | Not built into the standard workflow | `openspec view` in the terminal |
| Format check | `npx @simplesdd/cli check` | Scripts check required files. The agent checks the content | `openspec validate` |
| Agents | Any that reads `AGENTS.md` or its own instruction file | 41 named agents, plus `generic` for other agents | 45 named tools in the support table, plus `agents` for other tools |

Checked on 2026-12-22 against [Spec Kit](https://github.com/github/spec-kit) 1.5.1 and [OpenSpec](https://github.com/Fission-AI/OpenSpec) 2.4.2. Is something wrong or out of date? [Tell us on GitHub](https://github.com/simplesdd/simplesdd/issues).

</details>

<details>
<summary>What does SimpleSDD change in my project?</summary>

**Your app stays as it is.** You get one new folder with text files:

```text
simplesdd/
  WORKFLOW.md          Instructions for your agent
  CONSTITUTION.md      Your rules. It starts empty
  ARCHITECTURE.md      Where your app runs, what it costs
  specs/INDEX.md       The list of all specs
  visuals/README.md    How your agent makes tables and diagrams
  decisions/INDEX.md   What you tried and dropped
```

**And two lines in `AGENTS.md`,** a file that agents read at the start of a chat. The lines tell your agent to follow `simplesdd/WORKFLOW.md`.

**A `CLAUDE.md` or a `GEMINI.md`** that is already there gets the same two lines, unless it loads `AGENTS.md`. Your own text in these files stays.

**Your agent adds the specs as you build,** in files like `specs/shopping.md`.

**Do you already have code?** The list of specs starts empty. Go on as usual: your agent writes a spec for each part that it changes. To get specs for the whole app at once, say in chat: “Write specs for what this project already does.”

**No Git commit.** SimpleSDD never commits. You do it as usual.

**One install.** The dashboard comes with it. There is nothing more to install.

</details>

<details>
<summary>What if my agent writes no specs?</summary>

**Start a new chat.** Your agent reads its instructions only at the start of a chat. When it uses SimpleSDD, its reply ends with a list of the specs that it changed.

**Still no specs?** Then your agent does not read `AGENTS.md`. Paste this in chat, and start a new chat again.

```text
Add these two lines to your project instructions:
## SimpleSDD
Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.
```

</details>

<details id="chat">
<summary>Can I install SimpleSDD from chat, without Node.js?</summary>

**Yes.** Paste this prompt in chat. Then start a new chat and vibe code as usual.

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

**The dashboard needs Node.js** 18 or newer. The other terminal commands need it too.

</details>

<details>
<summary>How do I update SimpleSDD?</summary>

**To update,** run this in a terminal, in your project folder:

```sh
npx @simplesdd/cli@latest update
```

**Your work stays:** your app, constitution, specs, architecture, visuals, decisions and confirmations.

**Two files are replaced:** `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md`, the instructions for your agent. If you changed them, your changes are lost.

**Is a file missing?** For `CONSTITUTION.md`, `ARCHITECTURE.md` and the two `INDEX.md` files, the update makes a new, empty one. Your old text does not come back.

</details>

<details>
<summary>How do I remove SimpleSDD?</summary>

**Paste this prompt in chat.** It deletes the folder `simplesdd/` with your specs, constitution and architecture. To keep them, copy the folder to another place first. Your app stays as it is.

```text
Remove SimpleSDD from this project.
1. Delete the folder simplesdd/.
2. In AGENTS.md, CLAUDE.md, .claude/CLAUDE.md, GEMINI.md and any other project instructions, delete the title "## SimpleSDD" and the line under it. If a file is empty after that, delete the file.
3. Change nothing else.
```

**The dashboard page** is a file with the name of your project, in the folder `.cache/simplesdd` in your user folder. You can delete it too.

</details>

<div align="center">

<br>
<p><img src="docs/readme/author.png" width="56" height="56" alt="Photo of Marius Kazlauskas"><br>Created by <b>Marius Kazlauskas</b><br>Questions or ideas? <a href="https://www.linkedin.com/in/marius-kazlauskas/">Find me on LinkedIn ↗</a></p>

[Installation guide](INSTALL.md) · [Version 0.1.2](CHANGELOG.md) · [Free and open source (MIT license)](LICENSE)

</div>
