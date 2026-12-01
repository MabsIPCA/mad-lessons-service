export interface StandardReference {
  /** Stable identifier, for example "K01" or "5.2.1". */
  id: string;
  title: string;
  url: string;
}

export interface KubernetesLessonIntent {
  /** What the learner should be able to explain or demonstrate. */
  objective: string;
  /** The weakness the lesson simulates, in one or two sentences. */
  threat: string;
  /** What to look for in the cluster that shows the weakness is present. */
  signal: string;
  /** Equivalent safe configuration, stated as a goal. */
  expectedControl: string;
  owasp: StandardReference;
  cis: StandardReference[];
}

const OWASP_BASE = 'https://kubernetes-top10.owasp.org/2025/en/src';
const CIS_BENCHMARK = 'https://www.cisecurity.org/benchmark/kubernetes';

function owasp(id: string, title: string, slug: string): StandardReference {
  return { id, title, url: `${OWASP_BASE}/${slug}` };
}

function cis(id: string, title: string): StandardReference {
  return { id, title, url: CIS_BENCHMARK };
}

/**
 * Intent for each active Kubernetes lesson. OWASP codes follow the OWASP
 * Kubernetes Top Ten 2025 numbering. CIS section numbers refer to the
 * Kubernetes Benchmark Section 5 (Policies) and must be checked against the
 * benchmark version the course cites before publication.
 */
export const kubernetesLessonIntents: Readonly<
  Record<string, KubernetesLessonIntent>
> = {
  K01: {
    objective:
      'Explain how a privileged, root container turns an application compromise into control of the container execution boundary.',
    threat:
      'A Log4Shell lookup gives code execution in the unsafe service. Because the pod runs privileged as root, that code inherits host-level capabilities.',
    signal:
      'securityContext.privileged is true, the process runs as UID 0, and the effective capability set is broad.',
    expectedControl:
      'Run as a non-root UID, set privileged to false, disable privilege escalation, drop capabilities, and use a read-only root filesystem with a writable volume for the cache.',
    owasp: owasp(
      'K01',
      'Insecure Workload Configurations',
      'K01-Insecure-Workload-Configurations',
    ),
    cis: [
      cis('5.2.1', 'Minimize the admission of privileged containers'),
      cis('5.2.6', 'Minimize the admission of root containers'),
    ],
  },
  K02: {
    objective:
      'Show that a workload identity can read a Secret it should not need, and explain why the grant is excessive.',
    threat:
      'The workload identity is bound to a Role that allows reading Secrets beyond the reporting need, so a compromised pod can read them through the API.',
    signal:
      'The ServiceAccount token authorizes a GET on the proof Secret, and the RoleBinding grants the rule to a workload that does not need it.',
    expectedControl:
      'Bind each workload to a dedicated ServiceAccount with only the verbs and resource names it requires, and remove broad Secret access from shared identities.',
    owasp: owasp(
      'K02',
      'Overly Permissive Authorization Configurations',
      'K02-Overly-Permissive-Authorization-Configurations',
    ),
    cis: [
      cis('5.1.2', 'Minimize access to secrets'),
      cis(
        '5.1.6',
        'Ensure that Service Account Tokens are only mounted where necessary',
      ),
    ],
  },
  K03: {
    objective:
      'Identify credential material stored in a ConfigMap and explain why it needs different handling from ordinary settings.',
    threat:
      'A database password sits in a ConfigMap next to ordinary settings. ConfigMaps are readable by anyone who can read the namespace, and their values are not encrypted at rest by default.',
    signal:
      'The env-lesson ConfigMap contains a DB_PASSWORD key in data, and any identity with ConfigMap read access can retrieve it.',
    expectedControl:
      'Move credentials into Secrets or an external secret store, restrict read access through RBAC, rotate the exposed value, and confirm that rendered configuration holds no credential keys.',
    owasp: owasp(
      'K03',
      'Secrets Management Failures',
      'K03-Secrets-Management-Failures',
    ),
    cis: [
      cis(
        '5.4.1',
        'Prefer using Secrets as files over Secrets as environment variables',
      ),
      cis('5.4.2', 'Consider external secret storage'),
    ],
  },
  K04: {
    objective:
      'Explain why a report-only policy recorded a violation but still admitted a release, and predict what enforcement will block.',
    threat:
      'Admission policy runs in audit mode, so a privileged Pod is accepted. A temporary exception can also outlive the decision it was granted for.',
    signal:
      'A server-side dry run of a privileged Pod succeeds, and the policy engine reports violations without denying the request.',
    expectedControl:
      'Enforce the policy in deny mode, scope exceptions to a named workload with an expiry, and reject privileged specifications at admission.',
    owasp: owasp(
      'K04',
      'Lack of Cluster Level Policy Enforcement',
      'K04-Lack-of-Cluster-Level-Policy-Enforcement',
    ),
    cis: [cis('5.2.1', 'Minimize the admission of privileged containers')],
  },
  K05: {
    objective:
      'Check whether a compromised workload can reach a service it has no business contacting, and map that path to the NetworkPolicy that should block it.',
    threat:
      'Without a default-deny policy, the lessons workload can open connections to the identity service even though it never needs it.',
    signal:
      'getent resolves mad-keycloak and a request to its OpenID configuration returns HTTP 200 from the lessons pod.',
    expectedControl:
      'Apply a default-deny NetworkPolicy in each namespace and allow only the ingress and egress flows each workload requires.',
    owasp: owasp(
      'K05',
      'Missing Network Segmentation Controls',
      'K05-Missing-Network-Segmentation-Controls',
    ),
    cis: [
      cis('5.3.1', 'Ensure that the CNI in use supports Network Policies'),
      cis('5.3.2', 'Ensure that all Namespaces have Network Policies defined'),
    ],
  },
  K06: {
    objective:
      'Decide which route is public and which is operator-only, and show how a route can expose a management interface to the public listener.',
    threat:
      'The Traefik dashboard is attached to the public web entry point with no route middleware, so anyone who reaches the listener can request it.',
    signal:
      'The dashboard IngressRoute lists a public entry point, targets the internal dashboard backend, and has no middleware.',
    expectedControl:
      'Serve management interfaces only on a private entry point, require authentication middleware on any operator route, and keep the public listener limited to application routes.',
    owasp: owasp(
      'K06',
      'Overly Exposed Kubernetes Components',
      'K06-Overly-Exposed-Kubernetes-Components',
    ),
    cis: [
      cis('5.3.2', 'Ensure that all Namespaces have Network Policies defined'),
    ],
  },
  K09: {
    objective:
      'Show that two unrelated workloads share one identity and explain why that makes API activity hard to attribute.',
    threat:
      'Both the lesson and profile workloads run as the namespace default ServiceAccount, so their API calls look identical in audit records.',
    signal:
      'Neither Deployment sets serviceAccountName, and the mounted token belongs to the default ServiceAccount.',
    expectedControl:
      'Give each workload a dedicated ServiceAccount, disable token automount where the API is not used, and confirm that audit entries name the expected identity.',
    owasp: owasp(
      'K09',
      'Broken Authentication Mechanisms',
      'K09-Broken-Authentication-Mechanisms',
    ),
    cis: [
      cis(
        '5.1.5',
        'Ensure that default service accounts are not actively used',
      ),
      cis(
        '5.1.6',
        'Ensure that Service Account Tokens are only mounted where necessary',
      ),
    ],
  },
};
