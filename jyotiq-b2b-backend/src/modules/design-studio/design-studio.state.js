const { Annotation } = require('@langchain/langgraph');

const DesignStudioState = Annotation.Root({
  thread_uuid: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => ""
  }),
  tenant_id: Annotation({
    reducer: (x, y) => y ?? x
  }),
  business_profile_id: Annotation({
    reducer: (x, y) => y ?? x
  }),
  input_type: Annotation({
    reducer: (x, y) => y ?? x
  }),
  user_input: Annotation({
    reducer: (x, y) => y ?? x
  }),
  pillars: Annotation({
    reducer: (x, y) => y ?? x
  }),
  status: Annotation({
    reducer: (x, y) => y ?? x
  }),
  missing_fields: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => []
  }),
  clarifying_questions: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => []
  }),
  clarification_answers: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => []
  }),
  preprocessed_image_description: Annotation({
    reducer: (x, y) => y ?? x
  }),
  optimized_text_prompt: Annotation({
    reducer: (x, y) => y ?? x
  }),
  optimized_image_prompt: Annotation({
    reducer: (x, y) => y ?? x
  }),
  text_body: Annotation({
    reducer: (x, y) => y ?? x
  }),
  footer_hints: Annotation({
    reducer: (x, y) => y ?? x
  }),
  image_url: Annotation({
    reducer: (x, y) => y ?? x
  }),
  composed_template: Annotation({
    reducer: (x, y) => y ?? x
  }),
  channels: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => []
  }),
  published_channels: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => []
  }),
  retry_feedback: Annotation({
    reducer: (x, y) => y ?? x
  }),
  retry_count: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => 0
  }),
  clarification_round: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => 0
  }),
  email_subject: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => ""
  }),
  error_message: Annotation({
    reducer: (x, y) => y ?? x
  }),
  start_time: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => Date.now()
  }),
  prompt_tokens: Annotation({
    reducer: (x, y) => (x || 0) + (y || 0),
    default: () => 0
  }),
  completion_tokens: Annotation({
    reducer: (x, y) => (x || 0) + (y || 0),
    default: () => 0
  }),
  total_tokens: Annotation({
    reducer: (x, y) => (x || 0) + (y || 0),
    default: () => 0
  }),
  total_cost_usd: Annotation({
    reducer: (x, y) => (x || 0) + (y || 0),
    default: () => 0
  })
});

module.exports = {
  DesignStudioState
};
