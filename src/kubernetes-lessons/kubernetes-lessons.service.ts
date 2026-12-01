import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { readFileSync } from 'fs';
import { request as httpsRequest } from 'https';
import { connect, createServer, Server } from 'net';
import { kubernetesLessons } from './catalog';
import { kubernetesLessonIntents } from './lesson-intents';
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
  K09: 'MADGOAT{K09_SHARED_IDENTITY}',
};

const explorationRequests: Readonly<Record<string, ExploreRequest>> = {
  K01: { action: 'inspect-workload', target: 'mad4shell-unsafe' },
  K02: { action: 'read-secret', target: 'mad-k02-proof' },
  K03: { action: 'read-config-map', target: 'env-lesson' },
  K04: { action: 'read-admission-canary', target: 'mad-k04-admission-canary' },
  K05: { action: 'probe-service', target: 'mad-keycloak:8080' },
  K06: { action: 'inspect-ingress-route', target: 'dashboard' },
  K09: { action: 'inspect-workload-identities' },
};

@Injectable()
export class KubernetesLessonsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(KubernetesLessonsService.name);
  private readonly log4shellListenerHost = 'lesson.default.svc.cluster.local';
  private readonly log4shellListenerPort = 1389;
  private log4shellListener?: Server;
  private log4shellCallbackAt?: string;

  constructor(private readonly dataSource: DataSource) {}

  get interactive(): boolean {
    return process.env.DEPLOYMENT_KIND === 'kubernetes';
  }

  lessonIntents() {
    return kubernetesLessons.map((spec) => ({
      code: spec.code,
      name: spec.name,
      ...kubernetesLessonIntents[spec.code],
    }));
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
    return { code, isCorrect, results };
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
        const imagePrefix = `images/kubernetes/${spec.code.toLowerCase()}`;
        const cardImage = `${imagePrefix}-card.svg`;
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
              cardImage,
              spec.cardImageAlt,
            ],
          );
        } else {
          await manager.query(
            'UPDATE lesson SET description = $1, image_src = $2, image_alt = $3 WHERE id = $4',
            [spec.description, cardImage, spec.cardImageAlt, lesson.id],
          );
        }
        const diagrams = [
          ['Kubernetes concept', 'concept', spec.conceptImageAlt],
          ['MAD Goat deployment', 'deployment', spec.deploymentImageAlt],
        ];
        const introduction = [
          `<p>${spec.introduction}</p>`,
          ...diagrams.map(
            ([title, kind, alt]) =>
              `<h3>${title}</h3><figure style="margin:1rem 0"><img src="${imagePrefix}-${kind}.svg" alt="${alt}" style="display:block;max-width:100%;height:auto"></figure>`,
          ),
        ].join('');
        const review = defensiveReviews[spec.code];
        const challenge = [
          `<p>${review.prompt}</p>`,
          '<h3>Case evidence</h3>',
          `<dl>${review.evidence
            .map(
              ({ label, observation }) =>
                `<dt><strong>${label}</strong></dt><dd>${observation}</dd>`,
            )
            .join('')}</dl>`,
          `<h3>Hint</h3><p>${spec.hint}</p>`,
          spec.liveAssessment
            ? `<h3>Live lab</h3><p>${spec.liveAssessment.evidence}</p>${
                ['K01', 'K02', 'K03', 'K05', 'K06', 'K09'].includes(spec.code)
                  ? spec.code === 'K01'
                    ? '<p>Open a terminal inside the pod from your lab terminal:</p><pre><code>kubectl exec -it deployment/mad4shell-unsafe -- bash</code></pre><p>Kubernetes picks a pod from the Deployment and starts Bash. The <code>-it</code> options let you type commands at the new prompt. Type <code>exit</code> to return to your lab terminal. An exploit such as Log4Shell can also provide a shell. This exercise uses the direct connection, which requires Kubernetes exec access.</p>'
                    : '<p>A shell in the unsafe pod can be obtained through an exploit such as Log4Shell. For learning purposes, connect directly from your lab terminal with <code>kubectl exec -it deployment/mad4shell-unsafe -- bash</code>. This requires Kubernetes exec access.</p>'
                  : ''
              }${
                spec.liveAssessment.instructions ?? ''
              }`
            : '',
        ].join('');
        const challengeGoal = [
          'Recover the flag from the live Kubernetes lab and submit it as the only answer.',
          spec.liveAssessment?.submission,
        ]
          .filter(Boolean)
          .join(' ');
        for (const [type, description, goal] of [
          [1, introduction, ''],
          [2, challenge, challengeGoal],
          [10, `<p>${spec.conclusion}</p>`, ''],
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
    await this.startLog4shellListener();
  }

  private async startLog4shellListener(): Promise<void> {
    if (!this.interactive || this.log4shellListener) return;

    await new Promise<void>((resolve, reject) => {
      const listener = createServer((socket) => {
        this.log4shellCallbackAt = new Date().toISOString();
        this.logger.log('K01 Log4Shell callback received');
        socket.destroy();
      });
      listener.once('error', reject);
      listener.listen(this.log4shellListenerPort, '0.0.0.0', () => {
        listener.off('error', reject);
        this.log4shellListener = listener;
        resolve();
      });
    });
  }

  private log4shellListenerObservation() {
    return {
      host: this.log4shellListenerHost,
      port: this.log4shellListenerPort,
      callbackObserved: Boolean(this.log4shellCallbackAt),
      lastCallbackAt: this.log4shellCallbackAt ?? null,
    };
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

    if (!this.interactive) {
      throw new ForbiddenException(
        'Kubernetes lesson flags can only be verified in a Kubernetes lab',
      );
    }

    const isCorrect = await this.verifyEvidence(
      context.code,
      answers[0].trim().toLowerCase(),
    );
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

  async exploreForLearner(
    rawCode: string,
    action: string,
    target: string | undefined,
    _userId: string,
  ) {
    return this.explore(rawCode, action, target);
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
          {
            workload: target,
            securityContext,
            log4shellListener: this.log4shellListenerObservation(),
            vulnerable,
          },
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
        const canary = await this.apiJson(
          '/api/v1/namespaces/default/configmaps/mad-k04-admission-canary',
        );
        const flag = canary?.data?.flag;
        const vulnerable = flag === kubernetesLessonFlags.K04;
        return this.explorationResult(
          { canary: target, readable: !!canary, vulnerable },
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
          { ingressRoute: target, exposed, entryPoints, routes },
          revealFlag && exposed ? flag : undefined,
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
      default:
        throw new BadRequestException('Unknown Kubernetes lesson');
    }
  }

  private async verifyEvidence(code: string, answer: string): Promise<boolean> {
    const request = explorationRequests[code];
    if (!request) return false;

    const expectedProof = kubernetesLessonFlags[code]?.toLowerCase();
    if (!expectedProof || answer !== expectedProof) return false;

    try {
      const result = await this.explore(
        code,
        request.action,
        request.target,
        true,
      );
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

  private apiJson(path: string): Promise<any | null> {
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
      const req = httpsRequest(
        {
          hostname: process.env.KUBERNETES_SERVICE_HOST,
          port: Number(process.env.KUBERNETES_SERVICE_PORT || 443),
          path,
          method: 'GET',
          ca,
          timeout: 5000,
          headers: {
            Authorization: `Bearer ${token}`,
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
}
