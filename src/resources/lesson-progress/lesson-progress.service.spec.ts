import { Test, TestingModule } from '@nestjs/testing';
import { LessonProgressService } from './lesson-progress.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserLessonProgressEntity } from '../../models/user-lesson-progress/user-lesson-progress.entity';
import { LessonStatus } from '../../models/user-lesson-progress/user-lesson-progress.interface';

describe('LessonProgressService', () => {
  let service: LessonProgressService;
  const repository = { create: jest.fn(), save: jest.fn(), update: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LessonProgressService,
        {
          provide: getRepositoryToken(UserLessonProgressEntity),
          useValue: repository,
        },
      ],
    }).compile();

    service = module.get<LessonProgressService>(LessonProgressService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('uses the authenticated user when creating progress', () => {
    const progress = { lesson_id: 3, status: LessonStatus.IN_PROGRESS };
    service.create({ ...progress, user_id: 'other-user' }, 'caller');

    expect(repository.create).toHaveBeenCalledWith({
      ...progress,
      user_id: 'caller',
    });
  });

  it('scopes updates to the caller and preserves ownership', async () => {
    const progress = { lesson_id: 3, status: LessonStatus.COMPLETED };
    await service.update(7, 'caller', { ...progress, user_id: 'other-user' });

    expect(repository.update).toHaveBeenCalledWith(
      { id: 7, user_id: 'caller' },
      progress,
    );
  });
});
