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

<h2 align="center">Commands</h2>

<table align="center">
<tr><td><b>Install SimpleSDD</b> · Terminal<br><code>npx @simplesdd/cli init</code></td></tr>
<tr><td><b>Create specs from your code</b> · Chat<br>Only for an existing project<br>“Write specs for what this project already does.”</td></tr>
<tr><td><b>Build something and get its spec</b> · Chat<br>“Add a button”</td></tr>
<tr><td><b>Open or refresh the dashboard</b> · Terminal or chat<br><code>npx @simplesdd/cli dashboard</code><br>“Open my SimpleSDD dashboard.”</td></tr>
<tr><td><b>Change the constitution</b> · Chat<br><code>simplesdd-constitution</code></td></tr>
<tr><td><b>Ask about the architecture</b> · Chat<br>“Where is my data saved?”</td></tr>
<tr><td><b>Update SimpleSDD</b> · Terminal<br><code>npx @simplesdd/cli@latest update</code></td></tr>
</table>

Run the terminal commands in your project folder, or ask your agent to run them. The first time, npx asks “Ok to proceed?”: press Enter. With pnpm, yarn 2+ or bun, write `pnpm dlx`, `yarn dlx` or `bunx` in place of `npx`.

In chat, use your own words and your own language. Your agent writes the specs in your language too.

<h2 align="center">Questions</h2>

<details>
<summary>What are the constitution, the specs and the architecture?</summary>

They are text files about your app, in the folder `simplesdd/`. Your agent reads them before it changes your app.

**The constitution is the list of your rules for the whole app.** Example: “Never ask people for personal data that the app does not need.” You choose the rules. If you ask for something that breaks a rule, your agent asks you first.

**The specs say what your app does.** Example: “People can search for food and toys by name.” When your agent builds something, it also writes the spec. You read the spec, so you do not have to read code.

**The architecture says what you cannot see in the app.** Example: “The app runs on Azure Static Web Apps, on the Free plan.” It also says what the app is built with, what data it saves, who can log in and what you pay for. Your agent writes it.

**Do you read something in these files that you do not want?** Say in chat what you want instead. Your agent changes the app and the text.

</details>

<details>
<summary>What happens when I confirm a spec?</summary>

**Its checkmark turns green.** To confirm a spec, read it in the dashboard and click **Confirm**. Green means that you read the text and agree with it.

**Your agent can still change the spec later,** for example when you ask for something new. Then the spec turns yellow, and you see the old and the new words. If you agree with the new text, click **Reconfirm**.

**You do not have to confirm.** Your agent keeps building, also when nothing is confirmed.

**Only the browser where you clicked Confirm remembers it.** In another browser or on another computer, all checkmarks are gray.

You also start again with gray checkmarks when you:

- clear the browser data
- move or rename the project folder
- work in a copy of the project folder

</details>

<details>
<summary>How do I use the dashboard?</summary>

1. Say in chat: “Open my SimpleSDD dashboard.” It opens in your browser.
2. Click the title of a spec to read all of it.
3. If you agree with the spec, click **Confirm**.

**Did your agent change something while the page was open?** Say “Open my SimpleSDD dashboard.” again. Until you do, the page shows the old texts, also after a reload.

| Tab | What is there |
| :--- | :--- |
| **Specs** | What your app does |
| **Architecture** | What you cannot see in the app, like where it runs and what data it saves |
| **Constitution** | The list of your rules |
| **Visuals** | Tables and diagrams that explain several specs. You see this tab only if your project has a visual |

</details>

<details>
<summary>What do the marks in the dashboard mean?</summary>

| Mark | What it means |
| :--- | :--- |
| Green checkmark, **You** | You confirmed this text. To undo it, click the checkmark again |
| Gray checkmark, **Confirm** | You have not confirmed this text yet |
| Yellow, **Reconfirm** | The text changed after you confirmed it. You see the old and the new words |
| **Removed** | You confirmed this text, and later your agent deleted it. The button **Confirm removal** only takes this text off the dashboard. Your app and your files stay as they are |
| **Chosen by the agent** | Your agent decided this, not you. If you want something else, say so in chat |
| **Built by** | The AI model that last changed this part of the app. “High effort” is a setting of the model: it thinks longer than with “medium effort” |
| **✓ E2E** | This part has an end-to-end test: a program that uses the app like a person and checks that it works |
| **No E2E** | This part has no such test. If you want one, ask in chat |
| **5 of 7 specs confirmed** | You confirmed 5 of 7. A group has its own checkmark, so it counts too: in the example Pet Store, 6 specs and 1 group make 7 |

</details>

<details>
<summary>What does the map show?</summary>

**The map shows which specs belong together.** To open it, click **Map** in the dashboard, above the specs. You see this button when your project has two specs or more. To read a spec, click its dot.

| On the map | What it means |
| :--- | :--- |
| Big dot | A group of specs, like “Shopping” |
| Small dot | One spec, like “Pay” |
| Green dot | You confirmed it |
| Empty dot | You have not confirmed it yet |
| Yellow dot | It changed after you confirmed it |
| Gray line | Connects a spec with its group |
| Blue line | Connects two specs when the text of one sends you to the other with words like “(see Pay)” |
| Question mark | Something is missing in the text of this spec. Ask your agent to finish it |

</details>

<details>
<summary>How do I change the constitution?</summary>

The constitution is the list of your rules. Say in chat what to change:

- “Add a rule: never show ads.”
- “Remove rule 2.”

Your agent shows you the exact change. It saves the change only after you say yes.

**Do you want ideas for rules?** Type `simplesdd-constitution` in chat. Your agent shows a numbered list of ideas. Answer “1 and 3” to save only these two.

**You can also start in the dashboard:**

1. Open the tab **Constitution**.
2. Click the pencil to edit a rule, the bin to remove it, or “Add a rule”. This does not change the constitution yet. The dashboard only writes a message for your agent.
3. For a new rule, write the rule at the end of this message. To edit a rule, change its words in the message. To remove a rule, leave the message as it is.
4. Copy the message and send it in chat. Your agent shows you the change, and saves it after you say yes.

**Do you want to do it without AI?** Run `npx @simplesdd/cli constitution` in a terminal. It shows your rules and asks what to change. You can also edit the file `simplesdd/CONSTITUTION.md` yourself.

**A rule is for the whole app.** If you want something in only one part of the app, ask for it in chat as usual. Your agent writes it in a spec.

</details>

<details>
<summary>What does a spec look like?</summary>

Your agent writes the specs, so you do not have to learn the format. This is the spec “Return” of the example project Pet Store:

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

- **Parent** is the group of the spec. “Return” is in the group “Shopping”.
- **The line with `>`** says what people can do. Read it first.
- **Chosen by the agent** is what your agent decided, not you. If you want something else, say so in chat.
- **Details** are the smaller facts.

**Where is this text?** In the file `simplesdd/specs/shopping.md`, together with the other specs of the group “Shopping”.

**How does your agent know which file to open?** It looks in the list of all specs, `simplesdd/specs/INDEX.md`. Each spec has one row there:

```markdown
| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Return | shopping.md | src/shopping/return/ | Opus 5.6 (high) | - |
```

- **Feature** is the name of the spec.
- **Spec** is the file with its text.
- **Code** is the folder with its code.
- **Built by** is the AI model that last changed this code.
- **E2E** is its end-to-end test: a program that uses the app like a person and checks that it works. Here `-` means that there is no test.

[See all files of Pet Store](examples/pet-store/)

</details>

<details>
<summary>What are visuals and decisions?</summary>

**A visual is a table or a diagram that explains several specs at once.** You can ask for one in chat: “Show me in a table who can do what.” Your agent also offers one when it helps. When you confirm a visual in the dashboard, all specs that it explains turn green too. So you do not have to confirm them one by one.

**A decision is a note about an idea that you decided not to use.** Your agent writes it. Example from Pet Store: people had 14 days to send an order back. This was too short for people on holiday, so now they have 30 days. The note says: 30 days, not 14, and why.

**Your agent reads these notes before it builds.** So it does not suggest 14 days again.

Visuals are in the folder `simplesdd/visuals/`, decisions in the file `simplesdd/decisions/INDEX.md`.

</details>

<details>
<summary>Why not Spec Kit or OpenSpec?</summary>

Spec Kit and OpenSpec are two other tools for spec-driven development.

**With them, you plan first.** Your agent writes a spec, a plan and a task list. The code comes after that.

**With SimpleSDD, you build first.** You ask for something in chat. Your agent builds it and writes the spec in the same step.

**Which one is for you?** Take SimpleSDD if you like to try things and then change them. Take Spec Kit or OpenSpec if you want to read a plan before the code.

| | SimpleSDD 0.1 | Spec Kit 1.5 | OpenSpec 2.4 |
| :--- | :--- | :--- | :--- |
| Before the code | You ask in chat | A spec, a plan and a task list | A proposal, specs, a design and a task list |
| You need | Node.js 18 or newer. Without it, you can install from chat | Python 3.11 or newer | Node.js 22.20 or newer. Without it, you can use their install script |
| Commands to learn for the chat | None. Use your own words | 9 commands. 6 are enough to start | None. Use your own words |
| Files for one feature | A part of one file | A folder with several files | A folder with several files |
| Specs change together with the app | Yes | Not by itself. You choose how to do it | Yes |
| Remembers ideas that you decided not to use | Yes, in one list for the whole project | No common list. Each idea stays in the folder of its feature | No common list. Each idea stays in the folder of its change |
| Dashboard | In your browser | Only as an extra that you add | In the terminal |
| AI agents | Any agent that follows project instructions and edits files | 41 agents. You can add others | More than 45 agents. You can add others |

Checked on 2026-12-27 against [Spec Kit](https://github.com/github/spec-kit) 1.5.1 and [OpenSpec](https://github.com/Fission-AI/OpenSpec) 2.4.2. Is something wrong or out of date? [Tell us on GitHub](https://github.com/simplesdd/simplesdd/issues).

</details>

<details>
<summary>What does SimpleSDD change in my project?</summary>

**It adds one folder and two lines of text.** Your app stays as it is.

**The folder `simplesdd/` has only text files:**

- `WORKFLOW.md`: instructions for your agent
- `CONSTITUTION.md`: your rules. Empty at first
- `ARCHITECTURE.md`: what you cannot see in the app. Empty at first
- `specs/INDEX.md`: the list of all specs. Empty at first
- `decisions/INDEX.md`: ideas that you decided not to use. Empty at first
- `visuals/README.md`: how your agent makes tables and diagrams

When your agent builds something, it adds the specs to this folder, in files like `specs/shopping.md`.

**The two lines tell your agent to use this folder.** They go into `AGENTS.md`, the file where an agent looks for instructions.

- Is there no `AGENTS.md` in your project? The install creates it.
- Is there a `CLAUDE.md` or a `GEMINI.md`? The two lines go there too. If the file already has the text `@AGENTS.md`, the install does not change it.

**Do you already have code?** Then you can choose:

- Go on as usual. Your agent writes a spec for each part that it changes.
- Or say in chat: “Write specs for what this project already does.” Your agent then writes specs for the whole app.

**Do you use Git?** SimpleSDD does not commit. You do that yourself, as before.

**The dashboard is included.** It needs only [Node.js](https://nodejs.org) 18 or newer. It is a page on your computer, outside your project. It sends nothing to the internet.

</details>

<details>
<summary>What if my agent writes no specs?</summary>

1. **Start a new chat** and ask for a small change, like “Add a button”. Your agent reads its instructions only at the start of a chat.
2. **Look at the end of the answer.** Your agent lists there which specs it added or changed.
3. **Is there no such list?** Then your agent did not find the instructions of SimpleSDD. Paste this prompt in the same chat. When your agent is done, start a new chat.

```text
Add these two lines to your project instructions:
## SimpleSDD
Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.
```

</details>

<details id="chat">
<summary>Can I install SimpleSDD from chat, without Node.js?</summary>

**Yes.** Paste this prompt in chat. When your agent is done, start a new chat and vibe code as usual.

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

**What does not work without Node.js?** The dashboard and the commands that start with `npx`. Your agent still writes the specs, and you can read them in the folder `simplesdd/specs/`.

**Do you want the dashboard later?** Install [Node.js](https://nodejs.org) 18 or newer. It is a free program. Then say in chat: “Open my SimpleSDD dashboard.”

</details>

<details>
<summary>How do I update SimpleSDD?</summary>

Run this in a terminal, in your project folder, or ask your agent to run it:

```sh
npx @simplesdd/cli@latest update
```

**Your work stays:** your app, constitution, specs, architecture, visuals, decisions and confirmations.

**The update replaces two files,** the instructions for your agent: `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md`. If you changed them yourself, copy them to another place before the update.

**Do you have no Node.js?** Then say in chat: “Replace `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md` with the newest files from https://github.com/simplesdd/simplesdd.”

</details>

<details>
<summary>How do I remove SimpleSDD?</summary>

1. **Do you want to keep your specs?** Then copy the folder `simplesdd/` to another place first.
2. **Paste this prompt in chat.** Your agent deletes the folder `simplesdd/` and the two lines that tell it to use this folder. Your app stays as it is.

```text
Remove SimpleSDD from this project.
1. Delete the folder simplesdd/.
2. In AGENTS.md, CLAUDE.md, .claude/CLAUDE.md, GEMINI.md and any other project instructions, delete the title "## SimpleSDD" and the line under it. If a file is empty after that, delete the file.
3. Change nothing else.
```

**The dashboard page stays on your computer.** You can delete it too. On Windows it is in the folder `C:\Users\your-name\.cache\simplesdd`, on a Mac or Linux in `~/.cache/simplesdd`. The name of the file starts with the name of your project folder.

</details>

<div align="center">

<br>
<p><img src="docs/readme/author.png" width="56" height="56" alt="Photo of Marius Kazlauskas"><br>Created by <b>Marius Kazlauskas</b><br>Questions or ideas? <a href="https://www.linkedin.com/in/marius-kazlauskas/">Find me on LinkedIn ↗</a></p>

[Installation guide](INSTALL.md) · [Version 0.1.4](CHANGELOG.md) · [Free and open source (MIT license)](LICENSE)

</div>
