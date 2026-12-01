import { Module } from '@nestjs/common';
import { KubernetesLessonsController } from './kubernetes-lessons.controller';
import { KubernetesLessonsService } from './kubernetes-lessons.service';

@Module({
  controllers: [KubernetesLessonsController],
  providers: [KubernetesLessonsService],
  exports: [KubernetesLessonsService],
})
export class KubernetesLessonsModule {}
