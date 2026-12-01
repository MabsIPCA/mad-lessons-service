import { Test, TestingModule } from '@nestjs/testing';
import { AssessmentProgressService } from './assessment-progress.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserAssessmentProgressEntity } from '../../models/user-assessment-progress/user-assessment-progress.entity';
import { RabbitMQService } from '../../providers/rabbit-mq/rabbit-mq.provider.service';
import { AssessmentStatus } from '../../models/user-assessment-progress/user-assessment-progress.interface';

describe('AssessmentProgressService', () => {
  let service: AssessmentProgressService;
  const repository = {
    findBy: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };
  let rabbitMQServiceMock: Partial<RabbitMQService>; // Mocked RabbitMQService

  beforeEach(async () => {
    rabbitMQServiceMock = {
      // Implement mocked methods or behavior here
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssessmentProgressService,
        {
          provide: getRepositoryToken(UserAssessmentProgressEntity),
          useValue: repository,
        },
        {
          provide: RabbitMQService,
          useValue: rabbitMQServiceMock, // Use the mock implementation
        },
      ],
    }).compile();

    service = module.get<AssessmentProgressService>(AssessmentProgressService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('scopes progress reads and updates to the caller', async () => {
    const owner = { user_id: 'caller' };
    const progress = { assessment_id: 4, status: AssessmentStatus.COMPLETED };
    service.findAll('caller');
    service.findOne(7, 'caller');
    await service.update(7, 'caller', progress);

    expect(repository.findBy).toHaveBeenCalledWith(owner);
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: 7, ...owner },
    });
    expect(repository.update).toHaveBeenCalledWith(
      { id: 7, ...owner },
      progress,
    );
  });
});
