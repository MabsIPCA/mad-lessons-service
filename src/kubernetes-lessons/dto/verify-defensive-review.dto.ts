import { IsArray, IsIn } from 'class-validator';
import { ReviewChoiceId, reviewChoiceIds } from '../defensive-review-checks';

export class VerifyDefensiveReviewDto {
  @IsArray()
  @IsIn([...reviewChoiceIds], { each: true })
  answers: ReviewChoiceId[];
}
