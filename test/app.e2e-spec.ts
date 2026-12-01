import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { KeycloakConfigService } from '../src/config/keycloak-config.service';
import { DataSource } from 'typeorm';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DataSource)
      .useValue({
        entityMetadatas: [],
        options: { type: 'postgres' },
        getRepository: () => ({}),
        transaction: jest.fn().mockResolvedValue(undefined),
      })
      .overrideProvider(KeycloakConfigService)
      .useValue({
        createKeycloakConnectOptions: () => ({
          authServerUrl: 'http://127.0.0.1:1',
          realm: 'test',
          clientId: 'test',
          secret: 'test',
        }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it.each([
    '/',
    '/kubernetes-lessons/capabilities',
    '/kubernetes-lessons/labs/K01/defensive-review',
  ])('protects GET %s', (path) => {
    return request(app.getHttpServer()).get(path).expect(401);
  });

  it('requires authentication to verify a defensive review', () =>
    request(app.getHttpServer())
      .post('/kubernetes-lessons/labs/K01/defensive-review/verify')
      .send({ answers: ['b', 'c'] })
      .expect(401));
});
