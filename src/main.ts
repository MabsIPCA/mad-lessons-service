import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { publishLessonImages } from './publish-lesson-images';

async function bootstrap() {
  const port = process.env.PORT || 3000;

  const app = await NestFactory.create(AppModule);

  app.enableCors();

  await publishLessonImages();

  await app.listen(port).then(() => {
    Logger.log(`Listening on port ${port}`);
  });
}

bootstrap();
