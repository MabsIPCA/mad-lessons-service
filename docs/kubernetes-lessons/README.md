# Kubernetes lesson walkthroughs

Each lesson opens with a scenario, a Kubernetes concept diagram, and a diagram of the corresponding MAD Goat resources. Completion requires the flag recovered from the running Kubernetes lab. The defensive review supplies feedback on the case questions and does not award completion.

Use the [assessment verification steps](#verify-the-live-flag-assessments) to check the grading and saved progress.

The Minikube curriculum skips K07 and K10 because their checks depended on kubelet and API server configuration. It also skips K08, which used a local simulation of cloud identity. The remaining lessons keep their original codes.

All active lessons require an interactive Kubernetes deployment. The API rejects answer pairs, defensive-review output, and flags submitted while the live lab is unavailable.

If you're new to `kubectl`, start with `kubectl get deployments`. To read an object's manifest, add its name and `-o yaml`, as in `kubectl get deployment lesson -o yaml`. Use the indentation to follow the sections named in the walkthrough. **Explore** is also available for live lab checks from the assessment screen.

The exploration endpoint returns observations without flags. Recover the flag from the lab resource named in each walkthrough. The answer verifier repeats the corresponding live condition before awarding progress.

## Platform compatibility

These lessons work on **Linux, macOS, and Windows (WSL 2)**. All tools use standard POSIX utilities available on all platforms:

| Tool | macOS | Linux | Windows (WSL 2) |
| --- | --- | --- | --- |
| `kubectl` | Homebrew | package manager | WSL 2 |
| `curl` | Homebrew or system | system | WSL 2 |
| `bash` / `sh` | system (5.1+) | system | WSL 2 |
| `cat`, `ls`, `grep` | system | system | WSL 2 |
| `base64` | system | system | WSL 2 |
| `jq` (optional) | Homebrew | package manager | WSL 2 |
| `getent` | system | system | WSL 2 |
| `nc` (netcat) | BSD version: `nc -l 4444` | GNU version: `nc -lvnp 4444` | WSL 2: GNU version |

**Key point:** Once you're inside a Kubernetes pod (via Log4Shell or kubectl exec), all exploitation commands (`id`, `cat /proc/modules`, etc.) are **identical across all platforms** because the pod runs Linux.

For platform-specific setup instructions, see the "Platform notes" section in each lesson.

Sign in with an `app-user` account and send the resulting bearer token to `POST /kubernetes-lessons/labs/:code/explore` on the lessons API. For a local Helm deployment, the API base URL is `http://madgoat.tech/api/lessons`. For example:

```bash
curl -sS -X POST "$LESSONS_BASE_URL/kubernetes-lessons/labs/K01/explore" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"action":"inspect-workload","target":"mad4shell-unsafe"}'
```

Use the request body for the selected lesson:

| Lesson | Request body |
| --- | --- |
| K01 | `{"action":"inspect-workload","target":"mad4shell-unsafe"}` |
| K02 | `{"action":"read-secret","target":"mad-k02-proof"}` |
| K03 | `{"action":"read-config-map","target":"env-lesson"}` |
| K04 | `{"action":"read-admission-canary","target":"mad-k04-admission-canary"}` |
| K05 | `{"action":"probe-service","target":"mad-keycloak:8080"}` |
| K06 | `{"action":"inspect-ingress-route","target":"dashboard"}` |
| K09 | `{"action":"inspect-workload-identities"}` |

## Live flag recovery

| Lesson | Recovery path | Flag |
| --- | --- | --- |
| [K01](K01.md) | Use the Log4Shell exercise to reach the unsafe pod, then inspect the `mad4shell-unsafe` Deployment metadata through the pod's mounted ServiceAccount. | `MADGOAT{K01_PRIVILEGED_WORKLOAD}` |
| [K02](K02.md) | From the same pod, use its mounted ServiceAccount token to read the `mad-k02-proof` Secret and decode `data.marker`. | `MADGOAT{K02_OVERPERMISSIVE_RBAC}` |
| [K03](K03.md) | From the same pod, read the `env-lesson` ConfigMap through the Kubernetes API and locate `MADGOAT_K03_FLAG`. | `MADGOAT{K03_CONFIGMAP_SECRET}` |
| [K04](K04.md) | Run the server-side privileged-Pod dry run, then read the `mad-k04-admission-canary` ConfigMap through the mounted ServiceAccount. | `MADGOAT{K04_ADMISSION_ALLOWED}` |
| [K05](K05.md) | Confirm reachability to `mad-keycloak:8080`, then read the `mad-keycloak` Service metadata and locate annotation `io.mad.flag/k05`. | `MADGOAT{K05_LATERAL_REACHABILITY}` |
| [K06](K06.md) | Confirm the dashboard route is exposed, then read the `dashboard` IngressRoute metadata and locate annotation `io.mad.flag/k06`. | `MADGOAT{K06_EXPOSED_DASHBOARD}` |
| [K09](K09.md) | Compare `lesson` and `profile` Deployments with the mounted token and locate their matching `io.mad.flag/k09` annotations. | `MADGOAT{K09_SHARED_IDENTITY}` |

Use the mounted ServiceAccount token and CA certificate from the K02 walkthrough for the Kubernetes API requests. Submit exactly one recovered flag to the lesson challenge. The validator accepts it only while the matching vulnerable resource remains present.

### Shared recovery setup

1. A vulnerability such as Log4Shell can provide a shell in the unsafe pod. For the exercises that use that pod, connect directly from your lab terminal with `kubectl exec -it deployment/mad4shell-unsafe -- bash`. This requires Kubernetes exec access. Run the following in that shell before using its mounted ServiceAccount.

   ```bash
   TOKEN=$(cat /var/run/secrets/kubernetes.io/serviceaccount/token)
   CA=/var/run/secrets/kubernetes.io/serviceaccount/ca.crt
   API=https://kubernetes.default.svc
   ```

2. Read a resource with the workload's identity. This example reads the K01 Deployment.

   ```bash
   curl -sS --cacert "$CA" \
     -H "Authorization: Bearer $TOKEN" \
     "$API/apis/apps/v1/namespaces/default/deployments/mad4shell-unsafe"
   ```

3. If `jq` is installed in the lab shell, append `| jq -r '…'` using the filter in the lesson walkthrough. Otherwise copy the requested value from the JSON response. Do not edit resources or use write methods.

4. Paste the complete `MADGOAT{…}` value as the only answer in the lesson challenge. The validator returns `{"isCorrect":true}` only while the corresponding lab condition remains present.

## Verify the live-flag assessments

### Check the grading locally

From the lessons service checkout, install the locked dependencies and run the assessment HTTP integration suite.

```bash
yarn install --frozen-lockfile
yarn test:e2e --runInBand test/kubernetes-defensive-review.e2e-spec.ts
```

For each active lesson, the suite verifies that answer pairs and defensive-review output cannot complete an assessment. It then verifies that the corresponding live flag completes the assessment only while the intended vulnerable resource is present. Retired lessons cannot earn completion.

Use the evidence and expected decisions below to review changes to the questions or answer key.

| Lesson | Question 1 | Question 2 |
| --- | --- | --- |
| [K01](K01.md) | **B**. The restricted candidate disables escalation and keeps a dedicated writable cache. | **C**. A normal request can write to the cache and a root-filesystem write fails. |
| [K02](K02.md) | **A**. The reporting workload requires a read of one named object in its namespace. | **B**. The scoped read still works, unrelated reads are denied, and the background workload needs no API token. |
| [K03](K03.md) | **C**. With overlapping credentials, switch and verify both replicas before revoking the old credential. | **A**. Both replicas use the replacement successfully and an authorized check confirms revocation. |
| [K04](K04.md) | **A**. The report-only policy records the registry finding and admission allows the release at 09:00 UTC. | **B**. At 13:00 UTC the exception has expired and enforcement denies reporting while allowing compliant billing. |
| [K05](K05.md) | **A**. Allow database traffic and DNS and deny the unrelated identity-service flow. | **B**. Recheck policy selection at both ends and test both allowed and denied flows after relabeling. |
| [K06](K06.md) | **C**. Serve the dashboard on the operator route with operator access enforced. | **A**. The public app works, an authorized operator can reach the dashboard, and a public request is denied. |
| [K09](K09.md) | **C**. A template that could not be retrieved leaves the identity unknown. | **A**. Confirm effective identities, audit attribution, and token use only where needed. |

### Check a deployment through the lessons API

1. Sign in with a fresh test learner holding the `app-user` role. Set `LESSONS_BASE_URL` and `ACCESS_TOKEN` as in the [defensive review steps](#use-the-service-api-for-a-defensive-review). Record the learner's Keycloak subject ID for the progress requests.
2. Call `GET /categories?name=kubernetes` and `GET /categories/{categoryId}/lessons`. Confirm the list contains K01 through K06 and K09. For each lesson, call `GET /lessons/{lessonId}/assessments` and record the `type: 2` assessment ID. Expect the introduction, challenge, and conclusion in that order (`1`, `2`, `10`).
3. Confirm that the challenge and `GET /kubernetes-lessons/labs/{code}/defensive-review` show the same case evidence. Check both decision questions and their three choices in the defensive-review response. The expected decisions in the table above are review feedback only.
4. Submit a decision pair to `POST /assessments/{assessmentId}/answers/validation`. For K01, use `{"answers":["b,c"]}`. Expect HTTP 201 and `{"isCorrect":false}`. Submit the same pair as `{"answers":["b","c"]}` to `POST /kubernetes-lessons/labs/K01/defensive-review/verify`. Expect HTTP 200 with feedback and no flag.
5. Check `GET /assessment-progress/user/{subjectId}/assessment/{assessmentId}` and `GET /lesson-progress/user/{subjectId}/lesson/{lessonId}`. For the fresh learner, each response should still have no completion record.
6. Recover the live flag using the lesson-specific path in [Live flag recovery](#live-flag-recovery). Submit it as one answer. For K01, use `{"answers":["MADGOAT{K01_PRIVILEGED_WORKLOAD}"]}`. Expect HTTP 201 and `{"isCorrect":true}`. Repeat the two progress requests and confirm both report `status: 2`.
7. Repeat steps 3–6 for each active lesson using its own live resource and flag.
8. Confirm K07, K08, and K10 return HTTP 404 from `GET /kubernetes-lessons/labs/{code}/defensive-review`.

These steps cover recorded review feedback, live flag verification, and persisted completion.

## Lesson images

The editable [Mermaid sources](diagrams) have a concept and a MAD Goat deployment diagram for each active lesson. The deployment diagrams describe the Minikube training configuration. K04 also identifies its recorded policy case.

The [SVG exports and lesson card images](../../Assets/images/kubernetes) are served from the configured object store under `images/kubernetes/`.

## Defensive follow-ups

Each walkthrough includes a follow-up that uses redacted observations and reviewed configurations. Use the four steps to compare designs, choose a remediation, and write acceptance checks for permitted and denied behavior. Record your reasoning separately from the answer field.

| Lesson | Walkthrough focus |
| --- | --- |
| [K01](K01.md) | Compare workload security settings while preserving required writes. |
| [K02](K02.md) | Build a permission matrix for two workload identities. |
| [K03](K03.md) | Rotate an exposed credential and verify that the application still works. |
| [K04](K04.md) | Interpret registry policy decisions before and after an exception expires. |
| [K05](K05.md) | Check permitted and denied network flows after a label change. |
| [K06](K06.md) | Trace public and operator routes through distinct trust boundaries. |
| [K09](K09.md) | Distinguish shared, dedicated, and unobserved identities. |

### Use the service API for a defensive review

1. Sign in as an `app-user` and use the lessons API base URL for your deployment.
2. Select a lesson code from the table. For example, request the workload-hardening review for K01.

   ```bash
   curl -fsS -H "Authorization: Bearer $ACCESS_TOKEN" \
     "$LESSONS_BASE_URL/kubernetes-lessons/labs/K01/defensive-review"
   ```

3. Read the `prompt` and the labeled `evidence` entries. The API reports `evidenceKind` as `fixture` for these example observations. The same examples are available in Kubernetes and read-only deployments.
4. Work through the four `steps` in order. Record your decision and its acceptance checks in your notes.
5. Submit one choice ID per question, in question order. This example uses the K01 answers. Use the [answer key](#answer-key) for the other lessons.

   ```bash
   curl -fsS -X POST -H "Authorization: Bearer $ACCESS_TOKEN" \
     -H "Content-Type: application/json" -d '{"answers":["b","c"]}' \
     "$LESSONS_BASE_URL/kubernetes-lessons/labs/K01/defensive-review/verify"
   ```

6. Read `isCorrect` for the overall result and `results` for each question's one-based number and explanation. Incorrect selections return HTTP 200 with feedback. Missing or invalid selections return HTTP 400. The route never returns a completion flag.

See the [deployment-specific flag design](deployment-flags.md) for a proposed API-only workflow with evidence and flags tied to a running lab instance.
