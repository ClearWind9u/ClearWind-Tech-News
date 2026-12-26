# Sources & licenses

This kit distills ideas from the repos below (all in `Agents/` of the Tuhoc workspace). Text was rewritten and condensed; only `skills/frontend/uiux/` is vendored code/data.

| Source | License | Used for |
|---|---|---|
| obra/superpowers (Jesse Vincent) | MIT | TDD iron law, systematic debugging, verification-before-completion, writing plans, requesting/receiving code review, reviewer prompts |
| addyosmani/agent-skills (Addy Osmani) | MIT | Core operating behaviors, spec/plan/incremental flow, five-axis review, Definition of Done, security/performance checklists, API design, frontend engineering, personas |
| mattpocock/skills (Matt Pocock) | MIT | Grilling rounds, seams & deep modules vocabulary, feedback-loop-first diagnosis, writing-for-agents (progressive disclosure, context load) |
| multica-ai/andrej-karpathy-skills | MIT (per its SKILL.md) | Think before coding, simplicity first, surgical changes, goal-driven execution |
| DietrichGebert/ponytail | MIT | Smallest complete change ladder, evidence-based review with concrete failure cases, `shortcut:` comments |
| anthropics/skills | Apache-2.0 | Frontend design process and anti-default calibration, webapp testing patterns |
| Leonxlnx/taste-skill | MIT | Anti-slop rules, one-system consistency, motion restraint, real-content rules |
| nextlevelbuilder/ui-ux-pro-max-skill | MIT | **Vendored** search tool + data in `skills/frontend/uiux/` (see its LICENSE) |
| Graphify-Labs/graphify, colbymchenry/codegraph | Apache-2.0 / MIT | Referenced as optional external tools in `architecture` |
| VoltAgent/awesome-agent-skills | — | Skill path conventions and quality criteria |

v2 additions: `session` (superpowers SDD ledger + resuming, addy restartable session boundaries, mattpocock handoff), `setup` (addy constraint-driven-development + ci-cd-and-automation), workflows (addy `commands/*.toml` build/ship fan-out, superpowers executing-plans), `/retro` (mattpocock retro).

Not included: `vn-law-check` (mhfed/vn-law-check) (Vietnamese legal compliance — not software-engineering scope; install separately when needed).
