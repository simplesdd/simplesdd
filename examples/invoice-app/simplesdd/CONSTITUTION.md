# Constitution

These are the rules the project owner chose. Ask before making an exception.

## Rules

1. **Simple first.** Write the least code that does the job. No new layer, wrapper or package unless asked.
2. **Tests prove it.** A feature is done when its tests pass, not before.
3. **Ask, do not guess.** When a request can mean two things, ask before coding. For a small gap, choose and say so.
4. **Stay in scope.** Change only what the task needs. Leave the rest of the code alone.
5. **No secrets in the repo.** Keys and passwords come from the environment.
6. **One stack.** Keep one application language and one database across the project.
7. **Money is exact.** Amounts are whole cents. Never floating point.

## Details

### Tests prove it
- Run the tests with `npm test`.
- A bug fix starts with a test that fails.

### Money is exact
- Store every amount as an integer number of cents.
- Round once, at the end of a calculation, half up.
