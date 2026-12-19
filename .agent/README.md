# AI Setup & Workflow

This folder is committed alongside the app code to document how AI tooling was configured and used while building the Mini Trading App.

## Structure

- `rules/project-rules.md` — Engineering guardrails enforced during code generation (architecture boundaries, performance rules, TypeScript discipline, UI polish).
- `skills/trading-feature/SKILL.md` — Reusable checklist/workflow for adding new trading screens, chart overlays, or real-time socket events.
- `prompts/build-prompts.md` — Key prompts used to plan, scaffold, and verify the application.

## Tooling Used

- **IDE / Agent**: Antigravity (Gemini)
- **Role**: Architecture brainstorming, boilerplate acceleration, SVG chart geometry verification, and unit test scaffolding.
- **Human Review Loop**: Every generated module was reviewed for clean React Native performance patterns (`FlatList` virtualization, normalized Zustand store updates, granular row selectors, `AppState`-aware socket cleanup, accurate financial formatting).
