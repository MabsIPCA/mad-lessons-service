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
        'The application cache succeeds and the container root filesystem stays writable',
        'A normal request writes to the approved cache and a write to the container root filesystem fails',
      ],
      correct: 'c',
      feedback:
        'Verify the filesystem write boundary and the required application behavior separately.',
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
      prompt: 'Why was the 09:00 UTC reporting release admitted?',
      choices: [
        'The approved-registry policy was in report-only mode',
        'The vendor registry was on the approved list',
        'The violation in the report was an admission denial',
      ],
      correct: 'a',
      feedback:
        'The report records a registry violation and the admission record shows that the request was allowed.',
    },
    {
      prompt:
        'Which admission decisions are expected at 13:00 UTC?',
      choices: [
        'Allow both releases because the exception was granted earlier',
        'Deny the reporting release and allow the compliant billing release',
        'Deny both releases because enforcement has started',
      ],
      correct: 'b',
      feedback:
        'The reporting exception has expired. Billing meets the enforced rule and provides the compliant control case.',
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
};
