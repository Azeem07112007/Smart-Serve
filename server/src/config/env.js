import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  aiProvider: process.env.AI_PROVIDER || 'gemini',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  aiModel: process.env.AI_MODEL || 'gemini-3.5-flash-lite',
  pineconeApiKey: process.env.PINECONE_API_KEY || '',
  pineconeIndex: process.env.PINECONE_INDEX || '',
  pineconeNamespace: process.env.PINECONE_NAMESPACE || 'services',
  pineconeDimension: Number(process.env.PINECONE_DIMENSION) || 1024,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

/**
 * Validates that required environment variables are present before starting the server.
 * Skips strict external checks when NODE_ENV === 'test' because tests use isolated fixtures.
 */
export function validateEnv() {
  if (env.nodeEnv === 'test') {
    if (!env.jwtSecret) {
      env.jwtSecret = 'test-only-jwt-secret-key-at-least-32-chars';
    }
    return;
  }

  const required = [
    ['MONGODB_URI', env.mongodbUri],
    ['JWT_SECRET', env.jwtSecret],
  ];

  const missing = required.filter(([, value]) => !value).map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
        'Copy server/.env.example to server/.env and configure your values.'
    );
  }

  if (env.jwtSecret.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters long.');
  }
}

export default env;
