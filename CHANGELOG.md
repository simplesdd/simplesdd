# Changelog

## Unreleased

- **Your rules.** A new constitution starts empty. Type `simplesdd-constitution` in project chat to review suggested changes and choose which ones your agent can save. Run `npx simplesdd constitution` for a terminal editor without AI.
- **Architecture.** Your agent records how the system works in `ARCHITECTURE.md`. Both `init` and `update` add this file when missing. Existing rules and architecture stay in place.
- **Dashboard.** Review specs and architecture topics separately. Your browser saves the last text you confirmed and shows changes and removals. A stable ID lets the dashboard track a rename.
- **Constitution.** Choose “Remember these rules” to check future edits against a copy in your browser. The dashboard leaves the project file untouched.

## 0.1.0 — 2026-12-20

- **Specs.** Your agent updates one spec per feature. Related specs sit under a main idea: a short summary of what they cover. A part can be in any spec file.
- **Built by and E2E.** The spec index names the AI model and the effort that built each spec, and the end-to-end test that covers it. The dashboard shows both under the spec.
- **Dashboard.** It comes with the install: ask your agent to open it. The top row shows how many specs you confirmed, how many spec items an end-to-end test covers, and which AI models built them. Click a title to read the full spec. Confirm each spec separately in your browser, the spec group too. A spec group folds. Opening an updated dashboard clears the confirmation of changed specs. A second tab shows your project rules.
- **Project rules.** The constitution holds your rules. Decision history records past choices and why they changed.
- **Update.** `npx simplesdd@latest update` replaces the workflow and restores missing starter files. It adds the columns the spec index needs and does not have: `Feature`, `Spec`, `Code`, `Built by`, `E2E`. Older columns stay in place.
- **Examples.** [Pet Store](examples/pet-store/) shows how one pickup rule changed from 48 to 24 hours. [Sample project](examples/sample/) holds generic names: the example dashboard shows it.
