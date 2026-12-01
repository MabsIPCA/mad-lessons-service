// Keep retired lesson rows available to historical progress records.
export const activeLessonCondition = `NOT EXISTS (
  SELECT 1 FROM category
  WHERE category.id = "lesson"."category_id"
    AND category.name = :retiredLessonCategory
    AND lesson.name IN (:...retiredLessonNames)
)`;

export const retiredLessonParameters = {
  retiredLessonCategory: 'kubernetes',
  retiredLessonNames: [
    'K07: Misconfigured Cluster Components',
    'K08: Cluster to Cloud Lateral Movement',
    'K10: Inadequate Logging and Monitoring',
  ],
};
