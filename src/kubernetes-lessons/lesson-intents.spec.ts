import { kubernetesLessons } from './catalog';
import { kubernetesLessonIntents } from './lesson-intents';

describe('kubernetes lesson intents', () => {
  it.each(kubernetesLessons.map((spec) => [spec.code]))(
    '%s has an intent with an OWASP reference matching its code',
    (code) => {
      const intent = kubernetesLessonIntents[code];
      expect(intent).toBeDefined();
      expect(intent.owasp.id).toBe(code);
      expect(intent.owasp.url).toContain(`/${code}-`);
      expect(intent.cis.length).toBeGreaterThan(0);
      for (const reference of intent.cis) {
        expect(reference.url).toMatch(/^https:\/\//);
      }
    },
  );

  it('does not define intents for lessons that are not in the catalog', () => {
    const catalogCodes = new Set(kubernetesLessons.map((spec) => spec.code));
    for (const code of Object.keys(kubernetesLessonIntents)) {
      expect(catalogCodes.has(code)).toBe(true);
    }
  });
});
