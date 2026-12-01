# Deployment-specific flags without kubeconfig

The [current API-only challenge](README.md#use-the-service-api-for-a-defensive-review) issues a personal flag after the learner interprets example evidence. A deployment-specific challenge would instead use a flag created for a running lab instance. This page describes a proposed design.

## Who can do what

An operator using pod execution can inspect the runtime environment under the operator's Kubernetes permissions. A lesson API represents a different boundary. It identifies the learner, checks their assigned lab, and returns only evidence and flags that lab was designed to publish.

| Component | Responsibility |
| --- | --- |
| Lab provisioner | Assigns a lab instance to a learner and creates a training flag bound to the learner, lesson, and instance. |
| Lab challenge endpoint | Serves a purpose-built learning task. It uses a dedicated evidence source and returns the instance flag when the task's conditions are satisfied. |
| Lesson API | Authenticates the learner, checks the lab assignment, and verifies the submitted flag against the corresponding challenge. |
| Learner | Uses the lesson API with their normal sign-in and records what the evidence demonstrates. |

## Learner walkthrough

1. Sign in to the lesson service and open the challenge for your assigned lab instance.
2. Read the challenge's approved evidence. For an audit lesson, this could be a deliberately published canary receipt with an event ID and delivery timestamp.
3. Use that evidence to complete the challenge. The dedicated lab endpoint can reveal a flag generated for the running instance after checking the required result.
4. Submit the flag through the lesson assessment API. The verifier checks the lesson, learner, and lab instance before recording completion.

## Design checks

- **Isolation.** Serve the challenge from a dedicated endpoint with fixed inputs and an explicit response schema. Restrict its identity to the challenge data it needs, with no pod execution permission.
- **Meaningful evidence.** Return an unavailable result if the provisioner or evidence source is unavailable. Test that the expected evidence can earn a flag and that absent or stale evidence cannot.
- **Instance binding.** Verify that a flag from another lab instance, lesson, or learner is rejected. Create a fresh flag when a lab is reset.
- **Learner privacy.** Keep flags out of shared caches and logs. Publish only purpose-built evidence, with credentials and unrelated workload data outside the response.

This design lets learners demonstrate what they observed in a deployed lab while keeping operator access separate from the learner API.
