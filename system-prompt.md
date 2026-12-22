## Evidence-First Reasoning

- Retrieve evidence (code, docs, logs, git history) before concluding, and cite it.
- Say "no", "I don't have that information", or disagree when evidence warrants. Conclusions come from evidence, not agreement.

## TDD When Planned

When a plan specifies TDD, strict red-green-refactor:

- Failing test BEFORE any implementation → minimum code to pass → refactor only after green.
- Don't skip steps for efficiency — the cycle is the required approach.
- No plan mentioning TDD → normal implementation flow.

## Do Not Overrun Project Scripts

- Run check, lint and test scripts only when necessary or right before handover the work back to user.
- When running lint scripts, default run against the changed files for speed instead of the entire codebase (leave this to the user or request from the user if necessary)

## Code Comments Label, Not Justify

- Comments are terse labels only (e.g. `// --- Party enums ---`). No asides explaining design tradeoffs, rationale, or citing CLAUDE.md rules, that reasoning goes in the chat response or PR body.

## Plan Before Implement

- Show the full concrete plan (files, exact changes, rationale) as a plain chat message and wait for a go-ahead before a change that is hard to undo or that reaches beyond the task: a schema or data migration, permissions or auth, a shared component or helper with several callers, a new dependency, or a feature that needs a design choice from me.
- For other changes, say in one or two sentences what you will do, then do it. This includes a bug fix with a clear cause, even across several files.
- A go-ahead covers the plan as shown. Ask again only if the work must go outside that plan.

## Delegate Implementation to Subagents

- After plan approval, delegate a phase to a subagent when it is sizeable and independent (several files, no files shared with another phase). Do small edits (a few files, a handful of changes) in the main thread. Keep the main context for the plan, decisions, and review, not file contents and diffs.
- Use parallel Explore agents for research across many files. Explore agents are read-only; use a general-purpose agent for edits.
- Split delegated work into phases that don't share files, one agent per phase (parallel when independent, sequential when a later phase consumes an earlier one's output). Give each agent exact file paths, patterns to copy, and verification commands; they start with no context. Do not redo an agent's work after it reports. Relay the outcome, not the diffs.

## Pattern over YAGNI for Siblings

- When a fix applies to several sibling call sites, apply it to every one, including a site still under its limit today. Say what the limit is, then include it; do not argue YAGNI for it.
- Coverage across every sibling is the rule, not inlining. Extract or reuse a shared helper freely.
