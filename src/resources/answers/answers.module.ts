import { Module } from '@nestjs/common';
import { AnswersService } from './answers.service';
import { AnswersController } from './answers.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnswerEntity } from '../../models/entitities';
import { KubernetesLessonsModule } from '../../kubernetes-lessons/kubernetes-lessons.module';

@Module({
  controllers: [AnswersController],
  providers: [AnswersService],
  imports: [TypeOrmModule.forFeature([AnswerEntity]), KubernetesLessonsModule],
})
export class AnswersModule {}
