import { DataSource } from 'typeorm';
import { KubernetesLessonsService } from './kubernetes-lessons.service';

describe('Kubernetes lesson observations', () => {
  let service: KubernetesLessonsService;
  let apiJson: jest.SpyInstance;

  beforeEach(() => {
    service = new KubernetesLessonsService({} as DataSource);
    jest.spyOn(service, 'interactive', 'get').mockReturnValue(true);
    apiJson = jest.spyOn(service as any, 'apiJson');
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

  it.each([
    [['--audit-policy-file=/etc/audit.yaml'], true],
    [['--audit-policy-file', '/etc/audit.yaml'], true],
    [['--audit-policy-file='], false],
  ] as [string[], boolean][])(
    'reports whether audit policy arguments %j configure a policy',
    async (args, configured) => {
      apiJson.mockResolvedValueOnce({
        items: [
          {
            metadata: { name: 'kube-apiserver-test' },
            spec: { containers: [{ command: ['kube-apiserver'], args }] },
          },
        ],
      });
      apiJson.mockResolvedValueOnce(null);

      await expect(
        service.explore('K10', 'inspect-api-server-audit'),
      ).resolves.toMatchObject({
        observations: { auditPolicyConfigured: configured },
      });
    },
  );
});
