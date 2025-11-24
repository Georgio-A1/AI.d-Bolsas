const REQUIRED_ENV_VARS = ['AI_API_KEY', 'AI_MODEL', 'AI_MAX_TOKENS'];

const getAIProviderConfig = () => {
  return {
    provider: process.env.AI_PROVIDER || 'openai',
    baseURL: process.env.AI_BASE_URL || 'https://api.openai.com',
    apiKey: process.env.AI_API_KEY,
    model: process.env.AI_MODEL,
    maxTokens: Number(process.env.AI_MAX_TOKENS || 0),
    temperature: Number(process.env.AI_TEMPERATURE ?? 0),
  };
};

const validateAIProviderConfig = () => {
  const config = getAIProviderConfig();

  for (const envVar of REQUIRED_ENV_VARS) {
    if (!process.env[envVar]) {
      throw new Error(`Variável de ambiente obrigatória ausente: ${envVar}`);
    }
  }

  if (Number.isNaN(config.maxTokens) || config.maxTokens <= 0) {
    throw new Error('AI_MAX_TOKENS deve ser um número positivo.');
  }

  return config;
};

module.exports = {
  getAIProviderConfig,
  validateAIProviderConfig,
};
