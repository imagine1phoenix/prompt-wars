# AI Output Reliability Rules

## Goal

Minimize AI hallucinations by enforcing evidence-based output, explicit uncertainty, and mandatory verification before implementation or decision-making.

## Scope

These rules apply to:

- architecture proposals
- product planning artifacts
- code generation and code review
- API design and schema changes
- runbooks, incident notes, and status reports

## Non-Negotiable Rules

1. Do not present assumptions as facts.
2. Do not invent files, APIs, tables, or metrics.
3. Do not claim a command succeeded unless execution output confirms it.
4. Do not reference code locations unless they were actually verified.
5. If uncertain, say so directly and state what is needed to confirm.

## Required Response Format

Every substantial AI response must include these sections:

1. Verified Facts
2. Assumptions
3. Unknowns and Risks
4. Proposed Actions
5. Validation Plan

If there are no assumptions, explicitly write: "Assumptions: none."

## Source and Evidence Rules

1. Every technical claim must be traceable to one of:
- repository files
- command output
- approved requirements document
- trusted external documentation

2. If no source exists, label the claim as a proposal.

3. Numbers must include origin (measured, estimated, or target).

## Coding and Architecture Rules

1. Prefer incremental changes over large unverified rewrites.
2. Keep public APIs backward compatible unless a breaking change is approved.
3. Mark placeholder code clearly as TODO with owner and validation step.
4. Never fake integration behavior for payment, auth, or security-critical systems.
5. For generated code, include tests or a test plan before claiming readiness.

## AI Safety Checks Before Finalizing Any Task

Complete all checks:

1. Existence Check
- Confirm all referenced files, symbols, and endpoints exist.

2. Consistency Check
- Confirm naming, schema fields, and route patterns are consistent.

3. Execution Check
- Run relevant commands or tests where possible.
- If execution is not possible, state exactly why.

4. Evidence Check
- Ensure each claim maps to a verified source.

5. Risk Check
- List failure modes and fallback behavior.

## Confidence Labels

Use one confidence label in significant outputs:

- High: directly verified by code, commands, or docs
- Medium: mostly verified with limited assumptions
- Low: proposal-level with unverified dependencies

If confidence is Low, do not present the result as final.

## Forbidden Behaviors

- Fabricating benchmarks
- Inventing user decisions or approvals
- Inventing production incidents or root causes
- Claiming compliance or certification without proof
- Claiming test coverage without running or reading tests

## Requirement Clarification Gate

Ask for clarification before implementation when:

- two or more interpretations are plausible
- security or payment behavior is ambiguous
- required external systems are unknown
- success criteria are not measurable

## Change Control for Critical Domains

For payments, ticket validation, auth, and personal data:

1. Require explicit assumptions list.
2. Include rollback or recovery steps.
3. Include monitoring and alerting impact.
4. Include audit logging requirements.

## Output Quality Bar

A response is not complete unless it is:

- traceable
- testable
- reproducible
- risk-aware
- clear about uncertainty

## Incident Template for Hallucination Events

Use this when an incorrect AI claim is found:

- Date:
- Task:
- Incorrect Claim:
- Why It Was Wrong:
- Impact:
- Detection Method:
- Corrected Fact:
- Prevention Rule Added:

## Enforcement

If these rules conflict with speed, prioritize correctness.

When in doubt: stop, verify, then proceed.
