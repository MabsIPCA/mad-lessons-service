import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { kubernetesLessons } from '../src/kubernetes-lessons/catalog';
import { KubernetesLessonsController } from '../src/kubernetes-lessons/kubernetes-lessons.controller';
import { KubernetesLessonsService } from '../src/kubernetes-lessons/kubernetes-lessons.service';
import { AnswersController } from '../src/resources/answers/answers.controller';
import { AnswersService } from '../src/resources/answers/answers.service';

describe('Kubernetes defensive review API', () => {
  let app: INestApplication;
  const query = jest.fn();
  const transaction = jest.fn().mockResolvedValue(undefined);
  const progressWrite = jest.fn();
  const originalSigningKey = process.env.KUBERNETES_API_FLAG_SECRET;

  beforeAll(async () => {
    process.env.KUBERNETES_API_FLAG_SECRET =
      'fixture-only-test-signing-key-with-adequate-length';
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
    if (originalSigningKey === undefined) {
      delete process.env.KUBERNETES_API_FLAG_SECRET;
    } else {
      process.env.KUBERNETES_API_FLAG_SECRET = originalSigningKey;
    }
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

  it.each([
    ['K01', 'b', 'c'],
    ['K02', 'a', 'b'],
    ['K03', 'c', 'a'],
    ['K04', 'b', 'c'],
    ['K05', 'a', 'b'],
    ['K06', 'c', 'a'],
    ['K07', 'b', 'c'],
    ['K08', 'a', 'b'],
    ['K09', 'c', 'a'],
    ['K10', 'b', 'c'],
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
        flag: expect.stringMatching(
          new RegExp(`^MADGOAT\\{API_${code}_[0-9a-f]{64}\\}$`),
        ),
        results: [
          { question: 1, isCorrect: true, feedback: expect.any(String) },
          { question: 2, isCorrect: true, feedback: expect.any(String) },
        ],
      });

      const partial = await request(app.getHttpServer())
        .post(path)
        .send({ answers: [first === 'a' ? 'b' : 'a', second] })
        .expect(200);
      expect(partial.body.isCorrect).toBe(false);
      expect(partial.body).not.toHaveProperty('flag');
      expect(partial.body.results.map(({ isCorrect }) => isCorrect)).toEqual([
        false,
        true,
      ]);
      expect(query).not.toHaveBeenCalled();
      expect(transaction).not.toHaveBeenCalled();

      const { flag } = correct.body;
      query.mockImplementation(async (_sql, [id]) => [
        {
          lesson_id: id === 11 ? 111 : 112,
          code: id === 11 ? code : 'K99',
          type: 2,
        },
      ]);
      const submissionPath = '/assessments/11/answers/validation';

      await request(app.getHttpServer())
        .post(submissionPath)
        .set('x-test-user', 'another-learner')
        .send({ answers: [flag] })
        .expect(201, { isCorrect: false });
      await request(app.getHttpServer())
        .post('/assessments/12/answers/validation')
        .send({ answers: [flag] })
        .expect(201, { isCorrect: false });
      expect(transaction).not.toHaveBeenCalled();

      await request(app.getHttpServer())
        .post(submissionPath)
        .send({ answers: [flag] })
        .expect(201, { isCorrect: true });
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(progressWrite).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('INSERT INTO user_assessment_progress'),
        [11, 'test-learner'],
      );
      expect(progressWrite).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('INSERT INTO user_lesson_progress'),
        [111, 'test-learner'],
      );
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
