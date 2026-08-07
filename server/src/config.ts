import dotenv from 'dotenv'
dotenv.config()

const jwtSecret = process.env.JWT_SECRET || 'default-secret'

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminJwtSecret: process.env.ADMIN_JWT_SECRET || jwtSecret,
  adminJwtExpiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '7d',
  adminInitPassword: process.env.ADMIN_INIT_PASSWORD || 'admin123',
  ai: {
    enabled: process.env.AI_ENABLED !== 'false',
    provider: process.env.AI_PROVIDER || 'deepseek',
    baseUrl: process.env.AI_BASE_URL || 'https://api.deepseek.com',
    model: process.env.AI_MODEL || 'deepseek-v4-flash',
    apiKeyFile: process.env.AI_API_KEY_FILE || '/run/secrets/ai_api_key',
    timeoutMs: parseInt(process.env.AI_TIMEOUT_MS || '90000', 10),
    maxOutputTokens: parseInt(process.env.AI_MAX_OUTPUT_TOKENS || '8000', 10),
  },
}
