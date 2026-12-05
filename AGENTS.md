# Cadencea repository instructions

Prioritize security, privacy, correctness, reliability, and accessibility. Inspect the existing implementation and Git status before changing files; preserve unrelated work.

## Change and release control

- Work on a dedicated branch. Never push to `main`, deploy the website, deploy backend changes, or publish an APK unless the user has explicitly authorized that action.
- Never commit credentials, `.env` files, `android/app/google-services.json`, signing keys, or generated secrets. Do not print secret values. Report possible exposure by file and credential type, then recommend rotation.
- Do not reset or migrate production data. Use demo accounts, local emulators, and isolated test bindings.
- Keep Android assistant behavior opt-in through Android's default-assistant settings. Do not request screen context or show the assistant over the lock screen without a separate user request.

## Verification

- After meaningful code changes, run the relevant tests, lint, dependency audit, and build. State exactly what ran and what could not run. Never claim a build or device test succeeded without its output.
- Use `npm run test:android`, `npm run test:rules`, and `npm --prefix cadence-ai-backend test -- --run` for the relevant app and backend checks. Backend tests must use `cadence-ai-backend/wrangler.test.jsonc`, never the deployment config's remote KV binding.
- Check responsive behavior at the representative sizes in `TESTING.md` after UI changes.
- Review `git diff --check`, inspect the final diff, and keep generated build outputs and credentials out of commits.

## Documentation

Update `PROJECT_STATUS.md`, `ARCHITECTURE.md`, `SECURITY.md`, and `TESTING.md` when project state, architecture, security findings, or verification results change. Record limitations and unresolved risks instead of declaring a full security audit complete without evidence.
