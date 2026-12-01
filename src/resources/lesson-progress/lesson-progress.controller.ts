import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { LessonProgressService } from './lesson-progress.service';
import { CreateLessonProgressDto } from './dto/create-lesson-progress.dto';
import { UpdateLessonProgressDto } from './dto/update-lesson-progress.dto';
import {
  AuthenticatedUser,
  RoleMatchingMode,
  Roles,
} from 'nest-keycloak-connect';
import { KubernetesLessonsService } from '../../kubernetes-lessons/kubernetes-lessons.service';

@Controller('lesson-progress')
export class LessonProgressController {
  constructor(
    private readonly lessonProgressService: LessonProgressService,
    private readonly kubernetesLessons: KubernetesLessonsService,
  ) {}

  @UsePipes(new ValidationPipe({ whitelist: true }))
  @Post()
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  async create(
    @Body() createLessonProgressDto: CreateLessonProgressDto,
    @AuthenticatedUser() user: { sub: string },
  ) {
    await this.kubernetesLessons.assertLegacyLessonWrite(
      createLessonProgressDto.lesson_id,
    );
    return this.lessonProgressService.create(createLessonProgressDto, user.sub);
  }

  @Get(':id')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @AuthenticatedUser() user: { sub: string },
  ) {
    return this.lessonProgressService.findOne(id, user.sub);
  }

  @Get('user/:userId/lesson/:lessonId')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  findLessonProgressByUserId(
    @Param('userId') userId: string,
    @Param('lessonId', ParseIntPipe) lessonId: number,
    @AuthenticatedUser() user: { sub: string },
  ) {
    if (userId !== user.sub) throw new ForbiddenException();
    return this.lessonProgressService.findLessonProgressByUserId(
      userId,
      lessonId,
    );
  }

  @Patch(':id')
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateLessonProgressDto: UpdateLessonProgressDto,
    @AuthenticatedUser() user: { sub: string },
  ) {
    await this.kubernetesLessons.assertLegacyLessonProgressWrite(id, user.sub);
    await this.kubernetesLessons.assertLegacyLessonWrite(
      updateLessonProgressDto.lesson_id,
    );
    return this.lessonProgressService.update(
      id,
      user.sub,
      updateLessonProgressDto,
    );
  }

  @Delete(':id')
  @Roles({ roles: ['realm:app-admin'], mode: RoleMatchingMode.ALL })
  remove(@Param('id') id: string) {
    return this.lessonProgressService.remove(+id);
  }
}
