import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Validation : chaque route valide ses données avec Zod (ZodValidationPipe).
  // Pas de ValidationPipe ni de ClassSerializerInterceptor globaux : ils exigent
  // class-validator / class-transformer, absents du projet, et feraient planter le démarrage.

  // En-têtes de sécurité HTTP
  app.use(helmet());

  app.setGlobalPrefix('api');

  // Le site appelle l'API directement (flux de l'assistant IA) : CORS indispensable.
  // trim + sans "/" final : un espace ou retour à la ligne collé dans Render
  // rendrait l'en-tête CORS invalide et ferait échouer toutes les requêtes.
  const frontendUrl = (process.env.FRONTEND_URL ?? 'http://localhost:4200').trim().replace(/\/+$/, '');
  app.enableCors({
    origin: frontendUrl,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    maxAge: 86400,
  });

  await app.listen(process.env.PORT ?? 3000);

  console.log(`Kora API démarrée sur : ${await app.getUrl()}/api`);
}
bootstrap().catch(console.error);
