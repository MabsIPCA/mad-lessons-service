import { DataSource } from 'typeorm';
import {
  kubernetesLessonFlags,
  KubernetesLessonsService,
} from './kubernetes-lessons.service';

describe('Kubernetes lesson observations', () => {
  let service: KubernetesLessonsService;
  let apiJson: jest.SpyInstance;

  beforeEach(() => {
    service = new KubernetesLessonsService({} as DataSource);
    jest.spyOn(service, 'interactive', 'get').mockReturnValue(true);
    apiJson = jest.spyOn(service as any, 'apiJson');
  });

  it('requires the K05 flag while the unintended route remains reachable', async () => {
    const progress = { query: jest.fn().mockResolvedValue(undefined) };
    const transaction = jest.fn(async (work) => work(progress));
    service = new KubernetesLessonsService({
      query: jest
        .fn()
        .mockResolvedValue([{ code: 'K05', type: 2, lesson_id: 5 }]),
      transaction,
    } as unknown as DataSource);
    jest.spyOn(service, 'interactive', 'get').mockReturnValue(true);
    const connection = jest.spyOn(service as any, 'tcpReachable');
    const serviceMetadata = jest.spyOn(service as any, 'apiJson');
    serviceMetadata.mockResolvedValue({
      metadata: {
        annotations: { 'io.mad.flag/k05': kubernetesLessonFlags.K05 },
      },
    });

    connection.mockResolvedValue(false);
    await expect(
      service.verify(5, 'learner', [kubernetesLessonFlags.K05]),
    ).resolves.toEqual({
      isCorrect: false,
    });
    expect(transaction).not.toHaveBeenCalled();

    connection.mockResolvedValue(true);
    await expect(
      service.verify(5, 'another-learner', [kubernetesLessonFlags.K05]),
    ).resolves.toEqual({ isCorrect: true });
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it('distinguishes a missing workload from an existing default identity', async () => {
    apiJson
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ spec: { template: { spec: {} } } });

    await expect(
      service.explore('K09', 'inspect-workload-identities'),
    ).resolves.toEqual({
      observations: {
        identities: { lesson: null, profile: 'default' },
        shared: false,
        vulnerable: false,
      },
    });
  });
});
