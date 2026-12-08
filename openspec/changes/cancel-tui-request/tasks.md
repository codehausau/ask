# Tasks

## 1. Shared request transport

- [ ] 1.1 Extend `ChatClient`, `createClient`, and `askOnce` in `packages/ask/src/chat.ts` with optional per-call cancellation. Combine it with the lifetime signal when both are present; run `pnpm typecheck` and the existing request-body, timeout, retry, and exit-abort tests.
- [ ] 1.2 Extend `packages/ask/test/timeout.test.ts` with a stalled HTTP attempt and a retryable local response. Abort the per-call signal during the attempt and during backoff; verify the client stops, the server sees no later attempt for that prompt, and a different prompt succeeds on the same client.

## 2. Chat and compaction lifecycle

- [ ] 2.1 Scope cancellation in `packages/ask-tui/src/chat.ts` to the provider wait for `submit` and `compactThread`. Use a deferred client in `test/tui-chat.test.ts` to verify repeated cancellation is harmless and a late response cannot add usage, a saved turn, a proposed edit, or a compaction summary.
- [ ] 2.2 Preserve the original question for recall separately from model history; keep `/compact` out of question recall. Test cancellation in a temporary chat and a named thread, reopen the named thread to check its turns, and submit again to verify the busy guard releases and cancelled text is not resent as history.

## 3. Keyboard behavior and draft recovery

- [ ] 3.1 Wire the active-request state into `packages/ask-tui/src/ui.ts` and the `/compact` status callback. Show `Esc to cancel` for the duration of the provider wait, handle plain `Esc` before picker dispatch, and remove the hint when the request settles. Verify both request paths in `test/bun/ui.test.ts`, including the normal idle picker, `Ctrl+C` selection/exit, and `Ctrl+D` cases.
- [ ] 3.2 Handle intentional cancellation separately from failure in the composer. Use Bun renderer tests to verify focus, exact multiline draft restoration, `/compact` restoration, preservation of newer text with question recall, and no automatic resubmission. Verify an explicitly edited prompt can be sent without reopening the TUI.
- [ ] 3.3 Update `packages/ask-tui/src/commands.ts` help and `packages/ask-tui/README.md` shortcut and retry descriptions. Check that `/help` distinguishes cancelling a request from closing a picker or exiting, and that the documented draft behavior matches the renderer tests.

## 4. Integration check

- [ ] 4.1 Run `pnpm typecheck`, `pnpm test`, and `pnpm test:bun` from the workspace root to verify shared CLI transport compatibility and both TUI cancellation paths together.
