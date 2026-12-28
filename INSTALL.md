# Install SimpleSDD

Your agent writes down what your app does, in texts called specs. You can read and confirm them in the dashboard, a page in your browser. SimpleSDD is free and open source, forever. No paid version.

Works with any AI coding agent: **Claude Code, Codex, GitHub Copilot, Grok Build (was Cursor), Devin Desktop (was Windsurf), Antigravity** and any other that follows project instructions and edits files.

**1. Run this in a terminal, in your project folder.** Or ask your agent to run it. It needs Node.js 18 or newer. The first time, npx asks “Ok to proceed?”: press Enter.

```sh
npx @simplesdd/cli init
```

**2. Start a new chat** in the same project and vibe code as usual.

**3. Open the dashboard any time.** It comes with the install.

```sh
npx @simplesdd/cli dashboard
```

With pnpm, yarn 2+ or bun, write `pnpm dlx`, `yarn dlx` or `bunx` in place of `npx`.

**Everything else happens by itself.** You vibe code as usual. With each change, your agent updates the specs too, so they match your app.

## What SimpleSDD changes in your project

**It adds two things to the root folder of your project:**

- **Two lines in the file `AGENTS.md`.** They tell your agent to use SimpleSDD.
- **The folder `simplesdd/`.** It holds your constitution, specs and architecture, as `.md` files.

Your app stays as it is.

<p align="center">
<picture>
<source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/files-mobile-dark.png">
<source media="(max-width: 600px)" srcset="docs/readme/files-mobile.png">
<source media="(prefers-color-scheme: dark)" srcset="docs/readme/files-dark.png">
<img src="docs/readme/files.png" alt="The install adds 2 lines to AGENTS.md and 1 folder, simplesdd/. In the folder of the example Pet Store: CONSTITUTION.md, for example “Never ask people for personal data that the app does not need.” specs/shopping.md, for example “People can search for food and toys by name.” ARCHITECTURE.md, for example “The app runs on Azure Static Web Apps, on the Free plan.” WORKFLOW.md: instructions for your agent. All data is in these text files. No database, no cloud, no account.">
</picture>
</p>

**At first the files say nothing about your app.** Your agent and the dashboard fill them while you work.

**The files are yours.** You can read and edit them without SimpleSDD. If you stop using it, they stay in your project.

**`AGENTS.md` is the file where an agent looks for instructions.** If you have no such file, the install creates it. If you have a `CLAUDE.md` or a `GEMINI.md`, the two lines go there too. A file that already has the text `@AGENTS.md` does not need them.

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
| `specs/INDEX.md` | The order of the files with your specs. Empty at first |
| `decisions/INDEX.md` | Ideas that you decided not to use. Empty at first |
| `visuals/README.md` | How your agent makes tables and diagrams |

**More files come later.** Your agent writes the specs, in files like `specs/shopping.md`. Your confirmations are saved there too.

</details>

<details>
<summary>See the output in a new project</summary>

```text
SimpleSDD 0.5.0 is in this project.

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

## You need only two commands

<table>
<tr><td><b>Install it once</b><br><code>npx @simplesdd/cli init</code><br>Then start a new chat and vibe code as usual. Do you already have an app? When you ask for the first change, your agent also writes the specs, the architecture and the constitution of your app.</td></tr>
<tr><td><b>Open the dashboard</b><br><code>npx @simplesdd/cli dashboard</code><br>See what your app does, and confirm specs when you want.</td></tr>
</table>

**Everything else happens by itself.** You vibe code as usual. With each change, your agent updates the specs too, so they match your app.

**Update to a new version**

```sh
npx @simplesdd/cli@latest update
```

## Simple spec driven development for vibe coders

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
| Green, **Confirmed** | You read it, and you agree |
| Gray, **Confirm** | You have not confirmed it yet |
| Yellow, **Reconfirm** | It changed after you confirmed it |
| **Chosen by the agent** | Your agent decided this. If you want something else, say so in chat |
| **Built by** | The AI model that last changed this part of the app |
| **E2E** | An automatic test uses this part of the app like a person |
| **Review** | How many errors the last review of the code found, and how many of them are fixed |
| **Simplify** | How many changes made the code simpler the last time |

</details>

<details>
<summary>What does the map show?</summary>

**All your specs on one big map.** Click **Map** in the dashboard, above the specs.

Drag the map to move it. Turn the wheel of the mouse to zoom. Click a dot to read its spec.

| On the map | What it means |
| :--- | :--- |
| Green dot | You confirmed it |
| Empty dot | You have not confirmed it yet |
| Yellow dot | It changed after you confirmed it |
| Gray line | Connects a spec with its group, like “Pay” with “Shopping” |
| Blue line | Connects two specs that change together, like “Gift card” and “Pay” |
| Question mark | The text is not finished. Ask your agent to finish it |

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

**Its checkmark turns green.** Green means: you read the spec, and you agree.

**If the spec changes later, it turns yellow.** You see the old and the new words:

> People see the <del>price</del> <ins>full price, with delivery,</ins> and pay by card.

Do you agree with the new words? Click **Reconfirm**.

**You do not have to confirm.** Your agent keeps building.

</details>

<details>
<summary>Where is my confirmation saved?</summary>

**In your project,** in the file of the spec. A confirmed spec has a line like `Confirmed: 2026-12-27 · 23196b21b7ba`: the day, and a short code for its words. When the words change, the code no longer fits, and the dashboard asks you again.

**The old words come from Git,** so commit after you confirm. If you do not use Git, you see them until the dashboard stops.

**Do you work on another computer too?** The checkmarks go with the folder `simplesdd/`. If you use Git, commit and push this folder as usual.

</details>

<details>
<summary>What are the specs, the architecture and the constitution?</summary>

They are text files about your app. You read them, so you do not have to read code.

**The specs say what your app does:**

> People can search for food and toys by name.

**The architecture says what you cannot see in the app:**

> The app runs on Azure Static Web Apps, on the Free plan.

**The constitution is the list of your rules:**

> Never ask people for personal data that the app does not need.

You decide the rules. Your agent writes the rest while you vibe code.

</details>

<details>
<summary>How do I change the constitution?</summary>

The constitution is the list of your rules. Open the tab **Constitution** in the dashboard and click “Add a rule”. You can edit and remove rules there too, or in the file `simplesdd/CONSTITUTION.md`. Example:

> Never ask people for personal data that the app does not need.

**Your agent follows the rules.** You write in chat: “Ask people for their birthday.” This breaks the rule, so your agent stops and asks you first.

**Do you already have an app?** Your agent writes the first rules. Change what you do not want.

</details>

<details>
<summary>What does a spec look like?</summary>

You write in chat: “Let people send an order back for 30 days.” Your agent builds it and writes this spec:

> **Return**<br>
> People can send an order back within 30 days.
>
> **Chosen by the agent**
> - People pay for sending it back.
> - Opened food cannot be sent back.

**Now you also see what your agent decided without you.** Do you want something else? Write: “Make the return free.” Your agent changes the app and the spec.

[See all specs of Pet Store →](https://simplesdd.dev/dashboard.html)

</details>

<details>
<summary>What do the lines in the file of a spec mean?</summary>

Your agent writes these lines, so you do not have to learn them. This is the spec “Return” of the example Pet Store:

```markdown
## Return
<!-- id: return -->

Parent: Shopping
Code: src/shopping/return/
Built by: Opus 5.6 (high)
Confirmed: 2026-12-27 · 23196b21b7ba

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
- **Code** is the folder with the code of the spec.
- **Built by** is the AI model that last changed this code, with its effort. `Opus 5.6 (high, ultracode)` says that ultracode was on: a mode of Claude Code in which several agents work on one task.
- **Confirmed** is the day when you clicked **Confirm** in the dashboard, and a short code for the words.
- **The line with `>`** says what people can do. Read it first.
- **Chosen by the agent** is what your agent decided, not you. If you want something else, say so in chat.
- **Details** are the smaller facts.

**Where is this text?** In the file `simplesdd/specs/shopping.md`, together with the other specs of the group “Shopping”. Everything about a spec stands in this one place.

**Can more lines stand under the title?** Yes:

- **E2E** names the end-to-end test of the spec, like `E2E: e2e/return.spec.ts`. This is a program that uses the app like a person and checks that it works.
- **Review** and **Simplify** say what the last check of the code did, like `Review: 2 found, 2 fixed` and `Simplify: 3 applied`. Your agent writes them when you ask for a review or a simplification. When what the spec does changes later, it deletes them: nobody has checked the new code yet.
- **Related** names the specs that change together with this one. The spec “Gift card” has the line `Related: Pay`. On the map, a blue line connects them.
- **A line of your own,** like `Asked by: Ona`. Ask your agent to write it. The dashboard shows it when you open the spec, under “Files”.

**Can one line name several things?** Yes, with a comma between them: `Code: src/shopping/pay/, src/api/pay.ts`. The same works for `E2E:` and `Related:`. `Code:` names only the main places, and `Related:` at most three specs.

**How does your agent know which file to open?** It searches the folder `simplesdd/specs/` for the titles, the summaries and the lines `Code:` and `Related:`.

[See all files of Pet Store](examples/pet-store/)

</details>

<details>
<summary>What are visuals and decisions?</summary>

**A visual is a table or a diagram.** You write in chat: “Show me in a table who can do what.” Then you see the table in the dashboard. When you confirm a visual in the dashboard, all specs that it explains turn green too.

**A decision is an idea that you dropped, and why.** Your agent writes it down. Example from Pet Store:

> 30 days to send an order back, not 14. People on holiday asked for more time.

So your agent does not suggest 14 days again.

</details>

## Update

Run this in a terminal, in your project folder, or ask your agent to run it:

```sh
npx @simplesdd/cli@latest update
```

**Then start a new chat:** your agent reads the new instructions there. If the dashboard was open, open it again.

**Your work stays:** your app, constitution, specs, architecture, visuals, decisions and confirmations.

**The update replaces two files,** the instructions for your agent: `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md`. If you changed them yourself, copy them to another place before the update.

**Did you delete a file of SimpleSDD?** For `CONSTITUTION.md`, `ARCHITECTURE.md` and the two `INDEX.md` files, the update adds an empty one. Your old text does not come back.

<details>
<summary>Show the installed version</summary>

Run `npx @simplesdd/cli version` in your project folder. It shows:

```text
simplesdd 0.5.0
This project: simplesdd/WORKFLOW.md is version 0.5.0
```

</details>

## Remove

**Your app stays as it is.** Do you want to keep your specs? Copy the folder `simplesdd/` to another place first. Then paste this in chat:

```text
Remove SimpleSDD from this project. Delete the folder simplesdd/. In AGENTS.md, CLAUDE.md, .claude/CLAUDE.md and GEMINI.md, delete the title "## SimpleSDD" and the line under it. Change nothing else.
```

<details>
<summary>Which lines are deleted in AGENTS.md?</summary>

```markdown
## SimpleSDD
Before answering a project request, read `simplesdd/WORKFLOW.md` and follow it.
```

</details>
