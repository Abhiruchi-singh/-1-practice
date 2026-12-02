process.env.OPENAI_API_KEY = 'test-api-key';

const mockCreateCompletion = jest.fn();

jest.mock('openai', () => {
  return {
    OpenAI: jest.fn().mockImplementation(() => ({
      chat: {
        completions: {
          create: mockCreateCompletion
        }
      }
    }))
  };
});

jest.mock('../../../common/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
}));

const modelRouter = require('../agents/model-router');
const textGenPrompt = require('../prompts/text-generation');
const imageGenPrompt = require('../prompts/image-generation');
const draftOptPrompt = require('../prompts/draft-optimization');
const footerHints = require('../prompts/footer-hints');
const logger = require('../../../common/utils/logger');

describe('Model Router & Prompt Templates Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Prompt Templates', () => {
    it('should correctly format text generation prompt with custom pillars and channel constraints', () => {
      const pillars = {
        industry: 'Fitness Coaching',
        brand_tone: 'Direct, Motivating',
        segment_name: 'Busy Moms',
        demographics: { age: '30-45' },
        pain_points: { challenge: 'time management' },
        product_catalog: [{ name: '30-Min Workout Plan' }],
        usps: ['No equipment needed'],
        website_url: 'https://fitmom.com'
      };

      const userInput = { raw_text: 'Promote our new 30-Min workout plan' };
      const promptObj = textGenPrompt.generatePrompt(pillars, userInput, 'whatsapp', { maxChars: 500 });

      expect(promptObj.system).toContain('Fitness Coaching');
      expect(promptObj.system).toContain('Direct, Motivating');
      expect(promptObj.system).toContain('30-Min Workout Plan');
      expect(promptObj.system).toContain('fitmom.com');
      expect(promptObj.system).toContain('whatsapp');
      expect(promptObj.system).toContain('500 characters');
      expect(promptObj.system).toContain(footerHints.instruction);
    });

    it('should correctly format image generation prompt template', () => {
      const pillars = {
        industry: 'Wellness and Yoga',
        brand_tone: 'Calm',
        image_style: 'Minimalist pastel layout'
      };

      const promptObj = imageGenPrompt.generatePrompt(pillars, 'Find your inner peace with our daily guides.');
      expect(promptObj.system).toContain('Wellness and Yoga');
      expect(promptObj.system).toContain('Calm');
      expect(promptObj.system).toContain('Minimalist pastel layout');
      expect(promptObj.system).toContain('Find your inner peace with our daily guides.');
    });

    it('should correctly format draft optimization prompt template', () => {
      const pillars = {
        industry: 'E-commerce',
        brand_tone: 'Exciting'
      };

      const promptObj = draftOptPrompt.generatePrompt(pillars, 'Buy shoes now 20% off!', 'sms');
      expect(promptObj.system).toContain('E-commerce');
      expect(promptObj.system).toContain('Exciting');
      expect(promptObj.system).toContain('Buy shoes now 20% off!');
      expect(promptObj.system).toContain('sms');
    });
  });

  describe('Model Router', () => {
    it('should successfully run primary model execution and emit telemetry logging', async () => {
      // Mock successful chat completion response
      mockCreateCompletion.mockResolvedValue({
        choices: [
          {
            message: {
              content: '{"text_body": "Test copy", "footer_hints": []}'
            }
          }
        ],
        usage: {
          prompt_tokens: 10,
          completion_tokens: 20,
          total_tokens: 30
        }
      });

      const result = await modelRouter.invoke('text_generation', { system: 'Sys', prompt: 'Prompt' });

      expect(mockCreateCompletion).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: 'Sys' },
            { role: 'user', content: 'Prompt' }
          ]
        })
      );

      expect(result.text).toContain('Test copy');
      expect(logger.info).toHaveBeenCalledWith(
        '[Model Router Telemetry] LLM task completed successfully',
        expect.objectContaining({
          task: 'text_generation',
          model: 'gpt-4o',
          usage: expect.objectContaining({
            prompt_tokens: 10,
            completion_tokens: 20,
            total_tokens: 30
          })
        })
      );
    });

    it('should switch and execute fallback model if primary fails', async () => {
      // Primary model fails, fallback model succeeds
      mockCreateCompletion
        .mockRejectedValueOnce(new Error('Rate Limit Exceeded'))
        .mockResolvedValueOnce({
          choices: [
            {
              message: {
                content: 'Fallback response content'
              }
            }
          ],
          usage: {
            prompt_tokens: 15,
            completion_tokens: 25,
            total_tokens: 40
          }
        });

      const result = await modelRouter.invoke('text_generation', { system: 'Sys', prompt: 'Prompt' }, { maxRetries: 1 });

      // First call was to primary model gpt-4o
      expect(mockCreateCompletion).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ model: 'gpt-4o' })
      );

      // Warning logged about primary failing
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('Primary model execution failed. Transitioning to fallback model'),
        expect.any(Error),
        expect.objectContaining({
          task: 'text_generation',
          primaryModel: 'gpt-4o',
          fallbackModel: 'gpt-4o-mini'
        })
      );

      // Second call was to fallback model gpt-4o-mini
      expect(mockCreateCompletion).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ model: 'gpt-4o-mini' })
      );

      expect(result.text).toBe('Fallback response content');
      expect(logger.info).toHaveBeenCalledWith(
        '[Model Router Telemetry] LLM task completed successfully',
        expect.objectContaining({
          task: 'text_generation',
          model: 'gpt-4o-mini'
        })
      );
    });
  });
});
