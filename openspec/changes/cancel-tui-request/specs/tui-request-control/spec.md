# Spec Delta

## Purpose

Let users stop a model request in the terminal chat and continue working in the same conversation.

## ADDED Requirements

### Requirement: Stop the active request without leaving the thread
While a question or `/compact` is waiting for the model, the TUI SHALL show an `Esc` cancellation hint. Pressing `Esc` SHALL abort the active client request, prevent further attempts for it, and leave the current thread open. A cancelled result SHALL NOT contribute an answer, usage, proposed edit, or compaction summary.

#### Scenario: Cancel a question before the answer arrives
- **WHEN** the user presses `Esc` while a submitted question is awaiting a response
- **THEN** the TUI reports cancellation, removes the waiting hint, and accepts input in the same thread
- **AND** even if a response arrives late, it adds no completed turn or proposed edit and does not affect the next request

#### Scenario: Cancel between attempts
- **WHEN** a transient error has scheduled another attempt and the user presses `Esc` before it starts
- **THEN** no further HTTP attempt is sent for the cancelled submission
- **AND** the user can explicitly submit a new request with the normal retry policy

#### Scenario: Cancel compaction
- **WHEN** the user presses `Esc` while `/compact` is waiting for a summary
- **THEN** the current and saved thread history remain as they were before compaction
- **AND** no summary is displayed or saved, and the command is not automatically run again

### Requirement: Recover the submitted draft
After cancellation, the TUI SHALL focus the composer and restore the original submission as editable text if the composer is empty. It SHALL preserve a newer draft if the user has typed one. Restoring a draft SHALL NOT submit it.

#### Scenario: Edit a cancelled question
- **WHEN** the user cancels a multiline question containing file mentions with the composer empty
- **THEN** the composer contains the submitted text, including whitespace and literal mention syntax
- **AND** submitting an edited version starts one new logical request

#### Scenario: Keep work typed while waiting
- **WHEN** the user has typed a new draft before cancelling a question
- **THEN** the new draft remains in the composer, and the submitted question is available through prompt recall

#### Scenario: Restore the compaction command
- **WHEN** the user cancels the compaction request with the composer empty
- **THEN** the composer contains the submitted `/compact` command for editing or deliberate resubmission

### Requirement: Preserve picker, copy, and exit shortcuts
With no model request active, `Esc` SHALL retain its existing picker behavior. `Ctrl+C` SHALL copy selected text or exit if nothing is selected, and `Ctrl+D` SHALL exit regardless of selection. Exiting SHALL still cancel an active request and its retries.

#### Scenario: Dismiss an idle picker
- **WHEN** a picker is open with no active model request and the user presses `Esc`
- **THEN** the picker closes without reporting a cancelled request

#### Scenario: Copy or exit while waiting
- **WHEN** the user presses `Ctrl+C` with text selected during a request
- **THEN** the selection is copied and the request continues
- **WHEN** the user presses `Ctrl+C` with no selection or `Ctrl+D` with any selection state
- **THEN** the TUI exits and stops the active request and its retries
