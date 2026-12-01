export interface KubernetesLessonSpec {
  code: string;
  name: string;
  description: string;
  introduction: string;
  challenge: string;
  goal: string;
  conclusion: string;
}

export const kubernetesLessons: KubernetesLessonSpec[] = [
  {
    code: 'K01',
    name: 'K01: Insecure Workload Configurations',
    description:
      'See how a weak pod security context expands the impact of a compromise.',
    introduction:
      '<p>Workload security settings limit what a compromised container can do. MAD Goat deliberately runs its unsafe Log4Shell workload as a privileged container in vulnerable mode.</p>',
    challenge:
      '<p>Inspect the <code>mad4shell-unsafe</code> Deployment and compare <code>spec.template.spec.containers[].securityContext</code> with the hardened chart values. After confirming that the container is privileged, inspect the workload metadata and recover the planted honeypot flag.</p>',
    goal: 'Submit the exact <code>MADGOAT{...}</code> flag recovered from the vulnerable Deployment annotation.',
    conclusion:
      '<p>Running as a non-root user, disabling privilege escalation and making the root filesystem read-only reduce the impact of application compromise. Resource limits and avoiding privileged containers provide additional boundaries.</p>',
  },
  {
    code: 'K02',
    name: 'K02: Overly Permissive Authorization',
    description:
      'Use a workload identity to access a lab Secret it should not read.',
    introduction:
      '<p>The vulnerable Helm chart binds the default ServiceAccount to broad permissions. A compromised workload can use its mounted token to query the Kubernetes API.</p>',
    challenge:
      '<p>Use the lesson workload identity to request the <code>mad-k02-proof</code> Secret from the Kubernetes API. The mounted token and CA certificate are under <code>/var/run/secrets/kubernetes.io/serviceaccount/</code>. Decode the returned data and identify the honeypot flag.</p>',
    goal: 'Submit the exact <code>MADGOAT{...}</code> marker recovered from the Secret through the over-permissive workload identity.',
    conclusion:
      '<p>Remove the cluster-admin binding and broad Secret permissions. Give each workload a dedicated ServiceAccount with only the API rights it needs; omit its token when it needs no Kubernetes API access.</p>',
  },
  {
    code: 'K03',
    name: 'K03: Secrets Management Failures',
    description: 'Find credentials exposed through a Kubernetes ConfigMap.',
    introduction:
      '<p>ConfigMaps are readable configuration objects. Credentials placed there can be exposed to anyone with ConfigMap access.</p>',
    challenge:
      '<p>Read the <code>env-lesson</code> ConfigMap and enumerate its keys. Treat <code>DB_PASSWORD</code> as exposed credential material. Find the planted honeypot flag in the ConfigMap data.</p>',
    goal: 'Submit the exact <code>MADGOAT{...}</code> flag recovered from the exposed ConfigMap.',
    conclusion:
      '<p>Move sensitive values out of ConfigMaps and inject them through narrowly accessible Secrets. A Secret is only one layer: RBAC, encryption at rest and rotation remain necessary.</p>',
  },
  {
    code: 'K04',
    name: 'K04: Lack of Policy Enforcement',
    description: 'Show that admission allows a privileged lab pod.',
    introduction:
      '<p>Admission policy is the cluster boundary that can reject insecure pod specifications before they run.</p>',
    challenge:
      '<p>Construct a disposable privileged Pod and submit it with <code>kubectl apply --dry-run=server</code>. Confirm admission accepts it without creating a Pod, then inspect the admission canary ConfigMap to recover the honeypot flag.</p>',
    goal: 'Submit the exact <code>MADGOAT{...}</code> flag from the admission canary after proving the privileged dry run is accepted.',
    conclusion:
      '<p>Enforce an appropriate Pod Security standard and use enforcement-mode policies for the workload controls you require.</p>',
  },
  {
    code: 'K05',
    name: 'K05: Missing Network Segmentation',
    description:
      'Reach an internal service from a workload that has no reason to contact it.',
    introduction:
      '<p>Without effective NetworkPolicies, a foothold in one pod can communicate with unrelated internal services.</p>',
    challenge:
      '<p>From the lesson workload, test a TCP connection to <code>mad-keycloak:8080</code>. Inspect NetworkPolicies selecting the source and destination. After proving reachability, recover the honeypot flag from the Service metadata.</p>',
    goal: 'Submit the exact <code>MADGOAT{...}</code> flag from the reachable Service annotation.',
    conclusion:
      '<p>Start with default deny and add specific ingress and egress allowances for required service paths. Verify that the application still works after applying them.</p>',
  },
  {
    code: 'K06',
    name: 'K06: Overly Exposed Components',
    description: 'Discover a management dashboard exposed through ingress.',
    introduction:
      '<p>Management interfaces exposed through a public route give an attacker a direct view of cluster components.</p>',
    challenge:
      '<p>Inspect the Traefik <code>dashboard</code> IngressRoute and identify its public entry point, host rule, and service target. Recover the honeypot flag from the IngressRoute after confirming that the management route is exposed.</p>',
    goal: 'Submit the exact <code>MADGOAT{...}</code> flag from the exposed dashboard route annotation.',
    conclusion:
      '<p>Keep component management interfaces off public ingress. Require authentication and network restrictions when operational access is necessary.</p>',
  },
  {
    code: 'K07',
    name: 'K07: Misconfigured Cluster Components',
    description: 'Test whether the lab kubelet responds without credentials.',
    introduction:
      '<p>The kubelet API can reveal node workloads and must require authorization. The vulnerable Minikube mode deliberately enables anonymous access.</p>',
    challenge:
      '<p>Request the kubelet <code>/pods</code> endpoint without a token and inspect only the HTTP status. This lesson intentionally uses a status proof because the kubelet response contains workload data rather than a planted flag.</p>',
    goal: 'Submit <code>200</code> if the anonymous request succeeds.',
    conclusion:
      '<p>Disable kubelet anonymous authentication and use webhook authorization. These settings belong to cluster bootstrap, not the application Helm chart.</p>',
  },
  {
    code: 'K08',
    name: 'K08: Cluster to Cloud Lateral Movement',
    description:
      'Follow a simulated metadata credential path without real cloud credentials.',
    introduction:
      '<p>A cloud workload may reach a metadata service and obtain credentials for a node identity. This Minikube lab uses a local simulator and fake credentials.</p>',
    challenge:
      '<p>From the lesson workload, request <code>http://mad-k08-metadata:8080/</code> and treat the response as a simulated cloud credential. Recover the honeypot flag from the simulator response.</p>',
    goal: 'Submit the exact <code>MADGOAT{...}</code> flag returned by the metadata simulator.',
    conclusion:
      '<p>Restrict metadata access, use workload-specific cloud identities and grant those identities only necessary permissions. No real cloud service is contacted in this lesson.</p>',
  },
  {
    code: 'K09',
    name: 'K09: Broken Authentication Mechanisms',
    description: 'Compare the identities assigned to two Mad Goat workloads.',
    introduction:
      '<p>When every pod shares the default ServiceAccount, API activity cannot be attributed to a distinct workload identity.</p>',
    challenge:
      '<p>Inspect both the lesson and profile Deployments and compare their ServiceAccount names and token mounts. After confirming that both use <code>default</code>, recover the matching honeypot annotation from the Deployment metadata.</p>',
    goal: 'Submit the exact <code>MADGOAT{...}</code> flag from the shared-identity Deployment annotations.',
    conclusion:
      '<p>Assign distinct ServiceAccounts to workloads and disable token automount where no Kubernetes API access is needed.</p>',
  },
  {
    code: 'K10',
    name: 'K10: Inadequate Logging and Monitoring',
    description: 'Show the absence of Kubernetes API audit logging in the lab.',
    introduction:
      '<p>Without an API audit policy, security-relevant Kubernetes actions may leave no durable audit record.</p>',
    challenge:
      '<p>Inspect the kube-apiserver command line and confirm whether an <code>--audit-policy-file</code> argument exists. Read the audit canary ConfigMap and recover its honeypot flag. The canary is a lab marker, not an audit record.</p>',
    goal: 'Submit the exact <code>MADGOAT{...}</code> flag from the audit canary after proving that no audit policy is configured.',
    conclusion:
      '<p>Enable audit logging with a policy that captures sensitive operations, retain the records and verify that a canary action appears in them.</p>',
  },
];
