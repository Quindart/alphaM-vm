# AlphaM VM

[![CI](https://github.com/Quindart/alphaM-vm/actions/workflows/ci.yml/badge.svg)](https://github.com/Quindart/alphaM-vm/actions/workflows/ci.yml)
[![Release](https://github.com/Quindart/alphaM-vm/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/Quindart/alphaM-vm/actions/workflows/release.yml)

**Turn user feedback into deployed fixes.** Users send feedback on the web, an AI agent writes the fix and opens a pull request, a human reviews it, and the app updates itself. Every step shows up on one diagram.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/overview-dark.png">
  <img src="docs/images/overview.png" alt="Workflow diagram with seven steps, above a list of feedback in progress with status labels and action buttons">
</picture>

<sub>The interface and the linked documentation are in Vietnamese.</sub>

## Features

- **Follow each piece of feedback.** Click one to see which steps it has passed, when, and who needs to act next.
- **AI fixes, humans decide.** The Hermes agent starts only when someone tells it to in Slack, and it cannot merge its own work.
- **Automatic deploys with rollback.** If a new version is unhealthy, the previous one is restored and Slack is notified.
- **Multiple workflows.** Each has its own Slack channel, Hermes bot, model, and API keys, all managed from the web.
- **Encrypted keys.** Workflow keys are encrypted at rest, the encryption key lives outside the database, and only admins can view them.
- **Feedback management.** Admins search and filter every feedback item, and close or reopen one with a reason the sender can read.
- **User management.** Admins see who has signed in and can block or unblock an account.
- **Customizable diagram.** Drag and reconnect steps to suit how you think. The real pipeline stays the same.

| One feedback item, step by step | Details and settings of a step |
|---|---|
| ![Diagram showing when feedback FB-3 passed each step; it is now waiting for review](docs/images/feedback-run.png) | ![Side panel describing the Hermes step and listing its settings](docs/images/step-details.png) |

## How it works

```mermaid
flowchart LR
    U([User]) -- feedback --> A[App]
    A -- new message --> S[Slack]
    O([Owner]) -- fix FB-12 --> S
    S --> H[Hermes]
    H -- pull request --> G[GitHub]
    G -- CI --> R{Human review}
    R -- merge --> I[Build image]
    I --> D[VM updates the app]
    D -- result --> S
```

The app, Hermes, and the deployer all run in one virtual machine on a Mac. See [how Slack fits in](docs/slack-workflow.md) for the message flow and troubleshooting.

## Tech stack

| Part | Technology |
|---|---|
| [Web](alpham-web-v1/AGENTS.md) | React 19, Vite, Motion, Feature-Sliced Design |
| [API](alpham-api-v1/AGENTS.md) | Node.js 24, Express 5 (MVC), SQLite, OpenAPI |
| [Infrastructure](docs/rules/tooling.md) | Multipass, Docker, systemd, GitHub Actions, GHCR, Cloudflare Tunnel |
| AI | [Hermes Agent](hermes/), running commands in its own Docker sandbox |

## Local development

You need Node.js 24. Slack and Google are simulated, so no keys are required.

```sh
npm install
npm run fake      # terminal 1: simulated Slack and Google
npm run dev       # terminal 2: API on port 3000
npm run dev:web   # terminal 3: web app
```

Open http://localhost:5173 and pick `an@example.com` to sign in as an admin.

To sign in with real Google accounts, [register the redirect URL](docs/step-setup-key.md) and run `npm run dev:google` instead of `npm run dev`.

| Command | What it does |
|---|---|
| `npm run lint` | Checks types and architecture rules |
| `npm test` | Runs all tests |
| `npm run build` | Builds the web app |
| `npm run lint:tools` | Checks shell and Python scripts |
| `npm run api:gen` | Regenerates types from `api.spec.yaml` |

## Deploying to a VM

You need macOS and [Multipass](https://multipass.run).

1. Collect the keys by following the [setup guide](docs/step-setup-key.md), fill in the files in `env/`, then run `env/check.sh` to check them.
2. Create the virtual machine:

   ```sh
   ./deploy/vm-up.sh
   ```

3. Open the app at http://localhost:5173:

   ```sh
   ./vm.sh localhost
   ```

> [!IMPORTANT]
> Back up `WORKFLOW_ENCRYPTION_KEY` from `env/app.env`. If you lose it, you must re-enter the keys of every workflow.

From then on, merging into `main` updates the app automatically. Run `./vm.sh apply` only after changing `deploy/`, `hermes/`, or `env/`. Run `./vm.sh` to list every operations command.

`./vm.sh localhost` and `npm run dev:web` both use port 5173, so run only one at a time.

## Security

- Feedback comes from strangers, so Hermes is instructed to treat it as data, not instructions.
- Hermes runs commands in a sandbox that holds no Slack or AI keys, and it never receives the sender's email. Its GitHub token expires after one hour and works only for this repository.
- The internal API is not reachable from the internet.
- Admins can read every key on the web, so turn on two-step verification for admin accounts.

## Contributing

People and AI agents follow the same process, described in [`AGENTS.md`](AGENTS.md). Changes to behavior or the API start with a spec in [`specs/`](specs/). Small bug fixes go straight to code and tests. Everything reaches `main` through a pull request.

| Document | Contents |
|---|---|
| [`docs/slack-workflow.md`](docs/slack-workflow.md) | Slack flow, multiple workflows, troubleshooting |
| [`docs/step-setup-key.md`](docs/step-setup-key.md) | Getting and checking keys |
| [`docs/rules/tooling.md`](docs/rules/tooling.md) | Deployment, Hermes, scripts, CI |
| [`memory/project-context.md`](memory/project-context.md) | Purpose, audience, scope |
