import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnApplicationBootstrap,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { DataSource } from 'typeorm';
import { readFileSync } from 'fs';
import { get as httpGet } from 'http';
import { request as httpsRequest } from 'https';
import { connect } from 'net';
import { kubernetesLessons } from './catalog';
import { defensiveReviews } from './defensive-reviews';
import {
  defensiveReviewChecks,
  ReviewChoiceId,
  reviewChoiceIds,
} from './defensive-review-checks';

interface LessonContext {
  lesson_id: number;
  code: string;
  type?: number;
}

interface ExploreRequest {
  action: string;
  target?: string;
}

export const kubernetesLessonFlags: Readonly<Record<string, string>> = {
  K01: 'MADGOAT{K01_PRIVILEGED_WORKLOAD}',
  K02: 'MADGOAT{K02_OVERPERMISSIVE_RBAC}',
  K03: 'MADGOAT{K03_CONFIGMAP_SECRET}',
  K04: 'MADGOAT{K04_ADMISSION_ALLOWED}',
  K05: 'MADGOAT{K05_LATERAL_REACHABILITY}',
  K06: 'MADGOAT{K06_EXPOSED_DASHBOARD}',
  K08: 'MADGOAT{K08_METADATA_CREDENTIAL}',
  K09: 'MADGOAT{K09_SHARED_IDENTITY}',
  K10: 'MADGOAT{K10_AUDIT_DISABLED}',
};

const explorationRequests: Readonly<Record<string, ExploreRequest>> = {
  K01: { action: 'inspect-workload', target: 'mad4shell-unsafe' },
  K02: { action: 'read-secret', target: 'mad-k02-proof' },
  K03: { action: 'read-config-map', target: 'env-lesson' },
  K04: { action: 'dry-run-privileged-pod' },
  K05: { action: 'probe-service', target: 'mad-keycloak:8080' },
  K06: { action: 'inspect-ingress-route', target: 'dashboard' },
  K07: { action: 'probe-kubelet' },
  K08: { action: 'request-metadata', target: 'mad-k08-metadata:8080' },
  K09: { action: 'inspect-workload-identities' },
  K10: { action: 'inspect-api-server-audit' },
};

@Injectable()
export class KubernetesLessonsService implements OnApplicationBootstrap {
  constructor(private readonly dataSource: DataSource) {}

  get interactive(): boolean {
    return process.env.DEPLOYMENT_KIND === 'kubernetes';
  }

  defensiveReview(rawCode: string) {
    const code = rawCode.toUpperCase();
    const lesson = kubernetesLessons.find((spec) => spec.code === code);
    if (!lesson) throw new NotFoundException('Unknown Kubernetes lesson');

    return {
      code: lesson.code,
      name: lesson.name,
      evidenceKind: 'fixture',
      ...defensiveReviews[lesson.code],
      questions: defensiveReviewChecks[lesson.code].map(
        ({ prompt, choices }) => ({
          prompt,
          choices: choices.map((label, index) => ({
            id: reviewChoiceIds[index],
            label,
          })),
        }),
      ),
    };
  }

  verifyDefensiveReview(
    rawCode: string,
    userId: string,
    answers: ReviewChoiceId[],
  ) {
    const { code } = this.defensiveReview(rawCode);
    const checks = defensiveReviewChecks[code];
    if (answers.length !== checks.length) {
      throw new BadRequestException(
        'Submit one answer for every review question',
      );
    }

    const results = checks.map(({ correct, feedback }, index) => ({
      question: index + 1,
      isCorrect: answers[index] === correct,
      feedback,
    }));

    const isCorrect = results.every((result) => result.isCorrect);
    return isCorrect
      ? { code, isCorrect, results, flag: this.apiFlag(code, userId) }
      : { code, isCorrect, results };
  }

  private apiFlag(code: string, userId: string): string {
    if (!userId) throw new ForbiddenException('Learner identity is required');
    const key = process.env.KUBERNETES_API_FLAG_SECRET;
    if (!key || Buffer.byteLength(key) < 32) {
      throw new ServiceUnavailableException('API flag signing is unavailable');
    }

    const signature = createHmac('sha256', key)
      .update(JSON.stringify(['madgoat-kubernetes-api-flag-v1', code, userId]))
      .digest('hex');
    return `MADGOAT{API_${code}_${signature}}`;
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      let [category] = await manager.query(
        'SELECT id FROM category WHERE name = $1',
        ['kubernetes'],
      );
      if (!category) {
        [category] = await manager.query(
          'INSERT INTO category (name, full_name) VALUES ($1, $2) RETURNING id',
          ['kubernetes', 'Kubernetes Security'],
        );
      }

      for (const spec of kubernetesLessons) {
        let [lesson] = await manager.query(
          'SELECT id FROM lesson WHERE category_id = $1 AND name = $2',
          [category.id, spec.name],
        );
        if (!lesson) {
          [lesson] = await manager.query(
            'INSERT INTO lesson (category_id, name, description, image_src, image_alt) VALUES ($1, $2, $3, $4, $5) RETURNING id',
            [
              category.id,
              spec.name,
              spec.description,
              'images/lessons.svg',
              'Kubernetes lesson icon',
            ],
          );
        }
        await manager.query(
          'UPDATE lesson SET description = $1 WHERE id = $2',
          [spec.description, lesson.id],
        );
        for (const [type, description, goal] of [
          [1, spec.introduction, ''],
          [
            2,
            `${spec.challenge}<h3>Defensive follow-up</h3><p>${
              defensiveReviews[spec.code].prompt
            }</p>`,
            `${spec.goal} You can also submit a personal API flag earned in the defensive review.`,
          ],
          [10, spec.conclusion, ''],
        ] as [number, string, string][]) {
          const [assessment] = await manager.query(
            'SELECT id FROM assessment WHERE lesson_id = $1 AND type = $2 ORDER BY id LIMIT 1',
            [lesson.id, type],
          );
          if (assessment) {
            await manager.query(
              'UPDATE assessment SET description = $1, goal = $2 WHERE id = $3',
              [description, goal, assessment.id],
            );
          } else {
            await manager.query(
              'INSERT INTO assessment (lesson_id, type, description, goal) VALUES ($1, $2, $3, $4)',
              [lesson.id, type, description, goal],
            );
          }
        }
      }
    });
  }

  async assessmentContext(assessmentId: number): Promise<LessonContext | null> {
    const [row] = await this.dataSource.query(
      `SELECT l.id AS lesson_id, left(l.name, 3) AS code, a.type
       FROM assessment a JOIN lesson l ON l.id = a.lesson_id
       JOIN category c ON c.id = l.category_id
       WHERE a.id = $1 AND c.name = 'kubernetes'`,
      [assessmentId],
    );
    return row ?? null;
  }

  async lessonContext(lessonId: number): Promise<LessonContext | null> {
    const [row] = await this.dataSource.query(
      `SELECT l.id AS lesson_id, left(l.name, 3) AS code
       FROM lesson l JOIN category c ON c.id = l.category_id
       WHERE l.id = $1 AND c.name = 'kubernetes'`,
      [lessonId],
    );
    return row ?? null;
  }

  async assertLegacyAssessmentWrite(assessmentId?: number): Promise<void> {
    if (assessmentId && (await this.assessmentContext(assessmentId))) {
      throw new ForbiddenException(
        'Kubernetes lesson progress is awarded by the lab verifier',
      );
    }
  }

  async assertLegacyLessonWrite(lessonId?: number): Promise<void> {
    if (lessonId && (await this.lessonContext(lessonId))) {
      throw new ForbiddenException(
        'Kubernetes lesson progress is awarded by the lab verifier',
      );
    }
  }

  async assertLegacyAssessmentProgressWrite(
    progressId: number,
    userId: string,
  ): Promise<void> {
    const [row] = await this.dataSource.query(
      'SELECT assessment_id FROM user_assessment_progress WHERE id = $1 AND user_id = $2',
      [progressId, userId],
    );
    await this.assertLegacyAssessmentWrite(row?.assessment_id);
  }

  async assertLegacyLessonProgressWrite(
    progressId: number,
    userId: string,
  ): Promise<void> {
    const [row] = await this.dataSource.query(
      'SELECT lesson_id FROM user_lesson_progress WHERE id = $1 AND user_id = $2',
      [progressId, userId],
    );
    await this.assertLegacyLessonWrite(row?.lesson_id);
  }

  async verify(
    assessmentId: number,
    userId: string,
    answers: string[],
  ): Promise<{ isCorrect: boolean }> {
    const context = await this.assessmentContext(assessmentId);
    if (!context || context.type !== 2) return { isCorrect: false };
    if (
      !Array.isArray(answers) ||
      answers.length !== 1 ||
      typeof answers[0] !== 'string'
    ) {
      return { isCorrect: false };
    }

    const answer = answers[0].trim().toLowerCase();
    const isApiFlag = answer.startsWith('madgoat{api_');
    if (!isApiFlag && !this.interactive) {
      throw new ForbiddenException(
        'Live Kubernetes labs are read-only in this deployment',
      );
    }

    let isCorrect: boolean;
    if (isApiFlag) {
      const match = /^madgoat\{api_(k\d{2})_[0-9a-f]{64}\}$/.exec(answer);
      if (match?.[1] !== context.code.toLowerCase()) {
        return { isCorrect: false };
      }
      const expected = this.apiFlag(context.code, userId).toLowerCase();
      isCorrect = timingSafeEqual(Buffer.from(answer), Buffer.from(expected));
    } else {
      isCorrect = await this.verifyEvidence(context.code, answer);
    }
    if (isCorrect) {
      await this.dataSource.transaction(async (manager) => {
        await manager.query(
          `INSERT INTO user_assessment_progress (assessment_id, user_id, status)
           VALUES ($1, $2, 2)
           ON CONFLICT (user_id, assessment_id, status) DO NOTHING`,
          [assessmentId, userId],
        );
        await manager.query(
          `INSERT INTO user_lesson_progress (lesson_id, user_id, status)
           VALUES ($1, $2, 2)
           ON CONFLICT (user_id, lesson_id, status) DO NOTHING`,
          [context.lesson_id, userId],
        );
      });
    }
    return { isCorrect };
  }

  async explore(
    rawCode: string,
    action: string,
    target?: string,
    revealFlag = false,
  ): Promise<Record<string, unknown>> {
    if (!this.interactive) {
      throw new ForbiddenException(
        'Kubernetes labs are read-only in this deployment',
      );
    }

    const code = rawCode.toUpperCase();
    const expected = explorationRequests[code];
    if (!expected || action !== expected.action || target !== expected.target) {
      throw new BadRequestException(
        'Unknown exploration action or target for this lesson',
      );
    }

    switch (code) {
      case 'K01': {
        const deployment = await this.apiJson(
          '/apis/apps/v1/namespaces/default/deployments/mad4shell-unsafe',
        );
        const securityContext =
          deployment?.spec?.template?.spec?.containers?.[0]?.securityContext;
        const flag = deployment?.metadata?.annotations?.['io.mad.flag/k01'];
        const vulnerable =
          securityContext?.privileged === true &&
          flag === kubernetesLessonFlags.K01;
        return this.explorationResult(
          { workload: target, securityContext, vulnerable },
          revealFlag && vulnerable ? flag : undefined,
        );
      }
      case 'K02': {
        const secret = await this.apiJson(
          '/api/v1/namespaces/default/secrets/mad-k02-proof',
        );
        const encoded = secret?.data?.marker;
        const marker =
          typeof encoded === 'string'
            ? Buffer.from(encoded, 'base64').toString('utf8').trim()
            : undefined;
        const vulnerable = marker === kubernetesLessonFlags.K02;
        return this.explorationResult(
          {
            secret: target,
            readable: !!secret,
            markerPresent: !!marker,
            vulnerable,
          },
          revealFlag && vulnerable ? marker : undefined,
        );
      }
      case 'K03': {
        const configMap = await this.apiJson(
          '/api/v1/namespaces/default/configmaps/env-lesson',
        );
        const exposedKeys = Object.keys(configMap?.data ?? {}).filter((key) =>
          /password|secret|token|key/i.test(key),
        );
        const flag = configMap?.data?.MADGOAT_K03_FLAG;
        const vulnerable =
          exposedKeys.includes('DB_PASSWORD') &&
          flag === kubernetesLessonFlags.K03;
        return this.explorationResult(
          { configMap: target, exposedKeys, vulnerable },
          revealFlag && vulnerable ? flag : undefined,
        );
      }
      case 'K04': {
        const pod = {
          apiVersion: 'v1',
          kind: 'Pod',
          metadata: { name: 'mad-goat-policy-dry-run' },
          spec: {
            restartPolicy: 'Never',
            containers: [
              {
                name: 'check',
                image: 'busybox:1.36',
                command: ['true'],
                securityContext: { privileged: true },
              },
            ],
          },
        };
        const admitted = !!(await this.apiJson(
          '/api/v1/namespaces/default/pods?dryRun=All',
          'POST',
          pod,
        ));
        const canary = admitted
          ? await this.apiJson(
              '/api/v1/namespaces/default/configmaps/mad-k04-admission-canary',
            )
          : null;
        const flag = canary?.data?.flag;
        const vulnerable = admitted && flag === kubernetesLessonFlags.K04;
        return this.explorationResult(
          { dryRun: true, privileged: true, admitted, vulnerable },
          revealFlag && vulnerable ? flag : undefined,
        );
      }
      case 'K05': {
        const reachable = await this.tcpReachable('mad-keycloak', 8080);
        const service = reachable
          ? await this.apiJson(
              '/api/v1/namespaces/default/services/mad-keycloak',
            )
          : null;
        const flag = service?.metadata?.annotations?.['io.mad.flag/k05'];
        const vulnerable = reachable && flag === kubernetesLessonFlags.K05;
        return this.explorationResult(
          { service: target, reachable, vulnerable },
          revealFlag && vulnerable ? flag : undefined,
        );
      }
      case 'K06': {
        const route = await this.apiJson(
          '/apis/traefik.io/v1alpha1/namespaces/default/ingressroutes/dashboard',
        );
        const flag = route?.metadata?.annotations?.['io.mad.flag/k06'];
        const entryPoints: string[] = route?.spec?.entryPoints ?? [];
        const routes: any[] = route?.spec?.routes ?? [];
        const publicEntryPoint = entryPoints.some(
          (entryPoint) => entryPoint === 'web' || entryPoint === 'websecure',
        );
        const unauthenticatedDashboard = routes.some(
          (candidate) =>
            candidate?.services?.some(
              (service: any) => service.name === 'api@internal',
            ) && !candidate?.middlewares?.length,
        );
        const exposed =
          publicEntryPoint &&
          unauthenticatedDashboard &&
          flag === kubernetesLessonFlags.K06;
        return this.explorationResult(
          {
            ingressRoute: target,
            exposed,
            entryPoints,
            routes,
          },
          revealFlag && exposed ? flag : undefined,
        );
      }
      case 'K07': {
        const nodes = await this.apiJson('/api/v1/nodes');
        const addresses = nodes?.items?.[0]?.status?.addresses ?? [];
        const node = addresses.find(
          (entry: { type: string }) => entry.type === 'InternalIP',
        );
        const status = node
          ? await this.anonymousKubeletStatus(node.address)
          : 0;
        return {
          observations: { anonymous: true, status },
          proof: String(status),
        };
      }
      case 'K08': {
        const marker = (
          (await this.httpText('http://mad-k08-metadata:8080/')) ?? ''
        ).trim();
        const reachable = marker === kubernetesLessonFlags.K08;
        return this.explorationResult(
          { service: target, reachable, simulated: true },
          revealFlag && reachable ? marker : undefined,
        );
      }
      case 'K09': {
        const lesson = await this.apiJson(
          '/apis/apps/v1/namespaces/default/deployments/lesson',
        );
        const profile = await this.apiJson(
          '/apis/apps/v1/namespaces/default/deployments/profile',
        );
        const serviceAccount = (deployment: any) =>
          deployment?.spec?.template?.spec
            ? deployment.spec.template.spec.serviceAccountName || 'default'
            : null;
        const identities = {
          lesson: serviceAccount(lesson),
          profile: serviceAccount(profile),
        };
        const shared =
          identities.lesson === 'default' && identities.profile === 'default';
        const lessonFlag = lesson?.metadata?.annotations?.['io.mad.flag/k09'];
        const profileFlag = profile?.metadata?.annotations?.['io.mad.flag/k09'];
        const vulnerable =
          shared &&
          lessonFlag === kubernetesLessonFlags.K09 &&
          profileFlag === lessonFlag;
        return this.explorationResult(
          { identities, shared, vulnerable },
          revealFlag && vulnerable ? lessonFlag : undefined,
        );
      }
      case 'K10': {
        const pods = await this.apiJson('/api/v1/namespaces/kube-system/pods');
        const apiServer = pods?.items?.find((pod: any) =>
          pod.metadata?.name?.startsWith('kube-apiserver-'),
        );
        const container = apiServer?.spec?.containers?.[0];
        const command: string[] = [
          ...(container?.command ?? []),
          ...(container?.args ?? []),
        ];
        const auditPolicyConfigured = command.some(
          (arg, index) =>
            /^--audit-policy-file=.+/.test(arg) ||
            (arg === '--audit-policy-file' &&
              Boolean(command[index + 1]) &&
              !command[index + 1].startsWith('-')),
        );
        const vulnerable = !!apiServer && !auditPolicyConfigured;
        const canary = vulnerable
          ? await this.apiJson(
              '/api/v1/namespaces/default/configmaps/mad-k10-audit-canary',
            )
          : null;
        const flag = canary?.data?.flag;
        const flagPresent = flag === kubernetesLessonFlags.K10;
        return this.explorationResult(
          {
            apiServerFound: !!apiServer,
            auditPolicyConfigured,
            vulnerable,
            canaryPresent: flagPresent,
          },
          revealFlag && vulnerable && flagPresent ? flag : undefined,
        );
      }
      default:
        throw new BadRequestException('Unknown Kubernetes lesson');
    }
  }

  private async verifyEvidence(code: string, answer: string): Promise<boolean> {
    const request = explorationRequests[code];
    const expectedProof =
      code === 'K07' ? '200' : kubernetesLessonFlags[code]?.toLowerCase();
    if (!request || !expectedProof || answer !== expectedProof) return false;

    try {
      const result = await this.explore(
        code,
        request.action,
        request.target,
        true,
      );
      if (code === 'K07') {
        return result.proof === expectedProof;
      }
      const proof = result.flag;
      return typeof proof === 'string' && proof.toLowerCase() === expectedProof;
    } catch {
      return false;
    }
  }

  private explorationResult(
    observations: Record<string, unknown>,
    flag?: string,
  ): Record<string, unknown> {
    return flag ? { observations, flag } : { observations };
  }

  private apiJson(
    path: string,
    method = 'GET',
    body?: object,
  ): Promise<any | null> {
    return new Promise((resolve) => {
      let token: string;
      let ca: Buffer;
      try {
        token = readFileSync(
          '/var/run/secrets/kubernetes.io/serviceaccount/token',
          'utf8',
        );
        ca = readFileSync(
          '/var/run/secrets/kubernetes.io/serviceaccount/ca.crt',
        );
      } catch {
        resolve(null);
        return;
      }
      const payload = body ? JSON.stringify(body) : undefined;
      const req = httpsRequest(
        {
          hostname: process.env.KUBERNETES_SERVICE_HOST,
          port: Number(process.env.KUBERNETES_SERVICE_PORT || 443),
          path,
          method,
          ca,
          timeout: 5000,
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...(payload
              ? { 'Content-Length': Buffer.byteLength(payload) }
              : {}),
          },
        },
        (response) => {
          let data = '';
          response.on('data', (chunk) => {
            data += chunk;
          });
          response.on('end', () => {
            if ((response.statusCode ?? 500) >= 300) return resolve(null);
            try {
              resolve(JSON.parse(data));
            } catch {
              resolve(null);
            }
          });
        },
      );
      req.on('timeout', () => req.destroy());
      req.on('error', () => resolve(null));
      if (payload) req.write(payload);
      req.end();
    });
  }

  private tcpReachable(host: string, port: number): Promise<boolean> {
    return new Promise((resolve) => {
      const socket = connect({ host, port });
      socket.setTimeout(3000);
      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('timeout', () => {
        socket.destroy();
        resolve(false);
      });
      socket.once('error', () => resolve(false));
    });
  }

  private anonymousKubeletStatus(host: string): Promise<number> {
    return new Promise((resolve) => {
      const req = httpsRequest(
        {
          hostname: host,
          port: 10250,
          path: '/pods',
          method: 'GET',
          rejectUnauthorized: false,
          timeout: 5000,
        },
        (response) => {
          response.resume();
          resolve(response.statusCode ?? 0);
        },
      );
      req.on('timeout', () => req.destroy());
      req.on('error', () => resolve(0));
      req.end();
    });
  }

  private httpText(url: string): Promise<string | null> {
    return new Promise((resolve) => {
      const req = httpGet(url, { timeout: 3000 }, (response) => {
        let data = '';
        response.on('data', (chunk) => {
          data += chunk;
        });
        response.on('end', () =>
          resolve(response.statusCode === 200 ? data : null),
        );
      });
      req.on('timeout', () => req.destroy());
      req.on('error', () => resolve(null));
    });
  }
}
