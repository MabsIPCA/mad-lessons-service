import { IsOptional, IsString } from 'class-validator';

export class ExploreKubernetesLessonDto {
  @IsString()
  action: string;

  @IsOptional()
  @IsString()
  target?: string;
}
