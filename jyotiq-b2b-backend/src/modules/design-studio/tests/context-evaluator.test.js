const { evaluateContext, routeClarification, generateQuestions } = require('../agents/context-evaluator');
const designStudioRepository = require('../design-studio.repository');
const modelRouter = require('../agents/model-router');

jest.mock('../design-studio.repository');
jest.mock('../agents/model-router');

describe('Context Evaluator Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('evaluateContext', () => {
    it('should identify empty/incomplete pillars', async () => {
      const state = {
        tenant_id: 1,
        pillars: {
          industry: '',
          brand_tone: 'Friendly'
        },
        clarification_answers: [],
        clarifying_questions: []
      };

      const result = await evaluateContext(state);
      expect(result.missing_fields).toContain('industry');
      expect(result.missing_fields).toContain('audience_segments');
      expect(result.missing_fields).toContain('product_catalog_or_usps');
      expect(designStudioRepository.upsertBusinessProfile).not.toHaveBeenCalled();
    });

    it('should identify complete pillars correctly', async () => {
      const state = {
        tenant_id: 1,
        pillars: {
          industry: 'Astrology',
          brand_tone: 'Empathetic',
          segment_name: 'Millennials',
          demographics: { age: '20-30' },
          pain_points: { challenge: 'money' },
          usps: ['authentic Vedic readings']
        },
        clarification_answers: [],
        clarifying_questions: []
      };

      const result = await evaluateContext(state);
      expect(result.missing_fields.length).toBe(0);
      expect(designStudioRepository.upsertBusinessProfile).not.toHaveBeenCalled();
    });

    it('should ingest answers, merge them into pillars, and upsert to database', async () => {
      const state = {
        tenant_id: 1,
        pillars: {
          industry: '',
          brand_tone: 'Empathetic',
          segment_name: 'Millennials',
          demographics: { age: '20-30' },
          pain_points: { challenge: 'money' },
          usps: []
        },
        clarifying_questions: [
          { id: 'q_industry', field: 'industry', question: 'What is your industry?', type: 'text' }
        ],
        clarification_answers: [
          { question_id: 'q_industry', answer: 'Tech and Astrology' }
        ]
      };

      const mockUpdatedPillars = {
        ...state.pillars,
        industry: 'Tech and Astrology'
      };

      designStudioRepository.upsertBusinessProfile.mockResolvedValue(mockUpdatedPillars);

      const result = await evaluateContext(state);
      
      expect(designStudioRepository.upsertBusinessProfile).not.toHaveBeenCalled();
      expect(result.pillars.industry).toBe('Tech and Astrology');
      // product_catalog_or_usps is still missing
      expect(result.missing_fields).toContain('product_catalog_or_usps');
      expect(result.missing_fields).not.toContain('industry');
    });

    it('should extract brand pillars from user raw prompt, merge them, and save them on first-round execution', async () => {
      const state = {
        tenant_id: 1,
        clarification_round: 0,
        user_input: {
          raw_text: 'I want to generate a campaign for my spiritual jewelry shop targeting gen Z with a calm tone.'
        },
        pillars: {
          industry: '',
          brand_tone: '',
          segment_name: ''
        },
        clarification_answers: [],
        clarifying_questions: []
      };

      const mockExtracted = {
        industry: 'Spiritual Jewelry',
        brand_tone: 'Calm',
        segment_name: 'Gen Z',
        usps: ['grounding brass bracelets']
      };

      modelRouter.invoke.mockResolvedValue({
        text: JSON.stringify(mockExtracted)
      });

      const mockUpdatedPillars = {
        industry: 'Spiritual Jewelry',
        brand_tone: 'Calm',
        segment_name: 'Gen Z',
        usps: JSON.stringify(['grounding brass bracelets']),
        demographics: JSON.stringify({ description: "Extracted from user prompt" }),
        pain_points: JSON.stringify({ challenges: ["Extracted from user prompt"] })
      };

      designStudioRepository.upsertBusinessProfile.mockResolvedValue(mockUpdatedPillars);

      const result = await evaluateContext(state);

      expect(modelRouter.invoke).toHaveBeenCalledWith('pillar_extraction', expect.any(Object));
      expect(designStudioRepository.upsertBusinessProfile).not.toHaveBeenCalled();
      expect(result.pillars.industry).toBe('Spiritual Jewelry');
      expect(result.pillars.brand_tone).toBe('Calm');
      expect(result.missing_fields.length).toBe(0); // Everything was extracted successfully!
    });

    it('should let prompt-extracted pillars override existing database defaults', async () => {
      const state = {
        tenant_id: 1,
        clarification_round: 0,
        user_input: {
          raw_text: 'I want to generate a campaign for my spiritual jewelry shop targeting gen Z with a calm tone.'
        },
        pillars: {
          industry: 'Vedic Astrology', // Already set in DB
          brand_tone: '',
          segment_name: ''
        },
        clarification_answers: [],
        clarifying_questions: []
      };

      const mockExtracted = {
        industry: 'Spiritual Jewelry',
        brand_tone: 'Calm',
        segment_name: 'Gen Z',
        usps: ['grounding brass bracelets']
      };

      modelRouter.invoke.mockResolvedValue({
        text: JSON.stringify(mockExtracted)
      });

      designStudioRepository.upsertBusinessProfile.mockImplementation((payload) => {
        return Promise.resolve({
          industry: payload.industry,
          brand_tone: payload.brandTone,
          segment_name: payload.segmentName,
          usps: payload.usps
        });
      });

      const result = await evaluateContext(state);

      expect(result.pillars.industry).toBe('Spiritual Jewelry'); // Prompt-extracted value takes precedence
      expect(result.pillars.brand_tone).toBe('Calm'); // Empty value gets filled
    });
  });

  describe('routeClarification', () => {
    it('should route to clarify if fields are missing and round < 2', () => {
      const state = {
        missing_fields: ['industry'],
        clarification_round: 0
      };
      const dest = routeClarification(state);
      expect(dest).toBe('clarify');
    });

    it('should route to proceed if fields are missing but round is capped (>= 2)', () => {
      const state = {
        missing_fields: ['industry'],
        clarification_round: 2
      };
      const dest = routeClarification(state);
      expect(dest).toBe('proceed');
    });

    it('should route to proceed if no fields are missing', () => {
      const state = {
        missing_fields: [],
        clarification_round: 0
      };
      const dest = routeClarification(state);
      expect(dest).toBe('proceed');
    });
  });

  describe('generateQuestions', () => {
    it('should generate clarifying questions from LLM output', async () => {
      const state = {
        thread_uuid: 'thread-123',
        missing_fields: ['industry'],
        pillars: {},
        clarification_round: 0,
        clarification_answers: []
      };

      const mockQuestions = [
        { id: 'q_industry', field: 'industry', question: 'What is your industry?', type: 'text' }
      ];

      modelRouter.invoke.mockResolvedValue({
        text: JSON.stringify(mockQuestions)
      });

      const result = await generateQuestions(state);

      expect(modelRouter.invoke).toHaveBeenCalled();
      expect(result.status).toBe('clarifying');
      expect(result.clarifying_questions).toEqual(mockQuestions);
      expect(result.clarification_round).toBe(1);
      expect(designStudioRepository.updateThreadStatus).toHaveBeenCalledWith('thread-123', 'clarifying');
      expect(designStudioRepository.saveClarification).toHaveBeenCalledWith(
        'thread-123',
        mockQuestions,
        []
      );
    });

    it('should fall back to static questions if LLM fails', async () => {
      const state = {
        thread_uuid: 'thread-123',
        missing_fields: ['industry', 'brand_tone'],
        pillars: {},
        clarification_round: 1,
        clarification_answers: []
      };

      modelRouter.invoke.mockRejectedValue(new Error('API Timeout'));

      const result = await generateQuestions(state);

      expect(result.status).toBe('clarifying');
      expect(result.clarifying_questions.length).toBe(2);
      expect(result.clarifying_questions[0].id).toBe('q_industry');
      expect(result.clarifying_questions[1].id).toBe('q_brand_tone');
      expect(result.clarification_round).toBe(2);
      expect(designStudioRepository.updateThreadStatus).toHaveBeenCalledWith('thread-123', 'clarifying');
    });
  });
});
