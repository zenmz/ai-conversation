/**
 * Configuration loader for all services
 * Centralizes environment variable access with type safety and defaults
 */

// OpenRouter (AI) configuration
export const openRouterConfig = {
  apiKey: process.env.OPENROUTER_API_KEY || '',
  model: process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free',
  baseUrl: 'https://openrouter.ai/api/v1',
};

// Whisper (STT) configuration
export const whisperConfig = {
  model: process.env.WHISPER_MODEL || 'base',
  language: process.env.WHISPER_LANGUAGE || 'en',
};

// TTS configuration
export const ttsConfig = {
  engine: process.env.TTS_ENGINE || 'say',
  modelPath: process.env.TTS_MODEL_PATH || '',
  cacheDir: process.env.TTS_CACHE_DIR || './public/audio',
};

// App configuration
export const appConfig = {
  url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  nodeEnv: process.env.NODE_ENV || 'development',
  isDevelopment: process.env.NODE_ENV === 'development',
  isProduction: process.env.NODE_ENV === 'production',
};

// Export all configs as a single object for convenience
export const config = {
  openRouter: openRouterConfig,
  whisper: whisperConfig,
  tts: ttsConfig,
  app: appConfig,
};

export default config;
