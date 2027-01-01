# Building Kuya with AI tools

Claude Code, GitHub Copilot and OpenCode can all work on this project with the same knowledge. Open the repository folder in the tool and ask in plain words. Nothing else needs installing.

## Skills

A skill is a saved way of doing a job. The tools pick the right one by themselves, or you can type its name after a slash.

| Skill | For |
|---|---|
| `/run-kuya` | Starting and looking at the app |
| `/add-feature` | Building something new |
| `/check-product` | "This product doesn't work" |
| `/change-scoring` | Changing scores or ratings |
| `/check-work` | Checking a change before it is finished |
| `/deploy-kuya` | Putting it online, only when you ask |
| `/refresh-products` | Reloading product data, only when you ask |

## Agents

An agent is a helper with one role. None of these three is meant to change files.

| Agent | Role |
|---|---|
| `planner` | Plans before anything is built |
| `reviewer` | Looks for mistakes, privacy problems and wrong health information |
| `product-investigator` | Finds the cause of a wrong or missing product |

Claude Code: "use the reviewer agent". Copilot: pick it in the agent list, or `/agent` in its command-line tool. OpenCode: type `@reviewer`.

## Where things are

| Shared, edit here | Claude Code | Copilot | OpenCode |
|---|---|---|---|
| `AGENTS.md`, main instructions | through `CLAUDE.md` | directly, with a short `.github/copilot-instructions.md` | directly |
| `.claude/skills` | directly | copy in `.github/skills` | directly |
| `.claude/agents` | directly | copy in `.github/agents` | copy in `.opencode/agents` |
| `.claude/rules`, rules for each area | directly | copy in `.github/instructions` | `AGENTS.md` tells it to read them |

After editing, run this. A test fails if it was forgotten.

```bash
npm run sync:ai
```

Other files: `.github/workflows/copilot-setup-steps.yml` prepares the machine for Copilot's cloud agent, and `opencode.json` makes OpenCode ask before pushing, deploying or importing.

## Using several tools

- Use one tool at a time on a branch. Commit and push before switching; the next tool pulls first.
- Passwords are not in the repository. To deploy from your own computer, sign in once with `npx wrangler login` in `apps/api`.
- Claude Code's cloud sessions deploy with the packed version described in [deploy.md](deploy.md).
