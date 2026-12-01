# Kubernetes lesson walkthroughs

Each lesson offers a live cluster exercise and an [API-only challenge](#use-the-service-api-for-a-defensive-review). In the live exercise, recover the honeypot from the named artifact and submit the recovered `MADGOAT{...}` value through the assessment answer field. The K07 live exercise uses HTTP status `200` as its answer.

The exploration endpoint intentionally returns observations without flags. This prevents a reconnaissance request from becoming the solution. The answer verifier repeats the live vulnerability check before awarding progress.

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
| K04 | `{"action":"dry-run-privileged-pod"}` |
| K05 | `{"action":"probe-service","target":"mad-keycloak:8080"}` |
| K06 | `{"action":"inspect-ingress-route","target":"dashboard"}` |
| K07 | `{"action":"probe-kubelet"}` |
| K08 | `{"action":"request-metadata","target":"mad-k08-metadata:8080"}` |
| K09 | `{"action":"inspect-workload-identities"}` |
| K10 | `{"action":"inspect-api-server-audit"}` |

| Lesson | Exploit result | Honeypot location |
| --- | --- | --- |
| K01 | Privileged workload | `mad4shell-unsafe` Deployment annotation |
| K02 | Workload identity reads a Secret | `mad-k02-proof` Secret marker |
| K03 | Credential exposed in a ConfigMap | `env-lesson` ConfigMap data |
| K04 | Privileged dry-run admitted | `mad-k04-admission-canary` ConfigMap |
| K05 | Lesson workload reaches Keycloak | `mad-keycloak` Service annotation |
| K06 | Dashboard route exposed | `dashboard` IngressRoute annotation |
| K07 | Anonymous kubelet request succeeds | HTTP status `200`, no honeypot |
| K08 | Metadata simulator reachable | Simulator response body |
| K09 | Lesson and profile share `default` | Deployment annotations |
| K10 | API server has no audit policy | `mad-k10-audit-canary` ConfigMap |

## Defensive follow-ups

Each walkthrough includes a follow-up that uses redacted observations and reviewed configurations. Use the four steps to compare designs, choose a remediation, and write acceptance checks for permitted and denied behavior. Record your reasoning separately from the answer field.

| Lesson | Walkthrough focus |
| --- | --- |
| [K01](K01.md) | Compare workload security settings while preserving required writes. |
| [K02](K02.md) | Build a permission matrix for two workload identities. |
| [K03](K03.md) | Rotate an exposed credential and verify that the application still works. |
| [K04](K04.md) | Plan an admission-policy rollout with an expiring exception. |
| [K05](K05.md) | Check permitted and denied network flows after a label change. |
| [K06](K06.md) | Trace public and operator routes through distinct trust boundaries. |
| [K07](K07.md) | Classify access decisions and compare configuration across node pools. |
| [K08](K08.md) | Review a fictional workload identity migration and its acceptance checks. |
| [K09](K09.md) | Distinguish shared, dedicated, and unobserved identities. |
| [K10](K10.md) | Verify audit coverage, delivery, and retention. |

### Use the service API for a defensive review

1. Sign in as an `app-user` and use the lessons API base URL for your deployment.
2. Select a lesson code from the table. For example, request the workload-hardening review for K01.

   ```bash
   curl -fsS -H "Authorization: Bearer $ACCESS_TOKEN" \
     "$LESSONS_BASE_URL/kubernetes-lessons/labs/K01/defensive-review"
   ```

3. Read the `prompt` and the labeled `evidence` entries. The API reports `evidenceKind` as `fixture` for these example observations. The same examples are available in Kubernetes and read-only deployments.
4. Work through the four `steps` in order. Record your decision and its acceptance checks in your notes.
5. Select one choice ID for each item in `questions`. Submit the IDs in question order, replacing the example values below with your selections.

   ```bash
   curl -fsS -X POST -H "Authorization: Bearer $ACCESS_TOKEN" \
     -H "Content-Type: application/json" -d '{"answers":["a","a"]}' \
     "$LESSONS_BASE_URL/kubernetes-lessons/labs/K01/defensive-review/verify"
   ```

6. Read `isCorrect` for the overall result and `results` for each question's one-based number and explanation. Incorrect selections return HTTP 200 with feedback. Missing or invalid selections return HTTP 400. When all selections are correct, the response also includes a personal `flag` with the format `MADGOAT{API_...}`. This applies to every lesson, including K07.
7. Find the lesson and its challenge assessment using the catalog API. Start with `GET /categories?name=kubernetes`, then use the returned category ID with `GET /categories/{categoryId}/lessons`. Match the lesson by its code. Use `GET /lessons/{lessonId}/assessments` and take the ID of the assessment whose `type` is `2`.
8. Copy the full flag into `API_FLAG`, set `ASSESSMENT_ID` to that challenge assessment ID, and submit it using the same login.

   ```bash
   curl -fsS -X POST -H "Authorization: Bearer $ACCESS_TOKEN" \
     -H "Content-Type: application/json" \
     --data "{\"answers\":[\"$API_FLAG\"]}" \
     "$LESSONS_BASE_URL/assessments/$ASSESSMENT_ID/answers/validation"
   ```

   A response with `isCorrect: true` confirms the flag and records lesson completion. The API flag is earned from the simulated review and works without kubeconfig, including in deployments where live Kubernetes exercises are disabled.

Operators must configure the same randomly generated `KUBERNETES_API_FLAG_SECRET` on all lesson API replicas. Use at least 32 bytes and keep it in the server's secret configuration. Rotating this key invalidates previously issued API flags, which learners can earn again.

See the [deployment-specific flag design](deployment-flags.md) for a proposed API-only workflow with evidence and flags tied to a running lab instance.
