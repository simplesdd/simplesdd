# Install SimpleSDD

Your agent writes down what your app does, in texts called specs. You can read and confirm them in the dashboard, a page in your browser. SimpleSDD is free and open source, forever. No paid version.

Works with any AI coding agent: **Claude Code, Codex, GitHub Copilot, Grok Build (was Cursor), Devin Desktop (was Windsurf), Antigravity** and any other that follows project instructions and edits files.

**1. Run this in a terminal, in your project folder.** Or ask your agent to run it. It needs Node.js 18 or newer. No Node.js? [Install from chat](#chat). The first time, npx asks “Ok to proceed?”: press Enter.

```sh
npx @simplesdd/cli init
```

**2. Start a new chat** in the same project and vibe code as usual.

**3. Open the dashboard any time.** It comes with the install.

```sh
npx @simplesdd/cli dashboard
```

**Everything else happens by itself.** You vibe code as usual. With each change, your agent updates the specs too, so they match your app.

## What SimpleSDD changes in your project

**It adds two lines to `AGENTS.md`, and one folder.** Your app stays as it is.

<p align="center">
<picture>
<source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/files-mobile-dark.png">
<source media="(max-width: 600px)" srcset="docs/readme/files-mobile.png">
<source media="(prefers-color-scheme: dark)" srcset="docs/readme/files-dark.png">
<img src="docs/readme/files.png" alt="The install adds 2 lines to AGENTS.md and 1 folder, simplesdd/. In the folder of the example Pet Store: CONSTITUTION.md, for example “Never ask people for personal data that the app does not need.” specs/shopping.md, for example “People can search for food and toys by name.” ARCHITECTURE.md, for example “The app runs on Azure Static Web Apps, on the Free plan.” CONFIRMED.md: what you confirmed, and when. WORKFLOW.md: instructions for your agent. All data is in these text files. No database, no cloud, no account.">
</picture>
</p>

**At first the files say nothing about your app.** Your agent and the dashboard fill them while you work.

**The files are yours.** You can read and edit them without SimpleSDD. If you stop using it, they stay in your project.

**The two lines tell your agent to use the folder.** They go into `AGENTS.md`, the file where an agent looks for instructions. If you have no such file, the install creates it. If you have a `CLAUDE.md` or a `GEMINI.md`, the two lines go there too. A file that already has the text `@AGENTS.md` does not need them.

**Do you already have an app?** When you ask for the first change, your agent also writes the specs, the architecture and the constitution of your app. You do not have to ask for this.

**Do you use Git?** SimpleSDD does not commit. You do that yourself, as before.

**The dashboard is included.** It needs only [Node.js](https://nodejs.org) 18 or newer. It is a page on your computer that shows these files and saves your clicks in them. It sends nothing to the internet. It stops by itself half an hour after you close the page.

**Is the folder `simplesdd/` already in your project?** Then the install stops and changes nothing. Run the [update](#update).

<details>
<summary>Which files does the install add?</summary>

| File in `simplesdd/` | What is in it |
| :--- | :--- |
| `WORKFLOW.md` | Instructions for your agent |
| `CONSTITUTION.md` | Your rules. Empty at first |
| `ARCHITECTURE.md` | What you cannot see in the app. Empty at first |
| `specs/INDEX.md` | The list of all specs. Empty at first |
| `decisions/INDEX.md` | Ideas that you decided not to use. Empty at first |
| `visuals/README.md` | How your agent makes tables and diagrams |

**More files come later.** Your agent writes the specs, in files like `specs/shopping.md`. The dashboard writes `CONFIRMED.md` when you confirm the first spec.

</details>

<details>
<summary>See the output in a new project</summary>

```text
SimpleSDD 0.2.0 is in this project.

+ simplesdd/ARCHITECTURE.md
+ simplesdd/CONSTITUTION.md
+ simplesdd/decisions/INDEX.md
+ simplesdd/specs/INDEX.md
+ simplesdd/visuals/README.md
+ simplesdd/WORKFLOW.md
+ AGENTS.md

Next
Start a new chat with your agent and vibe code as usual. Your agent writes the specs by itself.
If you already have an app, your agent describes it after your first task.

To see the specs: npx @simplesdd/cli dashboard
Nothing was committed.
```

</details>

<details>
<summary>What if a command does not start?</summary>

- **Does it say that `npx` is not recognized or not found?** Install [Node.js](https://nodejs.org) 18 or newer. It is a free program. Then open a new terminal.
- **Does Windows say that running scripts is disabled?** Write `npx.cmd` in place of `npx`, like this: `npx.cmd @simplesdd/cli init`.
- **Does it say something else?** Copy the message into the chat with your agent and ask for help.

</details>

<details>
<summary>What if my agent writes no specs?</summary>

1. **Start a new chat** and ask for a small change, like “Add a button”. Your agent reads its instructions only at the start of a chat.
2. **Look at the end of the answer.** Your agent says there what it wrote in the specs.
3. **Does it say nothing about specs?** Then your agent did not find the instructions of SimpleSDD. Paste this prompt in the same chat. When your agent is done, start a new chat.

```text
Add these two lines to your project instructions:
## SimpleSDD
Before answering a project request, read `simplesdd/WORKFLOW.md` and follow it.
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
   Before answering a project request, read `simplesdd/WORKFLOW.md` and follow it.

4. If this project has a CLAUDE.md, .claude/CLAUDE.md or GEMINI.md that does not import AGENTS.md, add the same two lines to it.
5. Do not commit. List the files you added or changed. Tell me to start a new chat and vibe code as usual.
```

**What does not work without Node.js?** The dashboard and the commands that start with `npx`. Your agent still writes the specs, and you can read them in the folder `simplesdd/specs/`.

**Do you want the dashboard later?** Install [Node.js](https://nodejs.org) 18 or newer. It is a free program. Then say in chat: “Open my SimpleSDD dashboard.”

</details>

## You need only two commands

<table>
<tr><td><b>Install it once</b><br><code>npx @simplesdd/cli init</code><br>Then start a new chat and vibe code as usual. Do you already have an app? When you ask for the first change, your agent also writes the specs, the architecture and the constitution of your app.</td></tr>
<tr><td><b>Open the dashboard</b><br><code>npx @simplesdd/cli dashboard</code><br>See what your app does, and confirm specs when you want.</td></tr>
</table>

**Everything else happens by itself.** You vibe code as usual. With each change, your agent updates the specs too, so they match your app.

**Update SimpleSDD any time.** Your specs and your rules stay as they are.

```sh
npx @simplesdd/cli@latest update
```

Run the commands in a terminal, in your project folder, or ask your agent to run them. They need Node.js 18 or newer. The first time, npx asks “Ok to proceed?”: press Enter. With pnpm, yarn 2+ or bun, write `pnpm dlx`, `yarn dlx` or `bunx` in place of `npx`.

## Simple spec-driven development for vibe coders

For new and existing projects

✓ You vibe code as usual<br>
✓ The specs update automatically<br>
✓ You can read and confirm specs any time

![Vibe code as usual: chat with your AI agent, try the result, change it. The spec is updated automatically. Confirm it in the dashboard when you want.](docs/daily.svg)

## Dashboard

[![The dashboard of the example “Pet Store”. 29 of 31 specs are confirmed: they have a green checkmark. “Pay” and “Delivery” have a gray one with the word “Confirm”. Under each title stands what the app does, like: people can search for food and toys by name.](docs/shot-specs.png)](https://simplesdd.dev/dashboard.html)

[![The map, zoomed in, with one spec open. “Pay” has a blue frame, and its spec stands beside it: people see the price and pay by card, and if the payment fails, nothing is charged. In it stands a gray checkmark with the word “Confirm”.](docs/shot-map-spec.png)](https://simplesdd.dev/dashboard.html)

[Try the example dashboard →](https://simplesdd.dev/dashboard.html) · No account

1. Run `npx @simplesdd/cli dashboard` in a terminal, in your project folder. Or say in chat: “Open my SimpleSDD dashboard.” It opens in your browser.
2. Click the title of a spec to read all of it.
3. If you agree with the spec, click **Confirm**.

**The dashboard updates by itself.** When your agent changes a spec, you see the new words right away. Each click is saved in the files of your project.

**The dashboard stops by itself** half an hour after you close the page. To see it again, open it again.

| Tab | What is there |
| :--- | :--- |
| **Specs** | What your app does |
| **Architecture** | What you cannot see in the app, like where it runs and what data it saves |
| **Constitution** | The list of your rules. You can change them there |
| **Visuals** | Tables and diagrams that explain several specs. You see this tab only if your project has a visual |

<details>
<summary>What do the marks in the dashboard mean?</summary>

| Mark | What it means |
| :--- | :--- |
| Green checkmark, **Confirmed** | You confirmed this text. To undo it, click the checkmark again |
| Gray checkmark, **Confirm** | You have not confirmed this text yet |
| Yellow, **Reconfirm** | The text changed after you confirmed it. You see the old and the new words |
| **Removed** | You confirmed this text, and later your agent deleted it. The button **Confirm removal** takes this text off the dashboard. Your app and your specs stay as they are |
| **Chosen by the agent** | Your agent decided this, not you. If you want something else, say so in chat |
| **Built by** | The AI model that last changed this part of the app. “High effort” is a setting of the model: it thinks longer than with “medium effort” |
| **✓ E2E** | This part has an end-to-end test: a program that uses the app like a person and checks that it works |
| **No E2E** | This part has no such test. If you want one, ask in chat |
| **29 of 31 specs confirmed** | You confirmed 29 of 31. A group has its own checkmark, so it counts too: in the example Pet Store, 26 specs and 5 groups make 31 |

</details>

<details>
<summary>What does the map show?</summary>

**The map shows which specs belong together.** To open it, click **Map** in the dashboard, above the specs. You see this button when your project has two specs or more.

- **To move the map,** drag it.
- **To zoom,** turn the wheel of the mouse, or move two fingers apart or together. You can also use the buttons − and + in the corner.
- **To see the whole map again,** click the number between these buttons.
- **To read a spec,** click its dot.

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
<summary>Who can open my dashboard?</summary>

**Only people who use your computer.** The address starts with `127.0.0.1`: no other computer can open it.

**Do several people work on this computer at the same time,** for example on a server? Then they can open your dashboard too, and change the rules and the confirmations there.

</details>

<details>
<summary>Can I show the dashboard to somebody else?</summary>

Yes. This command writes a copy, one file that you can send:

```sh
npx @simplesdd/cli dashboard --out dashboard.html
```

The copy works without internet. It shows the specs of today and does not change later. A click in the copy is not saved.

</details>

<details>
<summary>What happens when I confirm a spec?</summary>

**Its checkmark turns green.** To confirm a spec, read it in the dashboard and click **Confirm**. Green means that you read the text and agree with it.

**Your agent can still change the spec later,** for example when you ask for something new. Then the spec turns yellow, and you see the old and the new words. If you agree with the new text, click **Reconfirm**.

**You do not have to confirm.** Your agent keeps building, also when nothing is confirmed.

**The confirmation is saved in your project,** in the text files with your specs. A confirmed spec has the line `Confirmed: 2026-12-27`. The file `simplesdd/CONFIRMED.md` keeps the words that you confirmed, so you can see later what changed.

**Do you work on another computer too?** The checkmarks go with the folder `simplesdd/`. If you use Git, commit and push this folder as usual.

</details>

<details>
<summary>What are the constitution, the specs and the architecture?</summary>

They are text files about your app, in the folder `simplesdd/`. Your agent reads them before it changes your app.

**The constitution is the list of your rules for the whole app.** Example: “Never ask people for personal data that the app does not need.” You change them in the dashboard or in the file `simplesdd/CONSTITUTION.md`. If you ask for something that breaks a rule, your agent asks you first.

**The specs say what your app does.** Example: “People can search for food and toys by name.” When your agent builds something, it also writes the spec. You read the spec, so you do not have to read code.

**The architecture says what you cannot see in the app.** Example: “The app runs on Azure Static Web Apps, on the Free plan.” It also says what the app is built with, what data it saves, who can log in and what you pay for. Your agent writes it.

**Do you read something in the specs or in the architecture that you do not want?** Say in chat what you want instead. Your agent changes the app and the text.

</details>

<details>
<summary>How do I change the constitution?</summary>

The constitution is the list of your rules. You can change it in two places:

- **In the dashboard.** Open the tab **Constitution**. Click the pencil to edit a rule, the bin to remove it, or “Add a rule”. Each change is saved in the file right away.
- **In the file.** Open `simplesdd/CONSTITUTION.md` in any text editor. Write each rule on its own line under `## Rules`, with a number: `1. Never ask people for personal data that the app does not need.`

**Your agent must follow the rules.** It does not change them on its own. One exception: if you already have an app, your agent writes the first rules, at most five. Read them, and change what you do not want.

**A rule is for the whole app.** If you want something in only one part of the app, ask for it in chat as usual. Your agent writes it in a spec.

</details>

<details>
<summary>What does a spec look like?</summary>

Your agent writes the specs, so you do not have to learn the format. This is the spec “Return” of the example project Pet Store:

```markdown
## Return
<!-- id: return -->

Parent: Shopping

Confirmed: 2026-12-27

> People can send an order back within 30 days.

### Chosen by the agent
- People pay for sending it back.
- Opened food cannot be sent back.

### Details
- The 30 days start on the day when the order comes.
- The money goes back to the same card.
```

- **id** is a fixed name for the dashboard. It stays the same when the title changes.
- **Parent** is the group of the spec. “Return” is in the group “Shopping”.
- **Confirmed** is the day when you clicked **Confirm** in the dashboard.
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

## Update

Run this in a terminal, in your project folder, or ask your agent to run it:

```sh
npx @simplesdd/cli@latest update
```

**Your work stays:** your app, constitution, specs, architecture, visuals, decisions and confirmations.

**Do you come from version 0.1?** It kept your confirmations only in your browser. After the update, click **Confirm** once more.

**The update replaces two files,** the instructions for your agent: `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md`. If you changed them yourself, copy them to another place before the update. In a `CONSTITUTION.md` from version 0.1, the text above your rules is new too. The rules stay.

**Do you have no Node.js?** Then say in chat: “Replace `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md` with the newest files from https://github.com/simplesdd/simplesdd.”

**Did you delete a file of SimpleSDD?** For `CONSTITUTION.md`, `ARCHITECTURE.md` and the two `INDEX.md` files, the update adds an empty one. Your old text does not come back.

<details>
<summary>Show the installed version</summary>

Run `npx @simplesdd/cli version` in your project folder. It shows:

```text
simplesdd 0.2.0
This project: simplesdd/WORKFLOW.md is version 0.2.0
```

</details>

## Remove

1. **Do you want to keep your specs?** Then copy the folder `simplesdd/` to another place first.
2. **Paste this prompt in chat.** Your agent deletes the folder `simplesdd/` and the two lines that tell it to use this folder. Your app stays as it is.

```text
Remove SimpleSDD from this project.
1. Delete the folder simplesdd/.
2. In AGENTS.md, CLAUDE.md, .claude/CLAUDE.md, GEMINI.md and any other project instructions, delete the title "## SimpleSDD" and the line under it. If a file is empty after that, delete the file.
3. Change nothing else.
```

**Did you use SimpleSDD 0.1?** Then you can also delete its old dashboard page. On Windows it is in the folder `C:\Users\your-name\.cache\simplesdd`, on a Mac or Linux in `~/.cache/simplesdd`.

<details>
<summary>Which lines are deleted in AGENTS.md?</summary>

```markdown
## SimpleSDD
Before answering a project request, read `simplesdd/WORKFLOW.md` and follow it.
```

</details>
