import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  AuthenticatedUser,
  RoleMatchingMode,
  Roles,
} from 'nest-keycloak-connect';
import { KubernetesLessonsService } from './kubernetes-lessons.service';
import { ExploreKubernetesLessonDto } from './dto/explore-kubernetes-lesson.dto';
import { VerifyDefensiveReviewDto } from './dto/verify-defensive-review.dto';

@Controller('kubernetes-lessons')
export class KubernetesLessonsController {
  constructor(private readonly lessons: KubernetesLessonsService) {}

  @Get('capabilities')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  capabilities() {
    return { interactive: this.lessons.interactive };
  }

  @Get('intents')
  @Header('Cache-Control', 'no-store')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  intents() {
    return this.lessons.lessonIntents();
  }

  @Get('labs/:code/defensive-review')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  defensiveReview(@Param('code') code: string) {
    return this.lessons.defensiveReview(code);
  }

  @Post('labs/:code/defensive-review/verify')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  verifyDefensiveReview(
    @Param('code') code: string,
    @AuthenticatedUser() user: { sub: string },
    @Body() request: VerifyDefensiveReviewDto,
  ) {
    return this.lessons.verifyDefensiveReview(code, user.sub, request.answers);
  }

  @Post('labs/:code/explore')
  @Header('Cache-Control', 'no-store')
  @Roles({ roles: ['realm:app-user'], mode: RoleMatchingMode.ALL })
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  explore(
    @Param('code') code: string,
    @AuthenticatedUser() user: { sub: string },
    @Body() request: ExploreKubernetesLessonDto,
  ) {
    return this.lessons.exploreForLearner(
      code,
      request.action,
      request.target,
      user.sub,
    );
  }
}
