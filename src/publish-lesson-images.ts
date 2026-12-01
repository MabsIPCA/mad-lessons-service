import { execFile } from 'child_process';
import { join } from 'path';
import { promisify } from 'util';

const run = promisify(execFile);

export async function publishLessonImages(): Promise<void> {
  const endpoint = process.env.LESSON_IMAGES_S3_ENDPOINT;
  if (!endpoint) {
    return;
  }

  const bucket = process.env.LESSON_IMAGES_S3_BUCKET || 'mad-images';
  const images = join(__dirname, '..', 'Assets', 'images');

  await run(
    'aws',
    [
      '--endpoint-url',
      endpoint,
      's3',
      'cp',
      images,
      `s3://${bucket}/images/`,
      '--recursive',
      '--exclude',
      '*',
      '--include',
      '*.svg',
      '--content-type',
      'image/svg+xml',
      '--only-show-errors',
    ],
    { timeout: 120_000 },
  );
}
