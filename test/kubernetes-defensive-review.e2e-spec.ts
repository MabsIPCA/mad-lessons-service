import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { kubernetesLessons } from '../src/kubernetes-lessons/catalog';
import { KubernetesLessonsController } from '../src/kubernetes-lessons/kubernetes-lessons.controller';
import {
  kubernetesLessonFlags,
  KubernetesLessonsService,
} from '../src/kubernetes-lessons/kubernetes-lessons.service';
import { AnswersController } from '../src/resources/answers/answers.controller';
import { AnswersService } from '../src/resources/answers/answers.service';

describe('Kubernetes defensive review API', () => {
  let app: INestApplication;
  const query = jest.fn();
  const transaction = jest.fn().mockResolvedValue(undefined);
  const progressWrite = jest.fn();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [KubernetesLessonsController, AnswersController],
      providers: [
        KubernetesLessonsService,
        { provide: DataSource, useValue: { query, transaction } },
        { provide: AnswersService, useValue: {} },
      ],
    }).compile();

    jest
      .spyOn(module.get(KubernetesLessonsService), 'interactive', 'get')
      .mockReturnValue(false);
    app = module.createNestApplication();
    app.use((req, _response, next) => {
      req.user = { sub: req.headers['x-test-user'] || 'test-learner' };
      next();
    });
    await app.init();
    transaction.mockImplementation(async (work) =>
      work({ query: progressWrite }),
    );
  });

  beforeEach(() => {
    query.mockReset();
    transaction.mockClear();
    progressWrite.mockClear();
  });

  afterAll(async () => {
    await app?.close();
  });

  it.each(kubernetesLessons)(
    'serves the $code review as labeled fixture evidence',
    async ({ code, name }) => {
      const { body } = await request(app.getHttpServer())
        .get(`/kubernetes-lessons/labs/${code.toLowerCase()}/defensive-review`)
        .expect(200);

      expect(body).toMatchObject({
        code,
        name,
        evidenceKind: 'fixture',
        prompt: expect.any(String),
      });
      expect(body.evidence.length).toBeGreaterThan(1);
      for (const entry of body.evidence) {
        expect(entry).toEqual({
          label: expect.any(String),
          observation: expect.any(String),
        });
      }
      expect(body.steps).toHaveLength(4);
      expect(body.questions).toHaveLength(2);
      for (const question of body.questions) {
        expect(Object.keys(question).sort()).toEqual(['choices', 'prompt']);
        expect(question.choices).toEqual(
          ['a', 'b', 'c'].map((id) => ({ id, label: expect.any(String) })),
        );
      }
      expect(body).not.toHaveProperty('proof');
      expect(body).not.toHaveProperty('flag');
      expect(query).not.toHaveBeenCalled();
      expect(transaction).not.toHaveBeenCalled();
    },
  );

  it('returns 404 for an unknown lesson', () =>
    request(app.getHttpServer())
      .get('/kubernetes-lessons/labs/K99/defensive-review')
      .expect(404));

  it.each(['K07', 'K08', 'K10'])(
    'retires %s reviews and prevents submissions against existing assessments',
    async (code) => {
      query.mockResolvedValue([{ lesson_id: 117, code, type: 2 }]);
      const client = request(app.getHttpServer());

      await client
        .get(`/kubernetes-lessons/labs/${code}/defensive-review`)
        .expect(404);
      await client
        .post('/assessments/17/answers/validation')
        .send({ answers: ['MADGOAT{K04_ADMISSION_ALLOWED}'] })
        .expect(403);
      expect(transaction).not.toHaveBeenCalled();
    },
  );

  it('requires the K06 flag from the exposed route to complete the assessment', async () => {
    const service = app.get(KubernetesLessonsService);
    const interactive = jest
      .spyOn(service, 'interactive', 'get')
      .mockReturnValue(true);
    const route = jest.spyOn(service as any, 'apiJson');
    const setRoute = (middlewares: { name: string }[]) =>
      route.mockResolvedValue({
        metadata: {
          annotations: { 'io.mad.flag/k06': kubernetesLessonFlags.K06 },
        },
        spec: {
          entryPoints: ['web'],
          routes: [{ services: [{ name: 'api@internal' }], middlewares }],
        },
      });
    const client = request(app.getHttpServer());
    const explore = () =>
      client
        .post('/kubernetes-lessons/labs/K06/explore')
        .send({ action: 'inspect-ingress-route', target: 'dashboard' })
        .expect(201)
        .expect('Cache-Control', 'no-store');
    const assessment = '/assessments/16/answers/validation';
    query.mockResolvedValue([{ lesson_id: 116, code: 'K06', type: 2 }]);

    try {
      setRoute([{ name: 'dashboard-auth' }]);
      const protectedRoute = await explore();
      expect(protectedRoute.body.observations.exposed).toBe(false);
      expect(protectedRoute.body).not.toHaveProperty('proof');

      setRoute([]);
      const { body } = await explore();
      expect(body.observations.exposed).toBe(true);
      expect(body).not.toHaveProperty('proof');
      await client
        .post(assessment)
        .set('x-test-user', 'another-learner')
        .send({ answers: [kubernetesLessonFlags.K06] })
        .expect(201, { isCorrect: true });

      setRoute([{ name: 'dashboard-auth' }]);
      await client
        .post(assessment)
        .send({ answers: [kubernetesLessonFlags.K06] })
        .expect(201, { isCorrect: false });
      expect(transaction).toHaveBeenCalledTimes(1);

      setRoute([]);
      await client
        .post(assessment)
        .send({ answers: [kubernetesLessonFlags.K06] })
        .expect(201, { isCorrect: true });
      expect(transaction).toHaveBeenCalledTimes(2);
    } finally {
      route.mockRestore();
      interactive.mockReturnValue(false);
    }
  });

  it.each([
    ['K01', 'b', 'c'],
    ['K02', 'a', 'b'],
    ['K03', 'c', 'a'],
    ['K04', 'a', 'b'],
    ['K05', 'a', 'b'],
    ['K06', 'c', 'a'],
    ['K09', 'c', 'a'],
  ])(
    'checks both %s decisions and gives targeted feedback',
    async (code, first, second) => {
      const path = `/kubernetes-lessons/labs/${code}/defensive-review/verify`;
      const correct = await request(app.getHttpServer())
        .post(path)
        .send({ answers: [first, second] })
        .expect(200)
        .expect('Cache-Control', 'no-store');
      expect(correct.body).toEqual({
        code,
        isCorrect: true,
        results: [
          { question: 1, isCorrect: true, feedback: expect.any(String) },
          { question: 2, isCorrect: true, feedback: expect.any(String) },
        ],
      });

      for (const firstChoice of ['a', 'b', 'c']) {
        for (const secondChoice of ['a', 'b', 'c']) {
          if (firstChoice === first && secondChoice === second) continue;
          const rejected = await request(app.getHttpServer())
            .post(path)
            .send({ answers: [firstChoice, secondChoice] })
            .expect(200);
          expect(rejected.body.isCorrect).toBe(false);
          expect(rejected.body).not.toHaveProperty('flag');
          expect(
            rejected.body.results.map(({ isCorrect }) => isCorrect),
          ).toEqual([firstChoice === first, secondChoice === second]);
        }
      }
      expect(query).not.toHaveBeenCalled();
      expect(transaction).not.toHaveBeenCalled();
    },
  );

  it.each([
    {},
    { answers: 'b,c' },
    { answers: ['b'] },
    { answers: ['b', 'd'] },
    { answers: ['b', 'c'], extra: true },
  ])('rejects invalid submissions (%j)', (body) =>
    request(app.getHttpServer())
      .post('/kubernetes-lessons/labs/K01/defensive-review/verify')
      .send(body)
      .expect(400),
  );
});
