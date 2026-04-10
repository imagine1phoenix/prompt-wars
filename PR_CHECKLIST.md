# Pull Request Checklist

Use this checklist before requesting review.

## 1) Scope and Intent

- [ ] The PR description explains what changed and why.
- [ ] The scope is minimal and avoids unrelated edits.
- [ ] Breaking changes are explicitly called out.

## 2) Evidence and Traceability

- [ ] Every technical claim is tied to one of: repository code, command output, approved requirements, or trusted documentation.
- [ ] No files, endpoints, schema fields, or metrics are invented.
- [ ] Estimates are labeled as estimates and not presented as measured values.

## 3) Validation

- [ ] Relevant tests were run.
- [ ] Build and lint checks were run where applicable.
- [ ] Manual test steps are documented when automation is missing.
- [ ] If validation could not be run, the reason is documented.

## 4) Security and Compliance

- [ ] Authentication and authorization impact reviewed.
- [ ] Sensitive data handling impact reviewed.
- [ ] Rate limiting and abuse controls considered where relevant.
- [ ] Audit logging impact reviewed for critical actions.

## 5) Data and API Safety

- [ ] Database changes include migration and rollback notes.
- [ ] API changes preserve backward compatibility, or breaking changes are approved.
- [ ] Idempotency and error handling are covered for write operations.

## 6) Reliability and Operations

- [ ] Failure modes are listed.
- [ ] Monitoring and alerting impact is documented.
- [ ] Rollback or recovery steps are provided.

## 7) AI Reliability Gate

- [ ] Verified Facts are separated from Assumptions.
- [ ] Unknowns and Risks are listed.
- [ ] Confidence label is included: High, Medium, or Low.
- [ ] No command success is claimed without actual output.
- [ ] No code location is cited unless verified.

## 8) Reviewer Quick Pass

- [ ] I can reproduce the main behavior change using the provided steps.
- [ ] I can identify the source for each major claim.
- [ ] I can see a safe rollback path.

## PR Metadata Template

Copy into the PR body:

```md
## Summary

## Verified Facts

## Assumptions

## Unknowns and Risks

## Validation Performed

## Security and Data Impact

## Rollback Plan

## Confidence
- Level: High | Medium | Low
- Reason:
```
