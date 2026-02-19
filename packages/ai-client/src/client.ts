import Anthropic from '@anthropic-ai/sdk';
import { getConfig, createLogger } from '@nexus/common';

const logger = createLogger('ai-client');

let _client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (!_client) {
    const config = getConfig();
    if (!config.ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY is not configured');
    }
    _client = new Anthropic({
      apiKey: config.ANTHROPIC_API_KEY,
    });
  }
  return _client;
}

export interface GenerateCodeRequest {
  prompt: string;
  maxTokens?: number;
  temperature?: number;
}

export interface GenerateCodeResponse {
  files: Array<{ path: string; content: string }>;
  description: string;
  dependencies: Record<string, string>;
  tokensUsed: { input: number; output: number };
}

const SYSTEM_PROMPT = `You are an expert full-stack developer AI. When asked to generate a SaaS application, respond with a valid JSON object containing:

{
  "files": [
    { "path": "relative/path/to/file.ts", "content": "file content here" }
  ],
  "description": "Brief description of the generated application",
  "dependencies": {
    "package-name": "^version"
  }
}

Rules:
- Generate production-quality TypeScript code
- Include a package.json with all dependencies
- Include a Dockerfile for containerization
- Include proper error handling and input validation
- Use environment variables for configuration
- Include a health check endpoint
- Respond ONLY with valid JSON, no markdown or explanation`;

export async function generateCode(request: GenerateCodeRequest): Promise<GenerateCodeResponse> {
  const client = getAnthropicClient();

  logger.info({ promptLength: request.prompt.length }, 'Sending generation request to Claude');

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: request.maxTokens || 8192,
    temperature: request.temperature ?? 0.3,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: request.prompt }],
  });

  const textBlock = response.content.find((block) => block.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No text response from Claude');
  }

  const parsed = JSON.parse(textBlock.text) as Omit<GenerateCodeResponse, 'tokensUsed'>;

  logger.info(
    {
      fileCount: parsed.files.length,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
    'Code generation complete',
  );

  return {
    ...parsed,
    tokensUsed: {
      input: response.usage.input_tokens,
      output: response.usage.output_tokens,
    },
  };
}

export async function requestFix(
  originalPrompt: string,
  generatedFiles: Array<{ path: string; content: string }>,
  errors: string[],
): Promise<GenerateCodeResponse> {
  const client = getAnthropicClient();

  const fixPrompt = `The following code was generated but has errors. Fix the errors and return the complete corrected files.

Original request: ${originalPrompt}

Current files:
${generatedFiles.map((f) => `--- ${f.path} ---\n${f.content}`).join('\n\n')}

Errors found:
${errors.join('\n')}

Return the complete corrected files in the same JSON format.`;

  logger.info({ errorCount: errors.length }, 'Sending fix request to Claude');

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8192,
    temperature: 0.2,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: fixPrompt }],
  });

  const textBlock = response.content.find((block) => block.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No text response from Claude');
  }

  const parsed = JSON.parse(textBlock.text) as Omit<GenerateCodeResponse, 'tokensUsed'>;

  return {
    ...parsed,
    tokensUsed: {
      input: response.usage.input_tokens,
      output: response.usage.output_tokens,
    },
  };
}
