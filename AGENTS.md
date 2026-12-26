# AGENTS.md

This repo is SimpleSDD itself: a convention shipped as Markdown, and one small command that installs it and shows a dashboard.

## What is where

| Path | What |
| :--- | :--- |
| `simplesdd/` | The template that users copy. It is the product. It is not this repo's own spec folder: never fill it in. |
| `bin/`, `lib/` | The `simplesdd` command: `init`, `dashboard`, `constitution`, `check`, `update`, `version`. Plain Node.js, no dependencies. |
| `test/` | Tests for the command, and for the rules of this file. Run `npm test`. |
| `README.md`, `INSTALL.md`, `CHANGELOG.md` | The docs. |
| `docs/` | The website simplesdd.dev, served by Azure Static Web Apps. One hand-written `index.html`. |
| `examples/` | Filled-in `simplesdd/` folders. The example dashboard and the pictures on the site show `examples/pet-store/`, a small online shop. The summary of each spec in it is one or two sentences. The docs take all their examples from it. `examples/chat/` and `examples/invoice-app/` are two more projects to read. `examples/sample/` has generic texts that name what they are: the tests use it. The tests also use `test/fixtures/pet-store/`, an older and smaller Pet Store. |
| `skills/` | Optional Agent Skills. |
| `.github/workflows/publish.yml` | Runs the tests after every push to `main`. Publishes to npm when `package.json` has a version that npm does not have. npm trusts this file by its name: do not rename it. |
| `.github/workflows/website.yml` | Runs the tests after every push to `main`, then puts `docs/` on simplesdd.dev. Azure trusts the `main` branch of this repo, so no key is stored. The site is `swa-simplesdd` in the resource group `rg-simplesdd`, on the Free plan. |

## Change these together

When you change one, change the others in the same task. Then run `npm test`.

- **The install prompt.** `README.md`, `INSTALL.md`, `docs/index.html`, `skills/simplesdd-init/SKILL.md`. The command `init` in `lib/cli.mjs` does the same steps.
- **The spec format and the index columns.** `simplesdd/WORKFLOW.md`, `simplesdd/visuals/README.md`, `simplesdd/specs/INDEX.md`, `simplesdd/decisions/INDEX.md`, `lib/parse.mjs`, `lib/dashboard.mjs`, `lib/review.mjs`, `README.md`, `INSTALL.md`, `examples/`, `test/fixtures/`, `skills/`.
- **The template copy.** Each `examples/*/simplesdd/WORKFLOW.md` and `test/fixtures/pet-store/simplesdd/WORKFLOW.md` is a copy of `simplesdd/WORKFLOW.md`, and each `visuals/README.md` there is a copy of `simplesdd/visuals/README.md`.
- **The example dashboard and its pictures.** After a change to `lib/` or `examples/pet-store/`, build the page again:
  `node bin/simplesdd.mjs dashboard --dir examples/pet-store --no-open --out docs/dashboard.html`
  Then take the pictures `docs/shot-*.png` and `docs/og.png` again. They go from the simplest to the one with every detail: Specs, Map, Confirm a spec, Constitution, Architecture, Changed spec. The example holds no visual, so no picture shows the tab Visuals. The first five show only two states, “You” and “Confirm”, and the open spec on the map waits for its first confirmation. They leave out the models, the tests and the buttons for the rules: hide `.stats .stat:nth-child(n+2)`, `article .meta`, `.actions` and `.watch` for them. Only the last one shows a spec that changed since the confirmation, with everything on the page. For it, confirm “Return” on a page that says 14 days, then open the page of today. Each has a second picture for a narrow screen, `shot-*-mobile.png`. Each picture starts at the top of the page, so it shows the name of the app. Most of the small pictures show the lower part, `.low`. The small pictures of the map are the ones for a narrow screen: their titles are big enough to read. `shot-map.png` and `shot-map-spec.png` have the same frame: the map with nothing picked, and with the spec of one dot open. The section “Screenshots” holds the pictures small, each with its name under it, and a last tile that opens the example dashboard. The text under the title says what the specs and the dashboard are, and names the example, Pet Store. A click opens the full picture with one line of text: `.viewer`. The arrows beside it lead to the next one. `INSTALL.md` shows the list and the map with an open spec.
- **The README.** `README.md` looks like the site: the same parts in the same order, in the middle of the page, and the long texts under “Questions”, each in its own `<details>`. GitHub shows no CSS, so its pictures stand in `docs/readme/`. Take them from the site again after a change there, at double size, on a transparent page: `scene*.png` is the figure `.flow`, wide and narrow, light and dark. `files*.png` is the list `.files`, wide and narrow. `small-*.png` are the small screenshots, each with its name in the picture. `author.png` is the round photo.
- **Who writes what.** On the site, `#files` between the screenshots and the commands: three windows, one for the constitution, the specs and the architecture. Each shows its file with no folder `simplesdd` in front, like `/specs/shopping.md`, what it holds, a sentence from `examples/pet-store/` and who writes it. A line under the title says that the sentences come from Pet Store. Green means “You decide”, blue with the star of the agent means “Automatic”. The colored parts start on one line. `simplesdd/WORKFLOW.md` holds the rules behind it.
- **The map.** `lib/map.mjs`, and the rules for `#map` in `lib/dashboard.mjs`. A dot always has the state of its card, and only specs have dots, so the map matches the number of confirmed specs. CSS places the groups in the order of the index. The switch `List | Map`, `#view`, stands above the specs on the left, and both words always stay. A picked dot has a frame around its mark and its title, `.open`. Its card, `#peek`, stands beside it on the side where it hides the least: a dot that belongs to the picked one counts three times, the switch twice. A small arrow on the edge of the card points at the dot. A curved line ends beside a title, not behind it. `README.md` and `INSTALL.md` say what the colours and the lines mean. The title of the dashboard is the name of the project.
- **The diagram.** `INSTALL.md` shows `docs/daily.svg`.
- **The scene.** On the site, under the title “Don’t lose control of your project” and the line “Know what AI built, without reading code”, one still picture shows the principle with its own small example, a sample button with no label: `.demo` in `docs/index.html`. Nothing in it moves. Three windows show a chat with two prompts, the built page and the spec. The page and the spec stand in one group, as the result of the chat. On a wide screen the arrow, the button and the spec stand on one line. The bar of the spec window shows the file of the spec, `/specs/button.md`. A violet dashed line with a small star marks what the second prompt changed: the new part of the button and the new word in the spec. Nothing else is violet. The spec is not confirmed: its checkmark is gray.
- **The notes around the scene.** The three lines of the subtitle stand around the scene, `ul.intro`, in the font of the page: it is easy to read on every computer. A drawn arrow leads from each note to its thing: the chat, the new word in the spec, the checkmark. The tip of an arrow stands near its thing, not on it. After a change to the scene, look at each arrow at 1280, 800, 390 and 320 pixels, and in the dark.
- **The title.** The title and the subtitle say the same in `docs/index.html` (`title`, `description`, the `og:` tags, `h1`, `ul.intro`), `README.md` and `INSTALL.md`. The subtitle is three lines. The third one says “You can”: nobody has to confirm. In `INSTALL.md` and `docs/og.png` each has a check mark. On the site they are the notes around the scene, and `README.md` shows the picture of it. The descriptions join the three lines into three sentences. The description in `package.json` starts with the title. `docs/og.png` shows the title and the three lines. Under them stands the top of the example dashboard, Pet Store, without the switch `#view`. Right under the title stands one line, “For new and existing projects”: `.sub` on the site, and the line under the title in `README.md` and `INSTALL.md`.
- **The install box.** On the site and in `README.md` it stands under the line “For new and existing projects”, before the scene. Tabs for npm, pnpm, yarn and bun, and in the box two commands with no words beside them: `init` and `dashboard`. The line under the box says only “Free and open source”. The table of commands and the comparison follow the tab too. `INSTALL.md` starts with three steps: `init`, a new chat, and the dashboard. It says there what SimpleSDD needs, and links to the question on the install from chat. An agent reads `AGENTS.md` only at the start of a chat.
- **The table of commands.** `docs/index.html`, `README.md` and `INSTALL.md` hold the same table: what you want, what to run or say, and whether it is for a new project, an existing one or both. `init` only copies files. Specs of code that is already there come from the agent, in chat.
- **The agents.** The line “Works with any AI coding agent” names the same agents in `docs/index.html` (`.compat`, under the scene), `README.md` and `INSTALL.md`. An agent with a new name keeps the old one beside it: “Grok Build (was Cursor)”.
- **The questions.** `README.md` and `docs/index.html` answer the same questions with the same words, and `INSTALL.md` takes the answers too. The site holds only a few and links to `README.md` for the rest. A question and its answer use the same name for a thing. The first one explains the constitution, the specs and the architecture. Its examples are sentences from `examples/pet-store/`. The question about the spec format shows the spec “Return” of `examples/pet-store/` and its row of the index.
- **The author.** On the site and in `README.md`, between the questions and the footer: a photo, the name and one link to LinkedIn, `.author`. The photo is `docs/marius-kazlauskas.jpg`.
- **The messages of the command.** A test in `test/` reads the text. `INSTALL.md` shows the output of `init` and `version`. `README.md`, `INSTALL.md`, `docs/index.html`, `CHANGELOG.md` and `skills/simplesdd-init/SKILL.md` say what `update` does.
- **The comparison.** The section “Why not Spec Kit or OpenSpec?” and its table say the same in `README.md` and `docs/index.html`. Check each fact against the live Spec Kit and OpenSpec repos. Update the "Checked on" date.
- **The package name.** On npm the package is `@simplesdd/cli`, and the command in it is `simplesdd`. The docs, the template and the messages write the whole command: `npx @simplesdd/cli dashboard`.
- **The version.** A push to `main` with a new version publishes it. `package.json`, line 3 of `simplesdd/WORKFLOW.md`, `README.md`, `INSTALL.md`, `docs/index.html`, `CHANGELOG.md`.

## Limits

- The files in `simplesdd/` stay plain Markdown. An agent can follow them without the command.
- The command has no dependencies and no build step. It makes no network call, sends no telemetry and never commits.
- `simplesdd/WORKFLOW.md` stays under 120 lines. An agent reads it before every task.
- The website and the dashboard page load nothing from other servers: no fonts, no scripts, no trackers.

## Writing style

- Short blocks: a bold lead-in, then one or two sentences.
- Plain words. A reader who is not a native English speaker must be able to follow.
- Say what something does. Leave out why it was designed that way.
- The name is one word: SimpleSDD. Never write it with a hyphen.
- The user confirms a spec. Never write “approve”.
- In texts for the user, one thing has one name. The constitution is the list of their rules: not “project rules” or “promises”. The app is what they build. A spec is a spec: not a “spec item” or a “feature”. The project is its folder: not a “repo”. Data is saved, and people log in. `simplesdd/WORKFLOW.md` speaks to the agent and keeps its own words.
- An example is concrete, like in a real system, and costs nothing: Azure Static Web Apps, Free plan.
