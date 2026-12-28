<div align="center">

<p><a href="https://simplesdd.dev"><img src="docs/favicon.svg" width="56" height="56" alt=""></a><br><b>SimpleSDD</b></p>

<h1>Simple spec driven development<br>for vibe coders</h1>

For new and existing projects

[Website](https://simplesdd.dev) · [Example dashboard](https://simplesdd.dev/dashboard.html) · [Commands](#you-need-only-two-commands) · [Questions](#questions)

[![npm version](https://badgen.net/npm/v/@simplesdd/cli)](https://www.npmjs.com/package/@simplesdd/cli) [![build status](https://badgen.net/github/checks/simplesdd/simplesdd/main?label=build)](https://github.com/simplesdd/simplesdd/actions) [![license](https://badgen.net/npm/license/@simplesdd/cli)](LICENSE)

<table align="center"><tr><td>

```sh
npx @simplesdd/cli init
```

```sh
npx @simplesdd/cli dashboard
```

</td></tr></table>

Free and open source, forever. No paid version.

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
<a href="docs/shot-specs.png"><img src="docs/readme/small-specs.png" width="172" alt="Specs. The dashboard of the example “Pet Store”. 29 of 31 specs are confirmed: they have a green checkmark. “Pay” and “Delivery” have a gray one with the word “Confirm”. Under each title stands what the app does, like: people can search for food and toys by name."></a>
<a href="docs/shot-map.png"><img src="docs/readme/small-map.png" width="172" alt="Map. All 31 specs on one map, in five groups: Shopping, Products, Offers, Help and Running the shop. Lines connect the specs that belong together. Green dots are confirmed. “Pay” and “Delivery” are empty. In the corner stand the buttons for zoom."></a>
<a href="docs/shot-map-spec.png"><img src="docs/readme/small-map-spec.png" width="172" alt="Confirm a spec. The map, zoomed in, with one spec open. “Pay” has a blue frame, and its spec stands beside it: people see the price and pay by card, and if the payment fails, nothing is charged. In it stands a gray checkmark with the word “Confirm”."></a>
</p>
<p align="center">
<a href="docs/shot-changed.png"><img src="docs/readme/small-changed.png" width="172" alt="Changed spec. The map with a spec that changed after the confirmation. “Pay” is yellow, and its spec shows the old and the new words: people now see the full price, with delivery."></a>
<a href="docs/shot-rules.png"><img src="docs/readme/small-rules.png" width="172" alt="Constitution. The constitution of the app: three rules, like: never ask people for personal data that the app does not need. It names the file, CONSTITUTION.md. Each rule has a button to edit it and one to remove it, and under the rules stands “Add a rule”."></a>
<a href="docs/shot-architecture.png"><img src="docs/readme/small-architecture.png" width="172" alt="Architecture. Architecture topics: where the app runs, the tech stack and what is saved. All are confirmed."></a>
</p>

<p align="center"><a href="https://simplesdd.dev/dashboard.html"><b>Try the example dashboard →</b></a></p>

<h2 align="center">You need only two commands</h2>

<table align="center">
<tr><td><b>Install it once</b><br><code>npx @simplesdd/cli init</code><br>Then start a new chat and vibe code as usual. Do you already have an app? When you ask for the first change, your agent also writes the specs, the architecture and the constitution of your app.</td></tr>
<tr><td><b>Open the dashboard</b><br><code>npx @simplesdd/cli dashboard</code><br>See what your app does, and confirm specs when you want.</td></tr>
</table>

**Everything else happens by itself.** You vibe code as usual. With each change, your agent updates the specs too, so they match your app.

**Update to a new version**

```sh
npx @simplesdd/cli@latest update
```

<h2 align="center">Questions</h2>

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
<summary>What happens when I confirm a spec?</summary>

**Its checkmark turns green.** Green means: you read the spec, and you agree.

**If the spec changes later, it turns yellow.** You see the old and the new words:

> People see the <del>price</del> <ins>full price, with delivery,</ins> and pay by card.

Do you agree with the new words? Click **Reconfirm**.

**You do not have to confirm.** Your agent keeps building.

</details>

<details>
<summary>Why not Spec Kit or OpenSpec?</summary>

**With [Spec Kit](https://github.com/github/spec-kit) and [OpenSpec](https://github.com/Fission-AI/OpenSpec), you describe first.** You say what you want. Your agent writes a spec and a plan. The code comes after that.

**With SimpleSDD, you see first.** You write “Add a button”. You see it, and now you know what you want: “Make it bigger”. The spec updates by itself.

**This is how vibe coding works.** The best ideas come when you see the result. And at the end you still have the specs.

</details>

<details>
<summary>What does SimpleSDD change in my project?</summary>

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

**Do you already have an app?** Ask for any change, as usual. Your agent also writes the specs, the architecture and the constitution of your app.

**The files are yours.** If you stop using SimpleSDD, they stay in your project.

</details>

<details>
<summary>How do I remove SimpleSDD?</summary>

**Your app stays as it is.** Do you want to keep your specs? Copy the folder `simplesdd/` to another place first. Then paste this in chat:

```text
Remove SimpleSDD from this project. Delete the folder simplesdd/. In AGENTS.md, CLAUDE.md, .claude/CLAUDE.md and GEMINI.md, delete the title "## SimpleSDD" and the line under it. Change nothing else.
```

</details>

<p align="center"><a href="INSTALL.md">More in the installation guide →</a></p>

<div align="center">

<br>
<p><img src="docs/readme/author.png" width="56" height="56" alt="Photo of Marius Kazlauskas"><br>Created by <b>Marius Kazlauskas</b><br>Questions or ideas? <a href="https://www.linkedin.com/in/marius-kazlauskas/">Find me on LinkedIn ↗</a></p>

[Installation guide](INSTALL.md) · [Version 0.5.0](CHANGELOG.md) · [Free and open source (MIT license)](LICENSE)

</div>
