<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


## Project Structure

- This project uses a modular structure. Organize code by feature or domain, with each module owning its related components, hooks, utilities, and types as needed.
- Keep modules focused on a clear responsibility and expose explicit public interfaces between modules.
- Place reusable code shared across multiple modules in shared directories, following the project's existing conventions.
- Keep route files thin by composing feature modules, and preserve the modular structure when adding or changing functionality.
- Use Tailwind CSS for styling and reuse shared design tokens and UI components.
- For new or edited Tailwind classes, use the canonical syntax recommended by the project's installed Tailwind version and tooling to avoid warnings. For example, prefer `w-[calc(100%-2rem)]` over `w-[calc(100%_-_2rem)]`.
- Leave existing Tailwind classes unchanged for now; do not perform a bulk cleanup solely to apply this convention.
- Record completed work, validation results, limitations, and next steps in `.doc/implementation.md` after each implementation task. Preserve earlier entries so this file remains the ongoing project log.

## Code Style

- Prefer arrow functions over function declarations.
- When a function or component returns an expression or JSX directly, omit the `return` keyword and use the parenthesized implicit-return form: `() => (...)`.
- Declare components with `const ComponentName = ...`.
- Keep named exports at the bottom of the file using `export { ComponentName }`.
- Use `kebab-case` for file names.
- Prefer logical operators such as `&&` for conditional rendering when there is no meaningful fallback value.
- For numeric conditions, use explicit comparisons such as `count > 0 && <Component />` instead of relying on numeric truthiness such as `count && <Component />`.
- Avoid ternary expressions that only return `null` or `undefined`, especially for boolean or comparison conditions such as `condition ? <Component /> : null`, `items.length > 0 ? <Component /> : null`, or `count > 0 ? <Component /> : undefined`; use `condition && <Component />` instead.
- Use ternary expressions when both branches produce meaningful values.
- Prefer early returns and guard clauses to reduce unnecessary nesting.

## Figma Usage and Quota

- Design reference: [Dental Clinic Patient Portal Website UI Kit (Community) (Copy)](https://www.figma.com/design/LQcxDkJTTrCfzrRfm62mt3/Dental-Clinic-Patient-Portal-Website-UI-Kit--Community---Copy-?node-id=29-2258).
- To conserve Figma MCP quota, view the reference directly in the browser without Figma MCP whenever visual inspection is sufficient for the current step, such as checking layout, overall appearance, or comparing the implementation with the design.
- Use Figma MCP when detailed design data is needed, such as exact dimensions, spacing, typography, colors, component properties, layer structure, or asset extraction, or when browser inspection cannot provide the required information.
- Keep Figma MCP requests focused on the relevant nodes and reuse previously retrieved design data whenever it is still valid to avoid redundant calls.

## To avoid
- Jangan melakukan hal yang tidak pasti dan menghabisakan token, beritahu saja indikasinya agar developer putuskan lebih lanjut
- hindari testing, build, atau sesuatu berlebihan, sesuatu yang perlu waktu biarkan dijalankan developer dengan kamu memberi intruksi

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
