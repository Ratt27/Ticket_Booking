import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production-eventhub-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/eventhub',
  brevoApiKey: process.env.BREVO_API_KEY ?? '',
  brevoSenderEmail: process.env.BREVO_SENDER_EMAIL ?? '',
};
