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

**Your agent adds the specs as you build,** in files like `specs/friends.md`.

**No Git commit.** SimpleSDD never commits. You do it as usual.

**Is the folder `simplesdd/` already there?** Then the install stops and changes nothing. Use the [update](#update).

<details>
<summary>See the output in a new project</summary>

```text
SimpleSDD 0.1.1 is in this project.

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

| You want to | Do this | New project | Existing project |
| :--- | :--- | :---: | :---: |
| Install SimpleSDD | Terminal: `npx @simplesdd/cli init` | ✓ | ✓ |
| Create specs from your code | Chat: “Write specs for what this project already does.” | – | ✓ |
| Build something and get its spec | Chat: “Add a button” | ✓ | ✓ |
| Open or refresh the dashboard | Terminal: `npx @simplesdd/cli dashboard`<br>Chat: “Open my SimpleSDD dashboard.” | ✓ | ✓ |
| Change the constitution | Chat: `simplesdd-constitution` | ✓ | ✓ |
| Ask about the architecture | Chat: “Where is my data saved?” | ✓ | ✓ |
| Update SimpleSDD | Terminal: `npx @simplesdd/cli@latest update` | ✓ | ✓ |

Run the terminal commands in your project folder, or ask your agent to run them. The first time, npx asks “Ok to proceed?”: press Enter.

In chat, use your own words and your own language. Your agent writes the specs in your language too.

## Simple spec-driven development for vibe coders

For new and existing projects

✓ You vibe code as usual<br>
✓ The specs update automatically<br>
✓ You confirm specs and control your project

![Vibe code as usual: chat with your AI agent, try the result, change it. The spec is updated automatically. Confirm it in the dashboard when you want.](docs/daily.svg)

## Dashboard

[![The dashboard of the example “Chat App”. 6 of 10 specs are confirmed. “Friends” and “Add a friend” have a green checkmark. “Find a friend” is yellow: it changed after the confirmation, from “by name” to “by phone number”. “Remove a friend” is new and gray.](docs/shot-specs.png)](https://simplesdd.dev/dashboard.html)

[![The map with one spec open. “Block” has a blue frame, and its spec stands under it. It is yellow and shows the words that changed.](docs/shot-map-spec.png)](https://simplesdd.dev/dashboard.html)

[Try the example dashboard →](https://simplesdd.dev/dashboard.html) · No sign-in

**To open it,** say in chat: “Open my SimpleSDD dashboard.” The page does not change by itself, and a reload does not help. To see the newest specs, say it again.

| Tab | What is there |
| :--- | :--- |
| **Specs** | What your app does. Click the title of a spec to read everything |
| **Visuals** | Tables and diagrams that explain several specs at once. You see this tab after your first visual |
| **Architecture** | What you cannot see in your app: where it runs, what is saved, who can log in, what it costs |
| **Constitution** | The list of your rules |

| You see | It means |
| :--- | :--- |
| Green, **You** | You confirmed it. To undo, click the checkmark again |
| Gray, **New** | You have not confirmed it yet. To confirm it, click the checkmark |
| Yellow, **Changed** | It changed after you confirmed it. You see the old and the new words. To confirm the new text, click the round arrow |
| **Removed**, at the top | You confirmed it, and it is no longer there. **Confirm removal** only takes it off this list |
| **Chosen by the agent** | Your agent decided this without asking you. To change it, say so in chat |
| **Built by** | The AI model that last changed the code, and its effort setting, like “high” |
| **✓ E2E** | An end-to-end test covers it: a test that uses your app as a person would. **No E2E**: there is no such test yet. To get one, ask in chat |

**The map** shows which specs belong together. With two specs or more, click **Map** above them. Each small dot is a spec, each big dot is a group. Click a dot to read and confirm its spec.

| On the map | It means |
| :--- | :--- |
| Gray line | The spec belongs to this group |
| Blue line | One spec mentions the other |
| Question mark | The spec is not finished. Ask your agent to finish it |

**The numbers at the top of the dashboard.** Chat App has 8 specs in 2 groups, **Friends** and **Chats**. A group has its own checkmark, so the dashboard counts 8 + 2 = 10: “6 of 10 specs confirmed”. This checkmark confirms only the one sentence of the group, not its specs. Only the 8 specs can have a test: “6 of 8 with E2E”.

<details>
<summary>Where is the dashboard page saved?</summary>

It is one file in the folder `.cache/simplesdd` in your user folder, and it works offline. The command shows its full path. To save the page in another place, run `npx @simplesdd/cli dashboard --out dashboard.html --no-open`.

</details>

<details>
<summary>What happens when I confirm a spec?</summary>

**The checkmark turns green.** It means: you read this text, and it is right.

**The spec is not locked.** When your agent changes it later, it turns yellow and shows the old and the new words. To confirm the new text, click the round arrow.

**You do not have to confirm.** Your agent never waits for it.

**Your confirmations are saved in your browser,** not in your project. In another browser, on another computer or in a copy of the project folder, all specs are gray again. The same happens when you clear the browser data, or move or rename the project folder. SimpleSDD sends nothing to the internet.

</details>

<details>
<summary>What are the constitution, the specs and the architecture?</summary>

**Three kinds of text files about your app,** in the folder `simplesdd/`. You choose the rules in the constitution. Your agent writes the rest.

**Constitution:** the list of your rules, like “Never show ads, and never sell a phone number.” Your agent asks you before it breaks a rule. The list can stay empty. To change it, say so in chat. For ideas, type `simplesdd-constitution` there.

**Specs:** what your app does, like “People find a friend by phone number.” Ask for something in chat. Your agent builds it and writes the spec. So you can check the result without reading code. And your agent reads the specs before each change, so it does not forget what you asked for.

**Architecture:** what you cannot see on the screen, like “The app runs on Azure Static Web Apps, on the Free plan.” It also says what is saved, who can log in and what the app costs. Your agent writes it while building. Is something missing? Ask in chat: “Where is my data saved?” Your agent adds the answer.

</details>

<details>
<summary>How do I change the constitution?</summary>

**Say in chat what you want to change,** like “Add a rule: never show ads.” or “Remove rule 2.” The constitution is the list of your rules. Your agent shows you the change first, and saves it only after your yes.

**Do you want ideas?** Type `simplesdd-constitution` in chat. Your agent suggests rules with numbers. Answer “1 and 3” to save only these two.

**In a terminal, without AI.** Run `npx @simplesdd/cli constitution` in your project folder. There you add, edit or remove a rule yourself.

**What is a good rule?** One that is true for the whole app, like “Never show ads, and never sell a phone number.” A wish about one feature belongs in the spec of that feature.

**Does your app already break a new rule?** Your agent tells you before you choose.

**The constitution is not locked.** Anybody who works on your project can edit the file. To see changes, open the tab **Constitution** in the dashboard and click “Remember these rules”. Open the dashboard again later: it shows what changed.

</details>

<details>
<summary>What does a spec look like?</summary>

This is one spec of Chat App. Your agent writes it, so you do not have to learn this format:

```markdown
## Block
<!-- id: block -->

Parent: Friends

> People can block anybody. The blocked person cannot write to them (see Send a message).

### Chosen by the agent
- The blocked person gets no message about it.

### Details
- The blocked person cannot see their profile photo. Everybody else can.
- The blocked person cannot send them a request.
- People can unblock a person at any time.
```

**Friends** is its group. Specs that belong together are in one group, and one sentence says what they are for.

**Chosen by the agent** lists what your agent decided without asking you. To change it, say so in chat.

All specs are in one list, `simplesdd/specs/INDEX.md`. **Feature** is the name of the spec, **Spec** is its file:

```markdown
| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Block | friends.md | src/friends/block/ | Fable 5.2 (high) | e2e/block.spec.ts |
```

[See all files of Chat App](examples/chat/)

</details>

<details>
<summary>What are visuals and decisions?</summary>

**A visual** is a table or a diagram that explains several specs at once. In Chat App one table shows who can write a message, send a photo and see the profile photo.

**One click confirms a visual and its specs.** Your agent offers a visual when it helps. You can also ask: “Show me this as a table.”

**A decision** is an idea that you dropped, with the reason. In Chat App people first found a friend by name. Ten people had the same name, so now people use the phone number.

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
simplesdd 0.1.1
This project: simplesdd/WORKFLOW.md is version 0.1.1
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
