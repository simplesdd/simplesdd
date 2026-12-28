---
name: simplesdd-review
description: Compare a feature with its full SimpleSDD spec when the user asks for a review of the behaviour or code.
license: MIT
---

# Review a feature

1. Follow `simplesdd/WORKFLOW.md`. Find the requested features in `simplesdd/specs/` by title or by the line `Code:`.
2. Read the full specs, including relevant parents and children. Check that the summary, `Chosen by the agent` and the details of each spec agree, that a spec group says what its spec items are for, that no weighty choice of the agent stands only in the details and that related specs agree.
3. Compare the code to each promised behaviour, including limits and exceptions. Check project rules, relevant topics in `simplesdd/ARCHITECTURE.md` and reasons for past choices. Report conflicts with a rule without rewriting it.
4. Run the relevant tests. Identify untested behaviour and any differences between the spec and the result.

**Report in chat.** For each finding, name the feature, expected and actual behaviour, and file location. If everything matches, say what you verified. Change the code only if requested.

**Write the result beside the title** of each spec that you reviewed: `Review: 2 found, 2 fixed`. Count only what concerns this spec.
