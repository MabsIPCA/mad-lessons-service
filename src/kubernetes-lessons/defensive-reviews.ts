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
      'Check that a normal request still writes to its cache and that a write to the container root filesystem fails.',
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
      'Explain why the reporting release was admitted despite an approved-registry finding. Predict admission decisions for the rollout after the temporary exception expires.',
    evidence: [
      {
        label: '09:00 UTC rollout record',
        observation:
          'Report-only mode. The reporting release uses a vendor registry outside the approved list. The report records a violation and admission records an allow decision.',
      },
      {
        label: 'Temporary exception',
        observation:
          'The release owner approved an exception for the reporting workload only. It expires at 12:00 UTC and will not be renewed.',
      },
      {
        label: '13:00 UTC enforcement fixtures',
        observation:
          'The approved-registry policy now enforces admission. The reporting release still uses the vendor registry. The billing release uses an approved registry and meets all other release requirements.',
      },
    ],
    steps: [
      'Read the registry finding and the admission decision for the 09:00 UTC release.',
      'Explain why report-only mode recorded a violation and still allowed the request.',
      'Compare the exception expiry with the enforcement rollout time.',
      'Predict an allow or deny decision for each 13:00 UTC release and identify which record would confirm the decision.',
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
      'List the database, DNS, and identity-service flows in a table with source, destination, port, and direction.',
      'Add an expected policy decision to each row. Match the pod labels to the relevant egress and ingress rules, and record which rules should allow database traffic and DNS and which policy should block the identity-service path.',
      'Turn those expected decisions into checks. Confirm the application can resolve names and connect to the database, and verify that the unrelated identity-service flow is blocked. Record application errors and timeouts separately from confirmed policy decisions.',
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
};
