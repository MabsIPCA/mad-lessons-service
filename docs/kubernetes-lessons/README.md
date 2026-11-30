# Kubernetes lesson walkthroughs

Each lesson is a live exploit exercise. Use the exploration endpoint to confirm the observed weakness, then perform the exploit against the lab cluster and recover the honeypot from the artifact named in the lesson. Submit the recovered `MADGOAT{...}` value through the assessment answer field.

The exploration endpoint intentionally returns observations without flags. This prevents a reconnaissance request from becoming the solution. The answer verifier repeats the live vulnerability check before awarding progress.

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