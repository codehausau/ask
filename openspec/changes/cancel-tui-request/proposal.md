# Proposal

## Why

Today a user who submits the wrong prompt or tires of waiting through network retries must exit `ask-tui` to stop the request. [Issue #22](https://github.com/codehausau/ask/issues/22) asks for a way to stop waiting and edit the prompt in the same thread.

## What Changes

- Press `Esc` to cancel the active model request, including any remaining transport retries. This applies to both a question and `/compact`.
- Return focus to the composer in the same thread. Restore the submitted text as an editable draft unless the user has already started another draft. Show cancellation as a user action rather than a provider failure.
- Show `Esc to cancel` while a request is cancellable. Keep idle picker dismissal, selection copying, and exit shortcuts as they are.

## Capabilities

### New Capabilities

- `tui-request-control`: How users stop an active model request and resume editing in the same TUI thread.

### Modified Capabilities

None.

## Impact

The change affects the ask-tui key handler, status line, chat submission and compaction paths, and the shared `askOnce`/`ChatClient` transport in `packages/ask`. It requires coverage in the transport, controller, and Bun UI tests and updates to TUI help and documentation. The CLI retains its existing timeout and retry behavior; no new dependency, configuration, or session format is needed.
