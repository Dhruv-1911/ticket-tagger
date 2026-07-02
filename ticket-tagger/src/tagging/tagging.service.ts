import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import { AiCategory, AiClassification, AiPriority, ClassifiedBy } from '@prisma/client';
import { AppLogger } from '../logger/logger.service';
import { AiClassificationFailedException } from '../common/exceptions/ai-classification-failed.exception';
import { AppConfig } from '../config/configuration';
import { PrismaService } from '../prisma/prisma.service';

export interface ClassificationResult {
  category: AiCategory;
  priority: AiPriority;
  confidence: number;
  reasoning: string;
  rawResponse: string;
}

export { ClassifiedBy };

interface LlmJsonResponse {
  category: string;
  priority: string;
  confidence: number;
  reasoning: string;
}

const VALID_CATEGORIES = new Set<string>(Object.values(AiCategory));
const VALID_PRIORITIES = new Set<string>(Object.values(AiPriority));

@Injectable()
export class TaggingService {
  private readonly openai: OpenAI;
  private readonly model: string;
  private readonly maxTokens: number;

  constructor(
    private readonly configService: ConfigService<AppConfig>,
    private readonly logger: AppLogger,
    private readonly prisma: PrismaService,
  ) {
    const openaiConfig = this.configService.get<AppConfig['openai']>('openai')!;
    this.openai = new OpenAI({
      apiKey: openaiConfig.apiKey,
      baseURL: openaiConfig.baseURL,
     });
    this.model = openaiConfig.model;
    this.maxTokens = openaiConfig.maxTokens;
  }

  /**
   * Classifies a ticket using OpenAI gpt-4o-mini.
   * Returns null on any failure — never throws.
   */
  async classifyTicket(ticket: {
    id: string;
    title: string;
    description: string;
  }): Promise<ClassificationResult | null> {
    const start = Date.now();

    try {
      const messages = this.buildPrompt(ticket.title, ticket.description);

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages,
        max_tokens: this.maxTokens,
        temperature: 0.2,
        response_format: { type: 'json_object' },
      });

      const latencyMs = Date.now() - start;
      this.logOpenAiMetrics(response.usage, latencyMs, ticket.id);

      const raw = response.choices[0]?.message?.content ?? '';
      return this.parseResponse(raw);
    } catch (err) {
      const failure = new AiClassificationFailedException(
        ticket.id,
        err instanceof Error ? err.message : String(err),
        err instanceof Error ? err : undefined,
      );
      this.logger.error(failure.message, failure.stack, 'TaggingService');
      return null;
    }
  }

  /**
   * Builds the system + user message array for the classification prompt.
   */
  private buildPrompt(title: string, description: string): ChatCompletionMessageParam[] {
    return [
      {
        role: 'system',
        content:
          'You are a customer support classification engine. Always respond with a valid JSON object only. No explanation. No markdown. No extra text.',
      },
      {
        role: 'user',
        content: `Analyze the following support ticket and classify it.

Title: ${title}
Description: ${description}

Respond ONLY with this exact JSON structure:
{
  "category": "<BILLING|BUG_REPORT|FEATURE_REQUEST|REFUND_REQUEST|TECHNICAL_ISSUE|ACCOUNT_ISSUE|GENERAL>",
  "priority": "<LOW|MEDIUM|HIGH|CRITICAL>",
  "confidence": <float between 0.0 and 1.0>,
  "reasoning": "<one concise sentence>"
}`,
      },
    ];
  }

  /**
   * Parses and validates the raw LLM JSON string into a ClassificationResult.
   * Throws if validation fails.
   */
  private parseResponse(raw: string): ClassificationResult {
    let parsed: LlmJsonResponse;

    try {
      parsed = JSON.parse(raw) as LlmJsonResponse;
    } catch {
      throw new Error(`LLM returned invalid JSON: ${raw}`);
    }

    if (!VALID_CATEGORIES.has(parsed.category)) {
      throw new Error(`Invalid category from LLM: ${parsed.category}`);
    }
    if (!VALID_PRIORITIES.has(parsed.priority)) {
      throw new Error(`Invalid priority from LLM: ${parsed.priority}`);
    }
    if (typeof parsed.confidence !== 'number' || parsed.confidence < 0 || parsed.confidence > 1) {
      throw new Error(`Invalid confidence score: ${parsed.confidence}`);
    }
    if (typeof parsed.reasoning !== 'string' || parsed.reasoning.trim() === '') {
      throw new Error('Missing reasoning in LLM response');
    }

    return {
      category: parsed.category as AiCategory,
      priority: parsed.priority as AiPriority,
      confidence: parsed.confidence,
      reasoning: parsed.reasoning.trim(),
      rawResponse: raw,
    };
  }

  /**
   * Logs OpenAI call metrics as a structured JSON object.
   */
  private logOpenAiMetrics(
    usage: OpenAI.Completions.CompletionUsage | undefined,
    latencyMs: number,
    ticketId: string,
  ): void {
    this.logger.logObject(
      {
        model: this.model,
        ticketId,
        promptTokens: usage?.prompt_tokens ?? 0,
        completionTokens: usage?.completion_tokens ?? 0,
        totalTokens: usage?.total_tokens ?? 0,
        latencyMs,
      },
      'OpenAI API call completed',
    );
  }

  /**
   * Persists a classification result inside a transaction:
   *   1. Marks all existing classifications for the ticket as isLatest=false.
   *   2. Creates the new classification row with isLatest=true.
   */
  async saveClassification(
    ticketId: string,
    result: ClassificationResult,
    classifiedBy: ClassifiedBy,
    createdBy = 'system',
  ): Promise<AiClassification> {
    return this.prisma.$transaction(async (tx) => {
      // Demote all prior classifications for this ticket
      await tx.aiClassification.updateMany({
        where: { ticketId, isLatest: true },
        data: { isLatest: false },
      });

      // Insert the new current classification
      return tx.aiClassification.create({
        data: {
          ticketId,
          category: result.category,
          priority: result.priority,
          confidenceScore: result.confidence,
          reasoning: result.reasoning,
          rawLlmResponse: result.rawResponse,
          isLatest: true,
          classifiedBy,
          isActive: true,
          isDeleted: false,
          createdBy,
        },
      });
    });
  }
}
