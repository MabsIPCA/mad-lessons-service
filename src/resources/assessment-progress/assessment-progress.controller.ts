import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Logger,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AssessmentProgressService } from './assessment-progress.service';
import { CreateAssessmentProgressDto } from './dto/create-assessment-progress.dto';
import { UpdateAssessmentProgressDto } from './dto/update-assessment-progress.dto';
import {
  AuthenticatedUser,
  RoleMatchingMode,
  Roles,
} from 'nest-keycloak-connect';
import { AssessmentStatus } from '../../models/user-assessment-progress/user-assessment-progress.interface';
import { KubernetesLessonsService } from '../../kubernetes-lessons/kubernetes-lessons.service';

@Controller('assessment-progress')
export class AssessmentProgressController {
  constructor(
    private readonly assessmentProgressService: AssessmentProgressService,
    private readonly kubernetesLessons: KubernetesLessonsService,
  ) {}

  // TODO: Validate that we cannot update the same assessment twice
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @Post()
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  async create(
    @Body() createAssessmentProgressDto: CreateAssessmentProgressDto,
    @AuthenticatedUser() user: any,
  ) {
    await this.kubernetesLessons.assertLegacyAssessmentWrite(
      createAssessmentProgressDto.assessment_id,
    );
    const createdProgress = await this.assessmentProgressService.create(
      createAssessmentProgressDto,
      user.sub,
    );

    if (createAssessmentProgressDto.status === AssessmentStatus.COMPLETED) {
      Logger.log(
        `Sending assessment completed message for assessment ${createAssessmentProgressDto.assessment_id} and user ${user.sub}`,
        'AssessmentProgressController',
      );
      await this.assessmentProgressService.sendAssessmentCompletedMessage(
        createAssessmentProgressDto.assessment_id,
        user.sub,
      );
    }

    return createdProgress;
  }

  @Get()
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  findAll(@AuthenticatedUser() user: { sub: string }) {
    return this.assessmentProgressService.findAll(user.sub);
  }

  @Get(':id')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @AuthenticatedUser() user: { sub: string },
  ) {
    return this.assessmentProgressService.findOne(id, user.sub);
  }

  @Patch(':id')
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAssessmentProgressDto: UpdateAssessmentProgressDto,
    @AuthenticatedUser() user: { sub: string },
  ) {
    await this.kubernetesLessons.assertLegacyAssessmentProgressWrite(
      id,
      user.sub,
    );
    await this.kubernetesLessons.assertLegacyAssessmentWrite(
      updateAssessmentProgressDto.assessment_id,
    );
    return this.assessmentProgressService.update(
      id,
      user.sub,
      updateAssessmentProgressDto,
    );
  }

  @Get('user/:userId/assessment/:assessmentId')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  findAssessmentProgressByUserId(
    @Param('userId') userId: string,
    @Param('assessmentId', ParseIntPipe) assessmentId: number,
    @AuthenticatedUser() user: { sub: string },
  ) {
    if (userId !== user.sub) throw new ForbiddenException();
    return this.assessmentProgressService.findAssessmentProgressByUserId(
      userId,
      assessmentId,
    );
  }

  @Delete(':id')
  @Roles({ roles: ['realm:app-admin'], mode: RoleMatchingMode.ALL })
  remove(@Param('id', ParseIntPipe) id: string) {
    return this.assessmentProgressService.remove(+id);
  }
}
