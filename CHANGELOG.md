# Changelog

## 0.5.0 — 2026-12-28

- **Review and Simplify.** After a review or a simplification, your agent writes the result beside the title of the spec: `Review: 2 found, 2 fixed`, `Simplify: 3 applied`. The dashboard shows it on the card.
- **Ultracode.** The line `Built by:` says when ultracode, a mode of Claude Code, was on: `Opus 5.6 (high, ultracode)`.
- **Several places.** `Code:` and `E2E:` can name several paths, with a comma between them.
- **Update.** `npx @simplesdd/cli@latest update` replaces two files, the instructions for your agent: `simplesdd/WORKFLOW.md` and `simplesdd/visuals/README.md`. It adds a starter file that is missing. It changes no other file, and it no longer converts the files of the first versions.
- **Decisions.** One row in `simplesdd/decisions/INDEX.md` is the whole decision, with the reason. SimpleSDD reads no second file for it.
- **Check.** `check` says when `simplesdd/ARCHITECTURE.md` or the heading `## Rules` in `simplesdd/CONSTITUTION.md` is missing.
- **Example.** [Invoice App](examples/invoice-app/) has the format of today.

## 0.4.0 — 2026-12-28

- **Related specs.** A spec names the specs that change together with it, in a line under its title: `Related: Pay`. Before, a relation was only a text like “(see Pay)”. The dashboard shows the line when you open the spec, under “Files”. `npx @simplesdd/cli@latest update` adds these lines to your specs. Then start a new chat.
- **Map.** The blue lines come from `Related:`. Each spec stands on the side where its lines are short, so fewer lines cross. A line does not go behind a title when there is another way.
- **Docs.** On a phone you can swipe from one screenshot to the next. A small screenshot shows a part of the picture that opens. The answer on what the install adds names the place: the root folder of your project.

## 0.3.1 — 2026-12-27

- **Docs.** The answers in the README and on the site hold the main idea and a sample from Pet Store. The details stand in `INSTALL.md`. The install from chat without Node.js is gone from the docs. The command `simplesdd` and the dashboard did not change.

## 0.3.0 — 2026-12-27

- **Everything about a spec stands in one place.** Its code path, the AI model that built it, its end-to-end test and your confirmation are lines under its title: `Code:`, `Built by:`, `E2E:`, `Confirmed:`. Before, they stood in a table in `specs/INDEX.md` and in the file `CONFIRMED.md`. `npx @simplesdd/cli@latest update` moves them. Your confirmations stay. Then start a new chat.
- **Lines of your own.** A line like `Review: 3 found, 3 fixed` can stand there too. The dashboard shows it when you open the spec, under “Files”.
- **`specs/INDEX.md`** only lists the files. The dashboard shows them in this order.
- **The old words of a changed spec** come from your Git history, so commit after you confirm. A spec that your agent deleted takes its confirmation with it: the mark “Removed” is gone.
- **Docs.** On the site, the screenshots stop at the first and the last one. The spaces between the parts of the page are even on every screen.

## 0.2.0 — 2026-12-27

- **Your confirmations are saved in your project.** Before, only your browser remembered them. Now a confirmed spec has the line `Confirmed: 2026-12-27` in its file, and `simplesdd/CONFIRMED.md` keeps the words that you confirmed. The checkmarks are the same in every browser and on every computer with your project. The confirmations of older versions do not move over: click Confirm once more.
- **The dashboard updates by itself.** `npx @simplesdd/cli dashboard` starts a small program on your computer. It shows the files of `simplesdd/`, saves your clicks in them and shows each change of your agent right away. No other computer can open it, and it sends nothing to the internet. It stops by itself half an hour after you close the page. `--out` writes a copy of the page, as before.
- **Constitution.** You change the rules in the dashboard or in the file `simplesdd/CONSTITUTION.md`. The dashboard saves each change right away. Before, it wrote a message that you had to send in chat. `simplesdd-constitution` and `npx @simplesdd/cli constitution` are gone. The update takes the line about `simplesdd-constitution` out of your `CONSTITUTION.md`. Your rules stay.
- **An app that you already have.** When you ask for the first change, your agent also writes the specs, the architecture and at most five rules of your app. You do not have to ask for this.
- **Map.** One big map for all specs: drag it to move, and zoom with the wheel of the mouse, with two fingers that move apart, or with the buttons.
- **Two commands.** You need only `init` and `dashboard`. Your agent does the rest. When the files of your project are from an older version, `dashboard` says so and names the command: `npx @simplesdd/cli@latest update`.
- **Example.** [Pet Store](examples/pet-store/) now has 26 specs in 5 groups.
- **Docs.** The site and the README show in one picture what the install adds to your project.

## 0.1.4 — 2026-12-27

- **Docs.** The questions and answers are simpler: each one starts with the answer, and steps stand in a list. The marks in the dashboard and the map have their own questions. On the site, the comparison with Spec Kit and OpenSpec fits the screen of a phone. The command `simplesdd` and the dashboard did not change.

## 0.1.3 — 2026-12-27

- **Docs.** The commands in the README and on the site are easier to read on a phone. The section “Who writes what” is gone: the first question says the same. The command `simplesdd` and the dashboard did not change.

## 0.1.2 — 2026-12-26

- **The whole plan stands in the specs.** Your agent writes formats, calculations, limits and steps into the Details of a spec or an architecture topic, where you can confirm them. It makes no page of its own for them, also not one “for the agent”. If your project has such a page, your agent asks once whether to move it.
- **Confirm and Reconfirm.** The button on a spec says what a click does: “Confirm” in place of “New”, and “Reconfirm” in place of “Changed”.
- **Map.** An empty dot is a spec that you have not confirmed yet. Before, it had a gray checkmark.
- **Numbers.** The confirmed specs, the tests and the models stand in the tab Specs, above the specs. Before, they stood above every tab, the constitution too.
- **Constitution.** The tab says it in plain words: your agent must follow these rules, and only you can change them. It names the file and has buttons to edit, remove or add a rule. A button writes a message that you send in chat: the dashboard itself changes no file. The tab no longer has “Remember these rules” and the two boxes on how to choose rules. `simplesdd-constitution` in chat and `npx @simplesdd/cli constitution` work as before.
- **Tech stack.** `ARCHITECTURE.md` also says what your app is built with: the languages, the frameworks and the database.
- **Example.** [Pet Store](examples/pet-store/) is now a small online shop with 6 specs in one group. The example dashboard shows it.

## 0.1.1 — 2026-12-23

- **List and Map.** A switch above the specs shows the list or the map. It stands on the left, where you start to read, in place of the button Map in the corner.
- **A spec on the map.** A click on a dot draws a frame around it and opens its spec beside it. Before, the spec opened at the bottom of the window. A curved line ends beside a title and no longer runs behind it.
- **The name of the project** is the title of the dashboard.
- **One name for one thing.** The command and the dashboard say “constitution” and not “project rules”, “specs” and not “features” or “spec items”, “project” and not “repo”.
- **Example.** [Chat App](examples/chat/) has 8 specs in 2 groups. The example dashboard shows it.

## 0.1.0 — 2026-12-23

- **Chosen by the agent.** A spec lists what your agent decided and you did not ask for. The dashboard shows the list on the card, so you see it before you confirm. A spec without the list keeps your confirmation.
- **Visuals.** One table, picture or animation explains several specs at once. It stands in `simplesdd/visuals/`, one file each. In the dashboard one click confirms the visual and every spec listed under it, and each spec links to its visual. When the visual or one of its specs changes, it asks for a new confirmation and shows what changed: in the cell of a table, or with the old picture. Your agent offers a visual when it is easier to check than the text. `update` adds the rules for it, `visuals/README.md`.
- **Map.** The button Map shows every spec as a dot, green, gray or yellow like its card, with lines to its group and to the specs that it names. Point at a dot to see what belongs together. Click it to read the spec and confirm it there. The browser remembers whether you use the map or the list.
- **Links.** “(see Closing time)” in a spec opens that spec, and Back brings you back to the place. The mouse on the link shows the summary. Ctrl+F finds text in every tab and in folded groups. `npx @simplesdd/cli check` names a “(see Title)” that leads nowhere.
- **Chains.** A chain in a code block, like `shopper → shop → payment company`, shows as boxes with arrows.
- **Spec groups.** One file holds one spec group and its spec items. One sentence says what the group is for, so a new spec item does not change it. A spec item that stands alone needs no group.
- **Fewer lost confirmations.** Your agent writes a time, price or limit in one spec only and changes only the lines that are no longer true. A spec that only moves to a group keeps your confirmation.
- **Chat.** Your agent ends its reply with the names of the specs, architecture topics and visuals it added, changed or removed.
- **Your rules.** A new constitution starts empty. Type `simplesdd-constitution` in project chat to review suggested changes and choose which ones your agent can save. With each proposal your agent says what could go wrong without the rule and what in the product breaks it today. Run `npx @simplesdd/cli constitution` for a terminal editor without AI.
- **Architecture.** `ARCHITECTURE.md` answers what you cannot see in the product: where it runs, what is kept, whether there is a backup, who can get in, which companies get data and what costs money. A topic can list what the agent chose, like a spec. Both `init` and `update` add this file when missing. Existing rules and architecture stay in place.
- **Decisions.** One row in `decisions/INDEX.md` is the whole decision, with the reason. Your agent adds a row when you tried something and dropped it or turned it down. Older files with a second file per area still work. `npx @simplesdd/cli update` adds the `Why` column. In older rows it holds `-`: the reason stays in the second file.
- **Checks.** `npx @simplesdd/cli check` warns about a table or a diagram in a spec: it belongs in a visual. It names a visual that explains no spec, a picture that is missing, one that no visual shows and a table that would show as plain characters. It also names a code block with no end, and one that the dashboard does not show. Numbered steps keep their numbers. A spec whose summary says it all needs no `### Details`, and you can confirm it.
- **Dashboard.** Review specs and architecture topics separately. Your browser saves the last text you confirmed and shows changes and removals. An undo after a wrong click brings back the change that waited. A stable ID lets the dashboard track a rename.
- **Constitution.** Choose “Remember these rules” to check future edits against a copy in your browser. The dashboard leaves the project file untouched.
- **Built by and E2E.** The spec index names the AI model and the effort that built each spec, and the end-to-end test that covers it. The dashboard shows both under the spec.
- **Update.** `npx @simplesdd/cli@latest update` replaces the workflow and restores missing starter files. It adds the columns the spec index needs and does not have: `Spec`, `Code`, `Built by`, `E2E`. Older columns stay in place.
- **Examples.** [Pet Store](https://github.com/simplesdd/simplesdd/tree/v0.1.0/examples/pet-store) shows how one pickup rule changed from 48 to 24 hours. [Sample project](examples/sample/) holds generic names.
