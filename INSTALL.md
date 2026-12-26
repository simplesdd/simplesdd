# Install SimpleSDD

Your agent writes down what your app does, in texts called specs. You can read and confirm them in the dashboard, a page in your browser. SimpleSDD is free and open source.

Works with any AI coding agent: **Claude Code, Codex, GitHub Copilot, Grok Build (was Cursor), Devin Desktop (was Windsurf), Antigravity** and any other that follows project instructions and edits files.

**1. Run this in a terminal, in your project folder.** Or ask your agent to run it. It needs Node.js 18 or newer. No Node.js? [Install from chat](#chat). The first time, npx asks “Ok to proceed?”: press Enter.

```sh
npx @simplesdd/cli init
```

**2. Start a new chat** in the same project and vibe code as usual.

**3. Open the dashboard any time.** Say in chat: “Open my SimpleSDD dashboard.”

**One install.** The dashboard comes with it. There is nothing more to install.

## What SimpleSDD changes in your project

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

**No Git commit.** SimpleSDD never commits. You do it as usual.

**Is the folder `simplesdd/` already there?** Then the install stops and changes nothing. Use the [update](#update).

<details>
<summary>See the output in a new project</summary>

```text
SimpleSDD 0.1.3 is in this project.

+ simplesdd/ARCHITECTURE.md
+ simplesdd/CONSTITUTION.md
+ simplesdd/decisions/INDEX.md
+ simplesdd/specs/INDEX.md
+ simplesdd/visuals/README.md
+ simplesdd/WORKFLOW.md
+ AGENTS.md

Next
1. Start a new chat and give your coding agent a task as usual.
2. Try the result. Your agent keeps the spec up to date as you make changes.
3. When you want, say in chat: Open my SimpleSDD dashboard
Optional: type simplesdd-constitution in chat. Your agent suggests rules for your constitution.

The dashboard is included. There is nothing more to install.
Nothing was committed.
```

</details>

<details>
<summary>What if I already have code?</summary>

**Your code stays as it is,** and the list of specs starts empty. To create specs from your code, say in chat: “Write specs for what this project already does.”

**You can also go on as usual.** Your agent writes a spec for each part that it changes.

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

## Commands

<table>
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

## Simple spec-driven development for vibe coders

For new and existing projects

✓ You vibe code as usual<br>
✓ The specs update automatically<br>
✓ You can read and confirm specs any time

![Vibe code as usual: chat with your AI agent, try the result, change it. The spec is updated automatically. Confirm it in the dashboard when you want.](docs/daily.svg)

## Dashboard

[![The dashboard of the example “Pet Store”. 5 of 7 specs are confirmed: they have a green checkmark. “Pay” and “Delivery” have a gray one with the word “Confirm”. Under each title stands what the app does, like: people can search for food and toys by name.](docs/shot-specs.png)](https://simplesdd.dev/dashboard.html)

[![The map with one spec open. “Pay” has a blue frame, and its spec stands under it: people see the price and pay by card, and if the payment fails, nothing is charged. Beside it stands a gray checkmark with the word “Confirm”.](docs/shot-map-spec.png)](https://simplesdd.dev/dashboard.html)

[Try the example dashboard →](https://simplesdd.dev/dashboard.html) · No sign-in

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

<details>
<summary>Where is the dashboard page saved?</summary>

It is one file in the folder `.cache/simplesdd` in your user folder, and it works offline. The command shows its full path. To save the page in another place, run `npx @simplesdd/cli dashboard --out dashboard.html --no-open`.

</details>

<details>
<summary>What happens when I confirm a spec?</summary>

**The checkmark turns green.** It means: you read this text, and it is right.

**The spec is not locked.** When your agent changes it later, it turns yellow and shows the old and the new words. To confirm the new text, click **Reconfirm**.

**You do not have to confirm.** Your agent never waits for it.

**Your confirmations are saved in your browser,** not in your project. In another browser, on another computer or in a copy of the project folder, all specs are gray again. The same happens when you clear the browser data, or move or rename the project folder. SimpleSDD sends nothing to the internet.

</details>

<details>
<summary>What are the constitution, the specs and the architecture?</summary>

**Three kinds of text files about your app,** in the folder `simplesdd/`. You choose the rules in the constitution. Your agent writes the rest.

**Constitution:** the list of your rules, like “Never ask people for personal data that the app does not need.” Your agent asks you before it breaks a rule. The list can stay empty. To change it, say so in chat. For ideas, type `simplesdd-constitution` there.

**Specs:** what your app does, like “People can search for food and toys by name.” Ask for something in chat. Your agent builds it and writes the spec. So you can check the result without reading code. And your agent reads the specs before each change, so it does not forget what you asked for. Is something wrong? Say it in chat, and your agent corrects it.

**Architecture:** what you cannot see on the screen, like “The app runs on Azure Static Web Apps, on the Free plan.” It also says what the app is built with, what is saved, who can log in and what it costs. Your agent writes it while building. Is something missing? Ask in chat: “Where is my data saved?” Your agent adds the answer.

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

## Update

**To update,** run this in a terminal, in your project folder:

```sh
npx @simplesdd/cli@latest update
```

**Your work stays:** your app, constitution, specs, architecture, visuals, decisions and confirmations.

**Two files are replaced:** `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md`, the instructions for your agent. If you changed them, your changes are lost.

**Is a file missing?** For `CONSTITUTION.md`, `ARCHITECTURE.md` and the two `INDEX.md` files, the update makes a new, empty one. Your old text does not come back.

<details>
<summary>Show the installed version</summary>

Run `npx @simplesdd/cli version` in your project folder. It shows:

```text
simplesdd 0.1.3
This project: simplesdd/WORKFLOW.md is version 0.1.3
```

</details>

## Remove

**Paste this prompt in chat.** It deletes the folder `simplesdd/` with your specs, constitution and architecture. To keep them, copy the folder to another place first. Your app stays as it is.

```text
Remove SimpleSDD from this project.
1. Delete the folder simplesdd/.
2. In AGENTS.md, CLAUDE.md, .claude/CLAUDE.md, GEMINI.md and any other project instructions, delete the title "## SimpleSDD" and the line under it. If a file is empty after that, delete the file.
3. Change nothing else.
```

**The dashboard page** is a file with the name of your project, in the folder `.cache/simplesdd` in your user folder. You can delete it too.

<details>
<summary>Which lines are deleted in AGENTS.md?</summary>

```markdown
## SimpleSDD
Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.
```

</details>
