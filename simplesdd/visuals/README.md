# Visuals

A visual shows in one table or picture what several specs say in words. In the dashboard, one click confirms the visual and every spec and architecture topic that it explains. When one of them changes, the visual asks for a new confirmation.

**One file per visual.** Name it `visuals/<name>.md`. Write a title, a stable ID and one line `Explains: Exact title` for each spec or topic. Then comes what to show:

```markdown
# Who can do what
<!-- id: who-can-do-what -->

Explains: Orders
Explains: Refunds

| | Owner | Seller |
| :--- | :--- | :--- |
| See all orders | ✓ | ✓ |
| Give money back | ✓ | up to 50 € |
| Delete an order | – | – |
```

**Pick the simplest form that shows it.**

- **A table** puts cases side by side: who can do what, what happens at each step, which answers give which result. At most four columns and eight rows, a few words in a cell. ✓ and – say yes and no, nothing else.
- **A chain** in a code block shows a path of three to five places, one path per line: `shopper → shop → payment company`. The dashboard draws the boxes and the arrows.
- **A picture** shows branches, places and sizes. Put an SVG, PNG or JPG file in this folder and name it alone on a line: `![Where an order goes](order-path.svg)`.
- **An animation** is three to six pictures on lines right under each other. Each picture shows a moment that a person can really see: what one click changes stands in one picture. The last one shows the end of the path. The user sees it first, and Play shows the way there. An exception gets its own visual. If the last picture alone says it all, show only that one. The words in the brackets stand under each picture.

**Explain only what the user can check here.** The user confirms these specs without opening them. Name a spec only if the visual shows everything that its summary promises: go through the summary sentence by sentence. Show nothing from a spec that you do not name, or nobody corrects it later. Never move text between specs to fit a visual. Name each spec item: a spec group confirms only its own summary. The dashboard lists under the visual what the agent chose in these specs. Show such a choice in the visual too when it changes an amount, a time or who does something there.

**Show the real thing.** Use the names, prices and times from the specs. A fact that stands in no spec goes into the spec first.

**Few words.** The title says what the user can check. Write in the user’s language, at most six words in a box, at most seven boxes. If a picture needs a legend or an explanation, make it simpler or make two visuals. The user should understand it at first glance.

**One meaning per colour, the same in every visual.** Green: happens, allowed. Line `#087354`, fill `#e2f5ee`, text `#087354`. Grey: does not happen, refused, not yet. Line `#c7d4d7`, fill white, text `#55666d`. Other text: `#132e32`.

**Drawing an SVG.** Start with `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 80" width="520" height="80" font-family="system-ui,sans-serif" font-size="18">`. Change both heights to the height of your drawing. Keep it at most 520 wide, so that it fits a phone, with nothing empty around it: three boxes in a row, the rest under them. The page behind it is white. Keep the font at 16 or larger and count about 10 for each letter, so that no text runs out of its box. Use equal gaps. Use no scripts, no links, no files or fonts from outside and no motion inside the file.

**Look before you show.** Run `npx @simplesdd/cli check` and correct what it says. Then look at the visual in the dashboard. Tell the user to open the tab Visuals there.

**Keep it true.** Before you finish a task, search this folder for the title of each spec you changed. Correct those visuals in the same task and keep their IDs. When a spec is renamed or removed, change its `Explains:` line. Delete a visual that explains nothing any more, with its pictures.
