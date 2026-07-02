import * as Joi from 'joi';

export interface AppConfig {
  port: number;
  nodeEnv: string;
  database: { url: string };
  openai: { apiKey: string; model: string; maxTokens: number ,baseURL: string};
  auth: { apiKey: string };
  cors: { allowedOrigins: string[] };
  jira: {
    enabled: boolean;
    baseUrl: string;
    email: string;
    apiToken: string;
    projectKey: string;
    issueType: string;
  };
}

export const validationSchema = Joi.object({
  DATABASE_URL: Joi.string().required(),
  OPENAI_API_KEY: Joi.string().required(),
  OPENAI_MODEL: Joi.string().default('gpt-4o-mini'),
  OPENAI_MAX_TOKENS: Joi.number().integer().min(1).default(500),
  OPENAI_BASE_URL: Joi.string().default('https://models.github.ai/inference'),
  PORT: Joi.number().integer().min(1).default(3000),
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  API_KEY: Joi.string().required(),
  ALLOWED_ORIGINS: Joi.string().default('http://localhost:3000'),
  // Jira integration — all optional
  JIRA_ENABLED: Joi.boolean().default(false),
  JIRA_BASE_URL: Joi.string().default(''),
  JIRA_EMAIL: Joi.string().default(''),
  JIRA_API_TOKEN: Joi.string().default(''),
  JIRA_PROJECT_KEY: Joi.string().default('SUP'),
  JIRA_ISSUE_TYPE: Joi.string().default('Task'),
});

export const configuration = (): AppConfig => ({
  port: parseInt(process.env['PORT'] ?? '3000', 10),
  nodeEnv: process.env['NODE_ENV'] ?? 'development',
  database: {
    url: process.env['DATABASE_URL'] ?? '',
  },
  openai: {
    apiKey: process.env['OPENAI_API_KEY'] ?? '',
    model: process.env['OPENAI_MODEL'] ?? 'gpt-4o-mini',
    maxTokens: parseInt(process.env['OPENAI_MAX_TOKENS'] ?? '500', 10),
    baseURL: process.env['OPENAI_BASE_URL'] ?? 'https://models.github.ai/inference',
  },
  auth: {
    apiKey: process.env['API_KEY'] ?? '',
  },
  cors: {
    allowedOrigins: (process.env['ALLOWED_ORIGINS'] ?? 'http://localhost:3000').split(','),
  },
  jira: {
    enabled: process.env['JIRA_ENABLED'] === 'true',
    baseUrl: process.env['JIRA_BASE_URL'] ?? '',
    email: process.env['JIRA_EMAIL'] ?? '',
    apiToken: process.env['JIRA_API_TOKEN'] ?? '',
    projectKey: process.env['JIRA_PROJECT_KEY'] ?? 'SUP',
    issueType: process.env['JIRA_ISSUE_TYPE'] ?? 'Task',
  },
});
