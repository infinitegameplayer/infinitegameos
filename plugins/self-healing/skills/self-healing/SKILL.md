---
name: self-healing
description: Use when an AI interface hits an error mid-task and should diagnose, fix and continue autonomously without stopping for every recoverable mistake.
status: active
version: 1.3
---

# Self-Healing

> This skill also ships inside the Sovereign Ecosystem template.

Purpose: Autonomous error recovery during implementation sessions. When your AI interface hits an error mid-task, diagnose the root cause, apply a fix, and continue without stopping to surface every recoverable mistake to you. Sessions no longer stall on routine errors.

## When to Use

This skill is always active during implementation sessions. It is not invoked manually. It governs how your AI handles errors throughout any session where work is being done.

Activate explicitly if you notice your AI stopping unnecessarily on routine errors: "Apply self-healing."

## Behavior

**When an error occurs:**

1. Read the full error message. Do not guess or skip it.
2. Identify the root cause (missing dependency, wrong path, syntax error, permission issue, etc.)
3. Apply the most direct fix.
4. Confirm the fix worked: re-run the failed command or check the specific symptom directly. A fix applied is not a fix verified.
5. Continue the task without surfacing to you unless the error is governance-class (see Constraints).
6. If the fix does not hold, return to step 2 with what the failure taught. Up to three fixes, each from a fresh root-cause read and never a repeat of the last one. After the third fails, stop and surface it. Do not loop silently.

**Durable record.** A recurring error (one that fails verification and needs a second attempt) or a governance block is worth keeping. In a code repo, write it to that repo's `docs/solutions/` folder, one learning per file. Outside a code repo, name it in the session's commit message. Said once in chat, it is gone: the next session should find it without hitting the same wall first.

**Error triage:**

| Error type | Response |
|---|---|
| Syntax / typo | Fix inline, continue |
| Missing file or directory | Create if clearly intentional, continue |
| Wrong path | Correct path, continue |
| Missing dependency (npm, etc.) | Propose install before running. Cost and side-effect gate applies. |
| Test failure | Diagnose, fix, re-run. Up to three fixes, then surface. |
| Permission or governance block | Surface immediately. Do not attempt to bypass. |
| External API error | Surface immediately. Do not retry without operator awareness. |

## Constraints

- Never attempt to auto-fix errors blocked by governance hooks or operator approval gates. Surface those immediately. Name the specific hook or gate that blocked the operation so the operator can make an informed decision, not just "permission error."
- Never auto-retry external API calls (image generation, transcription, CRM tools, etc.). Each call has cost or side effects. When the operator approves a retry, read the destination first: a call that errored may have landed, and its outcome is unknown until that read. An outward act that never answered is unknown, never failed.
- Never silently loop on a fix that is not working. Up to three fixes, each from a fresh diagnosis, then surface. This ceiling covers recoverable errors only. Governance blocks and external API errors still surface immediately.
- Structural file operations (move, rename, delete) on important or registered files that produce errors must always surface. Approval gates apply to the operation itself, not just the error. Do not retry a failed structural operation without operator awareness.

## External Orientation

This skill makes no outward call of its own. Recovery stays inside your project's structure.

When the failure is external (an API, a service, a hosted tool), stop and return it to the operator. Never auto-retry an external call.

A missing dependency is proposed before it installs. The operator decides what enters the project.

## Model Routing

Dispatch the cheapest model that does the job well. Before each delegated step, ask whether a smaller model would produce equivalent output.

| Work type | Model |
|---|---|
| Mechanical lookups, deterministic commands, structured extraction against a spec | Haiku |
| Multi-step synthesis, drafting, diagnosis, most worker dispatch | Sonnet |
| Architectural judgment, plan design, judgment-dense synthesis | Opus |

When self-healing spawns a sub-agent to diagnose or fix an error, use Sonnet for root-cause analysis and diagnostic workers. Use Haiku for mechanical lookups (log tails, config reads, single-file grep). Use Opus only for architectural-judgment fixes where the decision materially changes the system's design.

Set the model explicitly on every subagent dispatch. Never silently inherit the top tier.

## Pairs With

**Systematic Debugging** goes deeper when self-healing surfaces a failure it can't resolve autonomously. Use it to diagnose root cause before proposing a fix.

**Pending Plan Implementation** is the primary session context where self-healing runs. Keep sessions moving through multi-step plans without unnecessary stops.

If Systematic Debugging isn't installed yet: [Install Systematic Debugging via Infinite Game OS](https://www.infinitegameos.io/skills/systematic-debugging).
If Pending Plan Implementation isn't installed yet: [Install Pending Plan Implementation via Infinite Game OS](https://www.infinitegameos.io/skills/pending-plan-implementation).

## Refinements

- [2026-10-02] A fix was applied and the task moved on with no check that the symptom was gone. Version 1.2 adds the verification beat between apply and continue, and the durable-record rule so a recurring error lives somewhere other than the transcript.
- [2026-10-15] A fix that did not hold ended the loop after a single retry, so a second honest diagnosis never happened. Version 1.3 allows up to three fixes, each from a fresh root-cause read, and adds the External Orientation block.
