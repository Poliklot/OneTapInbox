import type { INestApplication } from '@nestjs/common';

function loadSwaggerModule(): { SwaggerModule: any; DocumentBuilder: any } | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('@nestjs/swagger');
  } catch (error) {
    // If the dependency isn't available in the current environment (e.g. offline install),
    // skip Swagger setup to avoid breaking the app startup.
    // eslint-disable-next-line no-console
    console.warn('Swagger module is not available; skipping Swagger setup.');
    return null;
  }
}

export function setupSwagger(app: INestApplication) {
  const swagger = loadSwaggerModule();
  if (!swagger) return;

  const { SwaggerModule, DocumentBuilder } = swagger;

  const config = new DocumentBuilder()
    .setTitle('InboxJump API')
    .setDescription('Автоматически сгенерированная документация для InboxJump API.')
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
      'bearerAuth',
    )
    .addApiKey(
      {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
        description: 'API key for domain-based access control',
      },
      'apiKeyAuth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('swagger', app, document, {
    explorer: true,
    jsonDocumentUrl: 'swagger/json',
  });
}
