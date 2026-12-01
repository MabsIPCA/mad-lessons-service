export const reviewChoiceIds = ['a', 'b', 'c'] as const;
export type ReviewChoiceId = (typeof reviewChoiceIds)[number];

interface ReviewCheck {
  prompt: string;
  choices: [string, string, string];
  correct: ReviewChoiceId;
  feedback: string;
}

export const defensiveReviewChecks: Readonly<Record<string, ReviewCheck[]>> = {
  K01: [
    {
      prompt:
        'Which candidate limits escalation and preserves a writable cache?',
      choices: [
        'The non-root-only candidate',
        'The restricted candidate with a dedicated cache',
        'The privileged baseline with no volume',
      ],
      correct: 'b',
      feedback:
        'Check the escalation setting and the scope of writable paths independently.',
    },
    {
      prompt: 'Which acceptance results support the change?',
      choices: [
        'The unchanged privileged workload starts',
        'The application cache succeeds, but policy behavior is unknown',
        'Policy denies the privileged fixture and a normal request still writes to the approved cache',
      ],
      correct: 'c',
      feedback:
        'Verify both the policy boundary and the required application behavior.',
    },
  ],
  K02: [
    {
      prompt: "Which permissions meet the reporting workload's stated need?",
      choices: [
        'Read its named configuration object in its namespace',
        'Read all objects in all namespaces',
        'Read any configuration object or Secret in its namespace',
      ],
      correct: 'a',
      feedback:
        'Match rights to the exact operation, resource, and namespace the workload needs.',
    },
    {
      prompt: 'What should the post-upgrade decision matrix show?',
      choices: [
        'Both workloads can read the named object',
        'The reporting workload retains the named read, unrelated reads are denied, and the background workload needs no token',
        'All API operations are denied for both workloads',
      ],
      correct: 'b',
      feedback:
        'Check continued legitimate access alongside denied operations and token exposure.',
    },
  ],
  K03: [
    {
      prompt:
        'If the credential system supports overlapping credentials, which rotation sequence best preserves availability?',
      choices: [
        'Delete the configuration object before creating a replacement',
        'Move the old value to a Secret and retain it indefinitely',
        'Issue a replacement, switch and verify both replicas, then revoke the old credential',
      ],
      correct: 'c',
      feedback:
        'Validate every consumer on the replacement before revocation when overlap is supported.',
    },
    {
      prompt: 'Which evidence confirms recovery?',
      choices: [
        'Both replicas connect using the replacement and an authorized check confirms the old value is rejected',
        'The credential key disappeared from the ConfigMap',
        'The new credential was issued',
      ],
      correct: 'a',
      feedback: 'Availability and revocation require separate checks.',
    },
  ],
  K04: [
    {
      prompt: 'What does an audit-only finding establish?',
      choices: [
        'Admission rejected the workload',
        "The object violated the policy's reported criteria",
        'The workload qualified for a permanent exception',
      ],
      correct: 'b',
      feedback:
        'An audit finding establishes a policy violation. Enforcement is established by an admission decision.',
    },
    {
      prompt:
        'What should enforcement do after the temporary exception expires?',
      choices: [
        'Continue allowing all requests from the namespace',
        'Deny all workload requests from the exception owner',
        'Deny the fixture that violates the rule and continue admitting compliant fixtures',
      ],
      correct: 'c',
      feedback:
        'Recheck the former exception under the normal rule and retain the compliant control case.',
    },
  ],
  K05: [
    {
      prompt: 'Which matrix matches the application requirements?',
      choices: [
        'Allow the database flow and DNS, and deny the unrelated identity flow',
        'Allow all internal destinations',
        'Allow the database flow only and assume DNS is unaffected',
      ],
      correct: 'a',
      feedback:
        'Keep required flows explicit, including DNS, and restrict unrelated paths.',
    },
    {
      prompt: "What should you verify after changing the workload's labels?",
      choices: [
        'Only the database connection, because denial is permanent',
        'Policy selection at each end and both permitted and denied behaviors',
        'Only the service port remains unchanged',
      ],
      correct: 'b',
      feedback:
        'Policy selectors can change which workloads the rules cover. Retest both allow and deny cases.',
    },
  ],
  K06: [
    {
      prompt: 'Where should the dashboard be served in the approved design?',
      choices: [
        'On the public application path with TLS as the only requirement',
        'On the public path with an unlisted URL',
        'On the operator route with operator access enforced',
      ],
      correct: 'c',
      feedback:
        'Require an operator identity at the management boundary. TLS protects transport.',
    },
    {
      prompt: 'Which set of results supports approval?',
      choices: [
        'The public app works, an authorized operator reaches the dashboard, and a public request is denied',
        'The public app and dashboard both respond to public requests',
        'The public app works and the dashboard is unavailable to everyone',
      ],
      correct: 'a',
      feedback:
        'Check public availability and both sides of the operator access rule.',
    },
  ],
  K07: [
    {
      prompt: 'What can you conclude when the monitoring client times out?',
      choices: [
        'Authentication blocked the request',
        'The outcome is unavailable and needs independent evidence',
        'Authorization explicitly denied the request',
      ],
      correct: 'b',
      feedback:
        'A timeout lacks an HTTP outcome. A denial requires evidence of the decision.',
    },
    {
      prompt: 'Which acceptance plan covers the lesson objective?',
      choices: [
        'Confirm one monitor gets HTTP 200 on one node',
        'Confirm one unauthenticated request gets an explicit denial',
        'Check consistent authentication configuration across node pools and verify approved monitoring still works',
      ],
      correct: 'c',
      feedback:
        'Check fleet consistency alongside the legitimate monitoring path.',
    },
  ],
  K08: [
    {
      prompt:
        'Which identity design meets the fictional workload requirements?',
      choices: [
        'Give the approved workload a dedicated short-lived identity with only the required read',
        'Give both workloads the shared node identity',
        'Grant a dedicated identity administrative rights',
      ],
      correct: 'a',
      feedback: 'Place the narrow permission with the workload that needs it.',
    },
    {
      prompt: 'Which three test outcomes support the migration?',
      choices: [
        'Both workloads can read and old credentials still work',
        'The approved read succeeds, the unrelated workload is denied, and expired credentials are rejected',
        'Every read is denied after the switch',
      ],
      correct: 'b',
      feedback:
        'Test continuing access for the intended identity, isolation, and expiry.',
    },
  ],
  K09: [
    {
      prompt:
        'How should you classify a workload template that could not be retrieved?',
      choices: [
        'It uses the default ServiceAccount',
        'It uses a dedicated ServiceAccount',
        'Its identity is unknown',
      ],
      correct: 'c',
      feedback:
        'Defaulting can be inferred from an existing template that omits the field.',
    },
    {
      prompt: 'What evidence supports the dedicated-identity design?',
      choices: [
        'Distinct expected identities, attributable allowed API activity, and tokens only where required',
        'Both workloads still use the same ServiceAccount',
        'Both templates contain dedicated ServiceAccount names, with no check of effective identity',
      ],
      correct: 'a',
      feedback:
        'Verify effective identity and token need alongside the declared configuration.',
    },
  ],
  K10: [
    {
      prompt:
        'What can you conclude from a configured audit policy without a confirmed sink?',
      choices: [
        'There were no qualifying events',
        'A policy is configured and delivery remains unverified',
        'The expected canary reached the sink',
      ],
      correct: 'b',
      feedback:
        'Treat policy configuration and receipt at the destination as separate evidence.',
    },
    {
      prompt:
        'What would verify useful delivery without recording credential values?',
      choices: [
        'Check only that the policy file is present',
        'Capture request bodies that contain credentials',
        'Find the expected canary actor, operation, and timestamp at the sink within the agreed window',
      ],
      correct: 'c',
      feedback:
        'Verify timely delivery of the metadata needed to attribute the canary event.',
    },
  ],
};
