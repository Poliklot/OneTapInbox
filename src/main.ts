import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';
import { ValidationPipe } from '@nestjs/common';
import { Logger } from 'nestjs-pino';
import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import { setupSwagger } from './common/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 0.2,
    profilesSampleRate: 0.2,
    environment: process.env.NODE_ENV,
  });

  app.useLogger(app.get(Logger));
  app.use(
    helmet({
      // Allow API consumers on other subdomains (e.g. user portal, widget) to
      // read responses without being blocked by the browser's
      // Cross-Origin-Resource-Policy enforcement. Helmet defaults to
      // `same-origin`, which causes requests like
      // https://user.example.com -> https://api.example.com to fail with
      // `net::ERR_BLOCKED_BY_RESPONSE.NotSameOrigin` despite successful CORS
      // negotiation.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Важно: CORS можно включить для всех; проверку доменов делаем в ApiKeyGuard
  app.enableCors({ origin: true, credentials: false });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  setupSwagger(app);

  await app.listen(process.env.PORT || 3000);
}
bootstrap();
