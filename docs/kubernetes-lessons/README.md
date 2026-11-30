# Kubernetes lesson walkthroughs

Each lesson is a live cluster exercise. Use the exploration endpoint to confirm the observed weakness, then investigate the lab cluster and recover the honeypot from the artifact named in the lesson. Submit the recovered `MADGOAT{...}` value through the assessment answer field. K07 uses the HTTP status `200` instead of a flag.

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

See [K01](K01.md) through [K10](K10.md) for the individual procedure.

## API/UI Integration

All lessons can be explored and exploited through the following API endpoints:

- **Base URL**: `http://madgoat.tech/api/lesson/{lesson-code}/explore`
- **Method**: `POST`
- **Content-Type**: `application/json`

Each lesson has a specific action and target that can be used to retrieve information about the vulnerability and discover the honeypot flag. The API endpoints provide an alternative to command-line tools for exploring vulnerabilities.

### Example API Usage
```bash
curl -X POST http://madgoat.tech/api/lesson/k01/explore \
  -H "Content-Type: application/json" \
  -d '{"action":"check-workload","target":"k01-privileged"}'
```

This provides a consistent interface for learners to explore vulnerabilities through both API and CLI methods.