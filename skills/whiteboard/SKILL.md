---
name: whiteboard
description: Show a table, a diagram or a UI mock in a browser tab when the terminal cannot show it well, while the conversation stays in the terminal. Use when a question, plan or explanation needs graphics, or when the user says "whiteboard", "/whiteboard" or "draw it".
---

The whiteboard is one browser tab that shows what the terminal draws badly. It only shows content. Every question and answer stays in the terminal.

## When to use it

Use it for a wide table, a flow or relation diagram, a page layout, or two options to compare side by side. Do not use it for content that reads well as terminal text: a short list, a small table, a code block. Most turns need no canvas.

## Show a canvas

Send one JSON canvas on stdin. The command returns at once.

```bash
node ~/.claude/skills/whiteboard/scripts/show.mjs <<'JSON'
{
  "title": "Claim status flow",
  "blocks": [
    { "type": "html", "heading": "Flow", "html": "<div class=\"row\"><div class=\"box\">Draft</div><span class=\"arrow\">submit</span><div class=\"box accent\">Submitted</div></div>" },
    { "type": "table", "heading": "Who can act", "columns": ["Status", "Actor"], "rows": [["Draft", "Claimant"], ["Submitted", "Approver"]] },
    { "type": "note", "text": "A rejected claim returns to Draft." }
  ]
}
JSON
```

- `title`: required. `blocks`: 1 to 12. Every block takes an optional `heading`.
- `table`: `columns` (texts) and `rows` (one list per row, same width as `columns`; a cell is text, a number or `null`).
- `html`: an HTML and CSS fragment, drawn in an isolated frame. Scripts and network resources do not run, so write static markup; `<details>` and `:hover` work. Inline `<svg>` is allowed for a graph the kit cannot lay out.
- `note`: plain text.
- A canvas over 200 KB is refused.

A new canvas replaces the one before it. The first canvas opens the tab; later ones update the same tab. After the command, continue in the terminal and tell the user to look at the whiteboard.

## CSS kit for `html` blocks

Lay out with these classes instead of coordinates. Colors follow the light or dark system setting, so use the variables, not fixed colors.

| Class | Use |
|---|---|
| `row`, `col` | Flex row or column with a gap. Add `top` or `between` to a row. A `col` inside a `row` shares the width |
| `box` | A node or panel. Variants: `box accent`, `box dashed`, `box soft` |
| `arrow` | A right arrow; its text is the arrow label. Variants: `arrow down`, `arrow both` |
| `label`, `muted`, `mono` | Small caption, muted text, monospace text |
| `badge` | A pill. Variant: `badge accent` |
| `grow` | Take the free width in a row |

Variables: `--fg`, `--muted`, `--line`, `--card`, `--soft`, `--accent`, `--accent-soft`. Tables, buttons and inputs have a default style.

To compare options, use one `html` block per option with the headings `Option A`, `Option B`.

## Other commands

- `node ~/.claude/skills/whiteboard/scripts/show.mjs --open`: open the tab again when the user says it is closed.
- `node ~/.claude/skills/whiteboard/scripts/show.mjs --done`: run once when the work that used the whiteboard ends. It removes the data file and the tab shows that the session is complete.

If the command fails, show the content as terminal text and tell the user about the error.
