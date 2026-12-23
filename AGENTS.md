# AGENTS.md

This repo is SimpleSDD itself: a convention shipped as Markdown, and one small command that installs it and shows a dashboard.

## What is where

| Path | What |
| :--- | :--- |
| `simplesdd/` | The template that users copy. It is the product. It is not this repo's own spec folder: never fill it in. |
| `bin/`, `lib/` | The `simplesdd` command: `init`, `dashboard`, `constitution`, `check`, `update`, `version`. Plain Node.js, no dependencies. |
| `test/` | Tests for the command, and for the rules of this file. Run `npm test`. |
| `README.md`, `INSTALL.md`, `CHANGELOG.md` | The docs. |
| `docs/` | The website simplesdd.dev, served by GitHub Pages. One hand-written `index.html`. |
| `examples/` | Filled-in `simplesdd/` folders. The example dashboard shows `examples/sample/`: its texts are generic and name what they are. The docs tell the story of `examples/pet-store/`. |
| `skills/` | Optional Agent Skills. |
| `.github/workflows/publish.yml` | Runs the tests after every push to `main`. Publishes to npm when `package.json` has a version that npm does not have. npm trusts this file by its name: do not rename it. |

## Change these together

When you change one, change the others in the same task. Then run `npm test`.

- **The install prompt.** `README.md`, `INSTALL.md`, `docs/index.html`, `skills/simplesdd-init/SKILL.md`. The command `init` in `lib/cli.mjs` does the same steps.
- **The spec format and the index columns.** `simplesdd/WORKFLOW.md`, `simplesdd/visuals/README.md`, `simplesdd/specs/INDEX.md`, `simplesdd/decisions/INDEX.md`, `lib/parse.mjs`, `lib/dashboard.mjs`, `lib/review.mjs`, `README.md`, `INSTALL.md`, `docs/index.html`, `examples/`, `skills/`.
- **The template copy.** Each `examples/*/simplesdd/WORKFLOW.md` is a copy of `simplesdd/WORKFLOW.md`, and each `visuals/README.md` there is a copy of `simplesdd/visuals/README.md`.
- **The example dashboard.** After a change to `lib/` or `examples/`, build it again:
  `node bin/simplesdd.mjs dashboard --dir examples/sample --no-open --out docs/dashboard.html`
  Then take `docs/dashboard.png`, `docs/dashboard-mobile.png` and `docs/og.png` again, with the spec group and the first spec item confirmed.
- **The map.** `lib/map.mjs`, and the rules for `#map` in `lib/dashboard.mjs`. A dot always has the state of its card, and only specs have dots, so the map matches the number of confirmed specs. CSS places the groups in the order of the index. `README.md`, `INSTALL.md` and `docs/index.html` say what the colours and the lines mean.
- **The diagram.** `docs/daily.svg` and `docs/daily-mobile.svg` say the same. `README.md`, `INSTALL.md` and `docs/index.html` show it.
- **The animation.** On the site a scene stands in place of the diagram: `.demo` in `docs/index.html`. It shows the principle with its own small example, a sample button with no label. Three windows show a chat, the built page and the spec. The page and the spec stand in one group, as the result of the chat. On a wide screen the arrow, the button and the spec stand on one line. The bar of the spec window shows the file of the spec, `/specs/button.md`. The scene starts as one still picture: the state after the first two prompts, with nothing confirmed. A violet dashed line marks what the second prompt changed: the new part of the button and the new word in the spec. A small violet star stands at the top left of each dashed line. Nothing has a violet fill, and the prompts carry no mark. Play, under the scene, shows the animation with three prompts. The button shows the length of the animation in seconds and fills up while it plays. The length does not count the last frame: the button is full and says Back while the last frame stays. The page and the spec are pale only at its start, until the first result appears. After that no window gets pale. No mouse pointer and no mark show the click: the checkmark turns green. A new word is bold while its mark shows: the violet glow, or the green of a tracked change. The bold fades into normal text together with the mark. The parts of the violet mark run on one clock: the star appears with the word, the button on the page grows at the same pace, and the star fades with the glow. The mark is gone before the click. There the page and the spec change in the same step, the user confirms the spec, a third prompt changes it again, the confirmed spec turns yellow and shows the change as a tracked change, a round arrow stands in place of the confirmation, and the user confirms again. The last frame stays for 5 seconds and fades into the still picture. The button has three sizes: small, middle, big. A reader who turned motion off sees the still diagram.
- **The title.** The title and the subtitle say the same in `docs/index.html` (`title`, `description`, the `og:` tags, `h1`, `ul.intro`), `README.md` and `INSTALL.md`. The subtitle is three lines, each with a check mark. On the site the three lines stand under the animation, as a list in a card at the left. The three notes on confirmation stand at the right of it. On a narrow screen they stand one under another. The descriptions join the three lines into three sentences. The description in `package.json` starts with the title. `docs/og.png` shows the title and the three lines. Right under the title stands one line, “For new and existing projects”: `.sub` on the site, and the line under the title in `README.md` and `INSTALL.md`.
- **The install box.** On the site it stands under the line “For new and existing projects”, before the animation. Tabs for npm, pnpm, yarn and bun, and in the box the command `init` for the chosen tab. Under the box, one line with the command `update`. Both commands follow the tab.
- **The agents.** The line “Works with any AI coding agent” names the same agents in `docs/index.html` (`.compat`, under the three lines), `README.md` and `INSTALL.md`.
- **The questions.** `README.md` and `docs/index.html` answer the same questions the same way. The site may hold fewer.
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
