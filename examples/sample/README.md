# Sample project

A small project with generic names. Each text names what it is. The example dashboard on [simplesdd.dev](https://simplesdd.dev/dashboard.html) shows it.

**One spec group.** [Spec group](simplesdd/specs/area.md#spec-group) says what its spec items are for.

**Three spec items.** Each one holds a description and its details. Spec items A and B also list what the agent chose.

**Two visuals.** [A table](simplesdd/visuals/table.md) and [an animation](simplesdd/visuals/animation.md) of three pictures. One click confirms a visual and the specs under it.

**Two more tabs.** Confirm the [architecture topic](simplesdd/ARCHITECTURE.md) separately. Read the [project rule](simplesdd/CONSTITUTION.md) in the Constitution tab.

**In the index.** [Each row](simplesdd/specs/INDEX.md) names the AI model that built the spec item and its end-to-end test. Spec item C has no such test.

For a project with a real story, see [Pet Store](../pet-store/).

To open the dashboard of this sample from the repository root, run

```sh
node bin/simplesdd.mjs dashboard --dir examples/sample
```
