interface DefensiveReview {
  prompt: string;
  evidence: { label: string; observation: string }[];
  steps: string[];
}

export const defensiveReviews: Readonly<Record<string, DefensiveReview>> = {
  K01: {
    prompt:
      'Compare a privileged workload, a workload that only runs as non-root, and a restricted workload. Explain which controls address privilege escalation and filesystem writes, then propose a check that a normal application operation still succeeds.',
    evidence: [
      {
        label: 'Privileged baseline',
        observation:
          'Privileged. Escalation unrestricted. Root filesystem writable.',
      },
      {
        label: 'Non-root only',
        observation:
          'Non-root user. Escalation unrestricted. Root filesystem writable.',
      },
      {
        label: 'Restricted candidate',
        observation:
          'Non-root user. Privilege escalation disabled. Root filesystem read-only. Dedicated writable cache.',
      },
    ],
    steps: [
      'Compare privileged, non-root-only, and restricted configurations in a table. Record privilege, escalation, capabilities, and writable paths. Use redacted observations and a reviewed hardened configuration as evidence.',
      'Assume the application needs a writable cache. Decide which directory should remain writable and explain how a dedicated volume changes the scope of writes.',
      'Write two acceptance checks. A policy check should reject the privileged configuration, and an application test should complete a normal request while writing to its cache.',
      'Record one risk that still requires another control, such as access to a shared volume.',
    ],
  },
  K02: {
    prompt:
      'Compare the intended permissions for a reporting workload that reads one named configuration object with a workload that never calls the API. Specify one allowed operation, two denied operations, and a check for permission changes after an upgrade.',
    evidence: [
      {
        label: 'Reporting workload',
        observation: 'Requires one named configuration read in its namespace.',
      },
      {
        label: 'Background workload',
        observation: 'Requires no Kubernetes API access.',
      },
    ],
    steps: [
      'List the API calls the reporting workload needs. Record the resource, namespace, and read operation for its named configuration object.',
      'Review its proposed ServiceAccount, Role, and binding as a set. Compare that design with the background workload, which needs no API token.',
      'Define an authorization test matrix. The required read should be allowed. Secret reads and reads outside the intended scope should be denied.',
      'Record how you would verify the same decision matrix after a Helm upgrade and who owns any exceptions.',
    ],
  },
  K03: {
    prompt:
      'Build a response plan for one exposed credential and one harmless setting. Explain how rotation, rollout, and redaction address different parts of the incident, then define checks that prove the old credential no longer works.',
    evidence: [
      {
        label: 'Sensitive setting',
        observation:
          'A database credential was exposed. Value redacted. Two application replicas consume it.',
      },
      {
        label: 'Operational setting',
        observation: 'A connection timeout is stored alongside the credential.',
      },
    ],
    steps: [
      'Classify the two values and record their references in workload configuration. Use key names and redacted evidence in your notes.',
      'Plan an order for issuing a replacement, switching consumers, revoking the old credential, and removing stale references. Identify what would trigger rollback.',
      'Specify checks for the replacement path and the revoked path. The application should still connect, and the old credential should fail an authorized credential check.',
      'Identify where historical copies could remain, including deployment artifacts, backups, and logs. Assign an owner to review each location.',
    ],
  },
  K04: {
    prompt:
      'Compare report-only and enforcing policy. Design a rollout for a team with one time-limited exception, and specify how policy tests would exercise both an approved workload and a rejected configuration.',
    evidence: [
      {
        label: 'Approved fixture',
        observation: 'Meets the proposed admission policy.',
      },
      {
        label: 'Rejected fixture',
        observation: 'Requests settings outside the proposed admission policy.',
      },
      {
        label: 'Exception fixture',
        observation:
          'A named owner approved a temporary exception with a recorded expiry.',
      },
    ],
    steps: [
      'List the workloads affected by the proposed admission rule. Identify an owner and an expiry date for the exception.',
      'Explain what an audit report proves and what an admission decision proves. Decide what evidence the team should collect before switching to enforcement.',
      'Define three policy tests using fixtures for a compliant workload, a prohibited configuration, and a workload within the documented exception.',
      'Add a check for the exception after its expiry and describe how the team would handle an unexpected rejection during rollout.',
    ],
  },
  K05: {
    prompt:
      'Given a required application-to-database flow and an unrelated identity service, build a direction-aware traffic matrix. Plan validation that preserves database traffic and DNS while denying the unrelated service path.',
    evidence: [
      {
        label: 'Required application flow',
        observation: 'The application must connect to its database.',
      },
      {
        label: 'Required platform flow',
        observation: 'The application needs DNS resolution.',
      },
      {
        label: 'Unrelated flow',
        observation:
          'The application has no requirement to reach the identity service.',
      },
    ],
    steps: [
      'Draw a table of required flows with source, destination, port, and direction. Include name resolution as its own dependency.',
      "Review the workload labels and the policies that select both ends of each flow. Confirm that the cluster's networking implementation enforces the policies.",
      'Define an application health check for the required flow and a policy test for the denied flow. Keep application failures distinct from timeouts and policy decisions in your evidence.',
      'Describe how you would rerun the matrix after a label change or workload upgrade, when selectors could stop matching the intended pods.',
    ],
  },
  K06: {
    prompt:
      'Review separate public and operator routes. Trace where TLS, authentication, and authorization are applied, then define checks that preserve public application access and restrict management access to operators.',
    evidence: [
      {
        label: 'Public route',
        observation:
          'TLS terminates at the edge and the backend serves application traffic.',
      },
      {
        label: 'Operator route',
        observation:
          'The backend serves a management dashboard and requires an operator identity.',
      },
    ],
    steps: [
      'Sketch the public and operator request paths from listener to backend. Mark the host match, authentication step, and trust boundary on each path.',
      'Explain which control handles transport encryption and which identifies or authorizes the requester. Decide where the dashboard should live in the approved design.',
      'State three expected results for a review or authorized smoke test. The public application remains available, an authenticated operator can reach the dashboard, and a public request is denied.',
      'Review alternate ingress and service paths in the deployment inventory before signing off on the management boundary.',
    ],
  },
  K07: {
    prompt:
      'Compare the authentication and authorization decisions expected for an anonymous request and legitimate monitoring traffic. Distinguish an explicit denial from an unavailable endpoint, then define a configuration check across every node pool.',
    evidence: [
      {
        label: 'Success',
        observation: 'HTTP 200.',
      },
      {
        label: 'Unauthenticated',
        observation: 'HTTP 401.',
      },
      {
        label: 'Forbidden',
        observation: 'HTTP 403.',
      },
      {
        label: 'Unavailable',
        observation: 'The monitoring client timed out.',
      },
    ],
    steps: [
      'Start with an evidence sheet for a node configuration and a monitoring client. Record who owns each configuration and where bootstrap applies it.',
      'Using status-only fixtures, classify success, unauthenticated, forbidden, and timeout outcomes. Explain what evidence you need before drawing a conclusion from a timeout.',
      'Define two acceptance checks. The cluster security configuration should reject unauthenticated access, and the approved monitor should still receive its required telemetry.',
      'Add a node-pool inventory check so newly provisioned nodes receive the same configuration.',
    ],
  },
  K08: {
    prompt:
      'Compare a shared node identity with a dedicated, short-lived workload identity in a hypothetical cloud deployment. Specify how legitimate access survives the change and how you would tell that an unrelated workload is denied.',
    evidence: [
      {
        label: 'Approved workload',
        observation:
          'Needs one read-only operation against a fictional cloud resource.',
      },
      {
        label: 'Unrelated workload',
        observation: 'Needs no access to the fictional cloud resource.',
      },
      {
        label: 'Transition candidate',
        observation:
          'A short-lived workload identity replaces the shared node identity.',
      },
    ],
    steps: [
      'Use an architecture diagram with fictional service identities. Mark the boundary between the workload, identity provider, and cloud resource.',
      'List the cloud actions the approved workload needs. Decide which actions belong in its dedicated role and which should be removed from the node identity.',
      'Define expected results for an approved workload, an unrelated workload, and expired credentials in a simulator or policy test.',
      'Record how you would detect an unexpected identity or permission change without collecting credentials in logs or reports.',
    ],
  },
  K09: {
    prompt:
      'Compare named identities, an existing workload using the namespace default, and a missing workload. Design separate identities and explain how audit attribution and token automount should be verified.',
    evidence: [
      {
        label: 'Dedicated identity',
        observation: 'An existing workload names its own ServiceAccount.',
      },
      {
        label: 'Namespace default',
        observation: 'An existing workload omits the ServiceAccount field.',
      },
      {
        label: 'Missing identity evidence',
        observation: 'The workload template could not be retrieved.',
      },
    ],
    steps: [
      'For each Deployment, record whether its pod template exists and which identity the template uses. Mark a missing template as unknown.',
      'Assign distinct identities to the two workloads. Record which one, if either, needs Kubernetes API access and justify the token setting.',
      'Define checks that show each workload presents the expected identity and that permitted API activity is attributable to the correct ServiceAccount.',
      'Add a regression case for a missing Deployment so a failed read cannot be mistaken for an existing workload using the default identity.',
    ],
  },
  K10: {
    prompt:
      'Evaluate a deployment with no visible audit policy, one with a policy but no confirmed sink, and one with verified delivery. Design an audit acceptance check that captures useful metadata without logging credential values.',
    evidence: [
      {
        label: 'Absent policy evidence',
        observation: 'No policy is visible in the reviewed configuration.',
      },
      {
        label: 'Delivery unverified',
        observation:
          'A policy is configured but there is no evidence of delivery.',
      },
      {
        label: 'Delivery verified',
        observation:
          'The audit destination contains the expected canary event.',
      },
    ],
    steps: [
      'Review whether the API server configuration identifies a policy and a delivery destination. Check both the container command and arguments. Record missing or inaccessible configuration as unknown.',
      'Choose two event types the policy should capture. Explain why metadata is sufficient for each and identify information to exclude from audit records.',
      'Define a harmless, authorized canary event. Specify which actor, operation, and timestamp should appear at the sink within an agreed time.',
      'Add checks for retention and delivery failures. An alert should distinguish an unavailable sink from an ordinary period with no matching events.',
    ],
  },
};
