# Open Source Software lesson walkthroughs

Use the case in each draft to make a decision, then record the evidence that would change it.

## Verify a published assessment through the API

1. As an authenticated learner, use `GET /categories?name=oss`, then `GET /categories/{categoryId}/lessons` and `GET /lessons/{lessonId}/assessments`. Use the IDs returned by each response.
2. For a published assessment with configured answers, send `POST /assessments/{assessmentId}/answers/validation` with an `answers` array containing your selected or entered answers.
3. Check `isCorrect` in the response. The verifier uses the published assessment's configured answers. The scenarios below are source drafts for use alongside that content.

## Inconsistent Security Standards

1. Compare both candidates in the [lesson draft](../Assets/lessons/oss/lesson-1.yml). Record release support, the security reporting process, and the dependencies you would ship.
2. Decide which candidate can advance to review. Write down any evidence you still need about the added dependency.
3. Choose an owner and a review trigger, such as a security advisory or the end of release support. Explain whether that trigger would lead to an upgrade, replacement, or pause.

## Unknown Source Code Origins

1. Record the expected upstream identity and release from the [lesson draft](../Assets/lessons/oss/lesson-2.yml). Identify the artifact the team would actually install.
2. List the records that could connect the mirror copy to the expected source and build. Mark each item as present or missing.
3. Decide whether to approve the mirror copy or hold it for verification. State what evidence would let you reopen the decision.

## Licensing Noncompliance

1. List the components that ship in the [lesson draft](../Assets/lessons/oss/lesson-3.yml), including the modified library and its bundled dependencies.
2. Record the available license evidence, relevant distribution obligations, and the owner of each item. Mark the component with an unknown license as unresolved.
3. Decide whether to hold the release or remove the unresolved component. Describe how you would verify the final release package against the updated inventory.
