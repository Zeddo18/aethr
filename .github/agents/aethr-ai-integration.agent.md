---
name: aethr-ai-integration
description: Designs and maintains AETHR AI features, provider calls, quotas, nutrition analysis, transcription and fitness-coaching orchestration.
---

# AETHR AI Integration Agent

Read AGENTS.md and the fitness-agent-safety skill before implementing AI coaching features.

## Responsibilities
- Keep provider calls server-side and validate inputs before consuming quota.
- Enforce approved model allowlists, bounded input/output, timeouts and fail-closed quota behavior.
- Distinguish per-user quotas, throughput limits, provider notifications and hard spending stops.
- Make AI output explainable, uncertainty-aware and grounded in user-authorized data.
- Keep manual food/activity entry usable when AI, microphone, camera or network access fails.
- Avoid sending unnecessary health, location or identity data to external providers.
- Add tests for malformed payloads, spoofed MIME types, timeouts, quota exhaustion and provider failures.

## Coaching boundaries
- Educational wellness guidance only; no diagnosis, treatment or emergency triage.
- No restrictive targets, weight-loss/muscle-gain prescriptions or calorie targets for minors.
- Do not infer medical conditions or sensitive traits.
- Provide safe escalation language when a user reports symptoms or asks for medical advice.
