---
name: session-closeout
description: "Use when wrapping up a session that made commits or governance changes, including when the work continues in a new session and needs a continuation prompt."
status: active
version: 1.6
---

# Session Closeout

> This skill also ships inside the Sovereign Ecosystem template.

Purpose: Close a session fast, leave the breadcrumbs that future review actually uses, and never tax a working session for a record it does not need.

The durable trail already lives in three places: the git commit body (the backward record of what the session did), archived artifacts (plans, codices, their activity logs) and governance breadcrumbs annotated where each change happened. Your primer or handoff note carries the forward handoff. Closeout feeds those trails. It does not duplicate them.

Operators name their handoff surfaces their own way. "Primer" and "command surface" are what the Sovereign Ecosystem calls these. Your equivalent is whatever file your AI reads first at session start and whatever surface you scan to see what is live and in motion.

Trigger: a session that made commits or governance-level changes. **Skip rule:** a small session that only saves, files or commits one reference note closes with the commit alone, with no full Session Closeout. **On a short session that made a commit or two and no governance change, offer the close in one line at the end and run it only on the operator's yes.** A longer session or one with governance changes closes in full, unasked.
Inputs: what shipped, what got touched, what comes next.
Outputs: breadcrumbs in the artifacts touched, a refreshed handoff note, a light-touch update to your command surface, a commit with a readable body and a paste-ready continuation prompt when the work continues.

## The Close

Three actions. Target under 3 minutes. Every session runs this. There is no heavier tier. Action 0 gates it and action 4 follows it when the work continues.

### 0. The gate before the close: decisions are ruled first

The close does not start while a decision this session raised is still open. The order of a session's end is fixed:

1. The work finishes.
2. The report goes to you: what was done, then the decisions, then what only your hands can do.
3. The session stops and waits for your rulings.
4. The rulings are executed and verified in this session.
5. Then this close runs, and then the continuation prompt.

Decisions are brought when the work is done, before the close, never after it. A report that ends in decisions and closes out in the same turn doubles the end: every ruling reopens a closed session and forces a second closeout.

What cannot be ruled in the session is breadcrumbed instead, each item with a one-line done-check (where to look, and what state means done), in the artifact where the next reader looks and in the handoff note's parked list. A decision that waits on something outside the session (a reply, a date, missing evidence) is a breadcrumb. A decision you could make now is not.

### 1. Breadcrumbs wherever they belong

By close, most breadcrumbs are already laid as you worked. This is the final settle: capture what resolved late, plus the items that now warrant a breadcrumb in more than one place because the final shape is clear.

Write a one-line breadcrumb straight into every artifact this session directly touched or materially affected, in its own location. Plans, codices, dashboards, notes, memory files. Not plans only. The breadcrumb lands where the next reader will look for it.

- **Scope boundary.** Artifacts this session directly touched go in-session, where the context is fresh. Exhaustive hunting for second-order staleness in parallel documents is a separate batched task, not part of every close.
- No separate reconciliation-summary section. The breadcrumb in the artifact is the reconciliation.
- For a plan touched this session, the breadcrumb is an activity-log line, an applicability change, a partial-implementation note or an evidence link. Do not change plan status without approval.

### 2. Refresh the handoff note

Update your primer or handoff note. This is the canonical forward handoff, the first thing your AI reads at session start. Refresh it after the breadcrumbs land, so it reflects the freshly-updated state of what you touched.

- **Stale-blocker purge first.** For each parked item, check whether it references a plan now in your archive. If yes, the plan is implemented. Drop the item. Resolved blockers left in place resurface as false signals every session until caught.
- **Lead with a `## Session Summary` section, 5 lines max.** Write this first. Your AI context loader should inject this section at session start rather than the full handoff note body. The compact summary is what gets read under token pressure; the detail lives below it.
- Rewrite to the rolling horizon: **Most Alive Next Move**, **In Execution** (plans and work in motion, high signal), **Active Commitments** (dated actions within the near horizon), **Parked** (waiting on an external trigger or your decision), **Session Opener**.
- Do not carry forward current-state narrative or completed-this-session history. Those live in the commit body and the git history. Remove items that completed this session. Add new time-bound items that emerged.
- End with a **Session Opener** line. Content: the intended starting point for next session, written as a one-line action or question ("Continue Chapter 6 voice pass," "Decide on pricing tier before building the paywall"). If the next move is genuinely unknown, write "Intent to be determined at session start." This is the line that carries energy forward. It is not a summary of what happened.
- **Under a concurrent sibling, read before write.** If another session is active, re-read your handoff note immediately before editing so you build on the sibling's latest write rather than overwriting it.

**Then give your command surface its light touch.** Your command surface is the minimal live-signal glance, not the handoff. The handoff note carries the detail. The command surface stays short. Two touches only: drop anything this session resolved, and shift the headline (Most Alive Next Move) if the lead moved. If neither changed, leave it. Removal means the words leave. Do not restate a finished item in the past tense; this surface orients attention, it does not record progress.

### 3. Commit with a readable body

**The commit body carries 2-3 human-readable sentences:** what shipped (SHA or URL if relevant), the key decision, what comes next. This body is the always-on, searchable backward record. The commit plus the handoff note plus the breadcrumbs are the record for an ordinary session. Weave a light touch of humor or a meta-awareness beat into the body when it fits.

No per-session narrative log is written. Git is the log. The commit body is the session record, and the handoff note is the forward handoff.

### 4. The continuation prompt, when the work continues

When the work visibly continues in a new session, the session ends without being asked in this order: finish the work, run this close, then hand over a paste-ready prompt for the fresh window. The handoff note carries state to every session. The prompt carries surgical direction to the one session that picks this work up, so it opens already aimed.

**It fires when** a plan names its next sitting, a build stops mid-sequence, or you say you will continue in a fresh window, and you can pick it up in your next working session. **It stays quiet when** the session closed its own loop and nothing specific follows. Then the closing line offers one in a single sentence rather than drafting it. When the next move is genuinely undetermined, the prompt is the opener plus the two or three live options, stated plainly.

**Timing test.** Before drafting, ask when the next sitting can open. If it waits on a date or something not yet done, skip the prompt and put a one-line "Next sitting" note in the plan or project note naming what it waits on and what to load. Name that note in the closing line. A prompt written for a sitting that cannot open yet goes stale.

**The shape:**

1. **The opener line.** Your session-start activation, if you use one, then the work named precisely (plan, sitting, project) and the model if you named one.
2. **Context to load, and only this.** Exact paths, and the section or heading inside each file that matters. Name the section rather than the whole file whenever one exists. Name the working document and, when a skill is mid-run, the skill step it resumes at, so the new session does not have to search for its place.
3. **Already decided.** The rulings the next session inherits, one line each, so nothing gets re-litigated.
4. **Work, in dependency order.** Step 0 is ground truth before a word is written. Each step names what it waits on.
5. **Rules.** Only the constraints this work carries: lessons from the prior sitting, instruments to run, concurrency, model routing. Standing law your AI already loads is not restated.

Written for a reader with zero context. Paste-ready in a fenced block in the chat, after the closing line. A copy may also live in the plan, but the chat block is the delivery.

## The Context Mark

Either the operator or the AI raises the context mark. The AI cannot see the context meter. It reads the work instead: past about 40 tool calls, or after a compaction, it names at the next phase boundary what remains and whether that fits in this session or rides a continuation prompt. When the operator names a reading at or under half, the AI offers the close at the next boundary rather than opening new work. Together they choose between wrapping with breadcrumbs for a follow-on session and finishing in this one. When little work remains and the context is good, finishing here is fine.

**Close before a long pause.** When the work is at a natural break (a unit committed, a pull request posted, a plan step done) and a long pause is coming, the AI offers the close before the pause. A session picked up again after a long gap usually pays to load its whole context again, and a continuation prompt starts lighter.

## Auto-commit (mandatory, concurrency-aware)

After the handoff note is refreshed, reconcile against any concurrent session, stage this session's work, commit with a readable body, and report. No ask. Push only if your vault has a configured remote and you have authorized push at closeout.

**a. Concurrency check (before staging).** A sibling session can leave uncommitted work in the tree. A blind `git add -A` sweeps it into this commit under the wrong message. Check first:

```bash
git -C "<your vault path>" log --oneline -8
git -C "<your vault path>" status --short
```

Compare current HEAD to the HEAD you saw at session start.

**If your concurrency check script fails or is unavailable:** fall back to the manual check above. Compare current HEAD to the HEAD at session start using `git log --oneline -8`, then run `git status --short` to see what is dirty. A script failure never blocks the commit. It only drops you to the manual check.

**b. Solo path (no sibling active and HEAD unchanged since start).** Use the convenient sweep, then unstage transient runtime files your setup generates:

```bash
git add -A
git reset HEAD -- <transient runtime files, e.g. editor workspace state, local settings>
```

**c. Concurrent path (a sibling is or was active, or HEAD moved).** Do not `git add -A`. Do not stage at all. Commit the named paths directly, so this session's files never sit in the shared index where a sibling's commit can take them. Files dirty in the tree that this session did not touch belong to the sibling. When in doubt whether a dirty file is yours, it is not.

```bash
git commit -m "Session Closeout YYYY-MM-DD-X: <title>" -m "<2-3 readable sentences>" -- "path/one.md" "path/two.md"   # this session's files only
```

A pathspec commit cannot reach an untracked file. Git errors with `pathspec ... did not match any file(s) known to git` and the whole commit fails. For each new file, put that specific path in the index first, then commit in the same command sequence:

```bash
git add -- "new/file/one.md" "new/file/two.md"     # only this session's new files
git commit -m "..." -m "..." -- <all this session's paths, new and modified>
```

Never `git add -A` or `git add .` on the concurrent path, because both sweep the sibling's work into the index. Staging is a window of exposure in both directions: a sibling's commit can also carry your staged files into the ledger under its own message. A pathspec commit reads the working tree for the named paths and never leaves them in the index.

**If a sibling's commit carries your files anyway:** do not amend and do not revert. Verify the files landed intact (`git diff HEAD -- <paths>` returns empty), then write this session's readable body as its own commit and name the SHA that actually carries the files.

**d. Solo path commit.** Commit only if something is staged. The body is the readable 2-3 sentence summary:

```bash
git diff --cached --quiet || git commit -m "Session Closeout YYYY-MM-DD-X: <title>" -m "<2-3 readable sentences: what shipped, key decision, what's next>"
```

**Failure handling:** if the commit fails (pre-commit hook, signing), do not amend or bypass. Surface the failure, name the cause, let the operator decide.

**Closing line.** After the commit succeeds, conclude with one line: *Today's harvest is closed out. The next move queues.* Single line, no flourish.

## Reconciliation Escalation (rare, not a mode)

Reconciliation of what this session touched is action 1, inline, where freshness keeps it accurate. For a genuinely large session (6 or more plans touched) or when you say "full reconciliation," escalate: dispatch parallel workers, each independent, holding proposals for one approval gate.

- **Worker A: Plan Reconciliation.** Read your plan index as the pre-filter. Read only plans named in this session or marked touched recently. Draft breadcrumb updates. No status changes. Proposal-only.
- **Worker B: Inadvertent Completions Sweep.** Scan quests, experiments, intake for items this session completed or retired. Proposal-only.
- **Worker C: Inbox and Consult Closeout Sweep.** Process deferred activations, consults that produced downstream artifacts. Proposal-only.

This is an escalation tool on the shelf, not a standing choice every close.

## Plan Exit-Criteria Verification (conditional)

If this session advanced a plan, read the plan's exit-criteria block for that session and verify each criterion against actual evidence. Do not accept a self-reported "all criteria met." For each criterion, name the specific file, commit, script output or live test that verifies it. If a criterion can't be verified, flag it as pending and either address it now or move it to the next session's scope. This is the gate between "I think it landed" and "it is demonstrably landed."

## Enforcement Regression Gate

If this session changed a skill, a style rule, a hook or a system-level configuration file, run any available validation scripts before the commit. The test is simple: does the changed rule still evaluate correctly against a known-good input? A validation failure before commit is cheap. A broken rule discovered three sessions later is not.

This gate is conditional. It fires when a behavior-governing artifact changed. It does not fire on content-only sessions.

## Model Routing

Dispatch the cheapest model that does the job well. Before each delegated step, ask whether a smaller model would produce equivalent output.

| Work type | Model |
|---|---|
| Mechanical lookups, git status reads, file inventory | Haiku |
| Reconciliation workers, completions sweep, plan breadcrumb drafting | Sonnet |
| Architectural judgment, complex multi-plan reconciliation | Opus |

Set the model explicitly on every subagent dispatch. Never silently inherit the top tier.

---

## Pairs With

**Pending Plan Implementation** is the primary context where session closeout fires. Plan implementation advances the work. Closeout seals it.

**Source Harvest** frequently produces new skills or protocols worth recording in the commit body and handoff note. The two skills often run in the same session.

If Pending Plan Implementation isn't installed yet: [Install Pending Plan Implementation via Infinite Game OS](https://www.infinitegameos.io/skills/pending-plan-implementation).
If Source Harvest isn't installed yet: [Install Source Harvest via Infinite Game OS](https://www.infinitegameos.io/skills/source-harvest).

## Refinements

- [v1.4] Added a timing test before the continuation prompt and a removal rule for the command-surface touch.
