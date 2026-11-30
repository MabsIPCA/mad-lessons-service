import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { RoleMatchingMode, Roles } from 'nest-keycloak-connect';
import { KubernetesLessonsService } from './kubernetes-lessons.service';
import { ExploreKubernetesLessonDto } from './dto/explore-kubernetes-lesson.dto';

@Controller('kubernetes-lessons')
export class KubernetesLessonsController {
  constructor(private readonly lessons: KubernetesLessonsService) {}

  @Get('capabilities')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  capabilities() {
    return { interactive: this.lessons.interactive };
  }

  @Post('labs/:code/explore')
  @Header('Cache-Control', 'no-store')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  explore(
    @Param('code') code: string,
    @Body() request: ExploreKubernetesLessonDto,
  ) {
    return this.lessons.explore(code, request.action, request.target);
  }
}
