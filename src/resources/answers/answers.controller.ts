import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AnswersService } from './answers.service';
import { CreateAnswerDto } from './dto/create-answer.dto';
import { UpdateAnswerDto } from './dto/update-answer.dto';
import {
  AuthenticatedUser,
  RoleMatchingMode,
  Roles,
} from 'nest-keycloak-connect';
import { validateAnswersDto } from './dto/validate-answers.dto';
import { KubernetesLessonsService } from '../../kubernetes-lessons/kubernetes-lessons.service';

@Controller('assessments/:assessment/answers')
export class AnswersController {
  constructor(
    private readonly answersService: AnswersService,
    private readonly kubernetesLessons: KubernetesLessonsService,
  ) {}

  @UsePipes(ValidationPipe)
  @Post()
  @Roles({ roles: ['realm:app-admin'], mode: RoleMatchingMode.ALL })
  create(
    @Param('assessment', ParseIntPipe) assessmentId: number,
    @Body() createAnswerDto: CreateAnswerDto,
  ) {
    if (assessmentId !== createAnswerDto.assessment_id) {
      throw new BadRequestException('lesson_id does not match lesson in URL');
    }

    return this.answersService.create(createAnswerDto);
  }

  @Get()
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  async findAll(@Param('assessment', ParseIntPipe) assessmentId: number) {
    await this.kubernetesLessons.assertLegacyAssessmentWrite(assessmentId);
    return this.answersService.findAllByAssessmentId(assessmentId);
  }

  @Get(':id')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  async findOne(
    @Param('assessment', ParseIntPipe) assessmentId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    await this.kubernetesLessons.assertLegacyAssessmentWrite(assessmentId);
    return this.answersService.findOne(assessmentId, id);
  }

  @UsePipes(ValidationPipe)
  @Patch(':id')
  @Roles({ roles: ['realm:app-admin'], mode: RoleMatchingMode.ALL })
  update(@Param('id') id: string, @Body() updateAnswerDto: UpdateAnswerDto) {
    return this.answersService.update(+id, updateAnswerDto);
  }

  @Delete(':id')
  @Roles({ roles: ['realm:app-admin'], mode: RoleMatchingMode.ALL })
  remove(@Param('id') id: string) {
    return this.answersService.remove(+id);
  }

  @UsePipes(ValidationPipe)
  @Post('validation')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  async validateAnswers(
    @Param('assessment', ParseIntPipe) assessmentId: number,
    @Body() body: validateAnswersDto,
    @AuthenticatedUser() user: any,
  ) {
    if (await this.kubernetesLessons.assessmentContext(assessmentId)) {
      return this.kubernetesLessons.verify(
        assessmentId,
        user.sub,
        body.answers,
      );
    }
    return this.answersService.validateAnswers(assessmentId, body);
  }
}
