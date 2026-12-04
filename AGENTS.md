## Skills de diseño

Read the applicable `.codex/skills/<name>/SKILL.md` before acting. Reuse project components. Use existing design tokens for every color, spacing, and typography value, including when applying an aesthetic reference.

| Tarea → skill(s) | How to use them |
| --- | --- |
| Any UI page, component, style, layout, or responsive change → `frontend-skill`, `frontend-ui-standards` | Read both before writing code. |
| Missing design context → `teach-impeccable` | Gather the context and save it in `.impeccable.md` at the project root. |
| Visual direction → `frontend-design`, `frontend-design-anchors` | Use both to choose a direction that fits the brief and project tokens. |
| Polish → `typeset`, `distill`, `delight`, `adapt`, `extract` | Choose by task: typography, simplification, interaction details, responsive layout, or reusable patterns. |
| A specific aesthetic → `high-end-visual-design`, `industrial-brutalist-ui`, `stitch-design-taste` | Use the matching style when explicitly requested. |
| Figma link or design → `figma-implement-design` | The standalone `figma` skill was withheld in review. Use the configured Figma MCP to obtain the target node’s design context and screenshot before implementing. Resolve missing design details from the source. |
| Every visual change → Playwright | The `playwright-interactive` skill was withheld in review. Open the app with Playwright in a dedicated automation profile, compare mobile and desktop against the reference, and iterate until they match. |
