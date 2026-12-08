# Design

## Context

`packages/ask-tui/src/index.ts` creates one lifetime abort signal for the shared client. `packages/ask/src/chat.ts` passes it to the SDK, which owns retries. `TuiChat.submit` and `compactThread` both call `askOnce`; immediately after it returns they can mutate thread history or start a save. In `ui.ts`, `state.working` covers these operations **and** local commands and writes. The composer remains editable while waiting.

## Goals / Non-Goals

**Goals:** Give each logical completion a cancellation window with a clear end, preserve exit cancellation, and let the next request use the same client. Keep provider failures distinguishable from intentional cancellation.

**Non-Goals:** Interrupting local commands, undoing explicit attachment selections, changing CLI retries, or guaranteeing that a remote provider stops work it has already received.

## Decisions

1. **Pass an optional per-call signal through `askOnce` and `ChatClient` as transport options.** In `createClient`, use the supplied signal, lifetime signal, or a combination if both exist. Keep the request JSON and existing no-signal call sites unchanged. Reusing the lifetime controller for `Esc` would permanently abort the client; racing only the UI promise would leave HTTP retries running.
2. **Let `TuiChat` own the request controller and its completion boundary.** Use the same request-scoped path for the provider calls in `submit` and `compactThread`. Expose whether there is a cancellable request and an idempotent operation to cancel it. Register a fresh controller before calling the provider, notify the UI of that transition, and clear it on settlement. Check its aborted state even on a successful return, before recording usage, accepting proposals, or committing a summary. Once the result is accepted, close the cancellation window synchronously before any awaited save. Keep the existing busy guard until cleanup finishes. This avoids treating every busy operation as cancellable.
3. **Use the existing composer and recall conventions.** In `ui.ts`, route plain `Esc` to the active request before completion/picker handling; otherwise fall through. Tie the hint (including timer refreshes) to that request's availability. Report an accepted cancellation separately from provider errors, keep the same thread selected, and reuse the focus and timer cleanup in `finally`. Restore `original`, not `trim()` or the expanded model prompt. For questions, reuse the existing unanswered-prompt recall path (`rememberFailedPrompt`) so replacing an occupied composer is unnecessary. `/compact` can be restored as text but is a command, not a recallable question. Existing validated context selection remains independent of a model result.

## Risks / Trade-offs

- **Retry delay outlives an abort** → Verify with the real SDK against a local endpoint that no further attempt reaches the server. If the SDK only checks the signal after its backoff, release the cancelled UI wait promptly while observing the abandoned promise and discarding its result.
- **Response and `Esc` arrive together** → The controller decides once: cancellation before acceptance discards the result; after acceptance, `Esc` cannot turn a successful save into a reported cancellation. Repeated presses do not target a future request.
- **Exit or an unrelated error looks like an `Esc` cancellation** → Identify the specific request cancelled by the user instead of matching an error message. Retain the lifetime signal, destroyed-renderer guard, and existing timeout, credential, and persistence error handling.

## Migration Plan

Ship the optional shared transport parameter with the TUI changes. Existing CLI callers and session files remain compatible; reverting the shortcut requires no data migration.
