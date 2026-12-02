const { StateGraph } = require('@langchain/langgraph');
const { DesignStudioState } = require('./design-studio.state');
const { MySQLCheckpointer } = require('./infrastructure/mysql-checkpointer');

// Import Nodes
const { entryNode, routeScenario } = require('./agents/orchestrator');
const { evaluateContext, routeClarification, generateQuestions } = require('./agents/context-evaluator');
const { optimizePrompt } = require('./agents/prompt-optimizer');
const { generateText } = require('./agents/text-generator');
const { generateImage } = require('./agents/image-generator');
const { preprocessImage } = require('./agents/image-preprocessor');
const { optimizeDraft } = require('./agents/draft-optimizer');
const { composeTemplate } = require('./agents/composer');

// Create workflow definition
const workflow = new StateGraph(DesignStudioState)
  .addNode('entry', entryNode)
  .addNode('image_preprocessor', preprocessImage)
  .addNode('draft_optimizer', optimizeDraft)
  .addNode('context_evaluator', evaluateContext)
  .addNode('question_generator', generateQuestions)
  .addNode('prompt_optimizer', optimizePrompt)
  .addNode('text_generator', generateText)
  .addNode('image_generator', generateImage)
  .addNode('composer', composeTemplate);

// Entry point
workflow.setEntryPoint('entry');

// Conditional Routing from Entry
workflow.addConditionalEdges('entry', routeScenario, {
  scenario_a: 'context_evaluator',
  scenario_b: 'image_preprocessor',
  scenario_c: 'draft_optimizer'
});

// Scenario B Connection
workflow.addEdge('image_preprocessor', 'context_evaluator');

// Scenario C Connection
workflow.addEdge('draft_optimizer', 'image_generator');

// Context evaluation conditional branching
workflow.addConditionalEdges('context_evaluator', routeClarification, {
  clarify: 'question_generator',
  proceed: 'prompt_optimizer'
});

// Clarification Generator terminates the graph run (waiting for user resume)
workflow.addEdge('question_generator', '__end__');

// Prompt optimization forks parallel text and image generation
workflow.addEdge('prompt_optimizer', 'text_generator');
workflow.addEdge('prompt_optimizer', 'image_generator');

// Parallel generators join at Composer
workflow.addEdge('text_generator', 'composer');
workflow.addEdge('image_generator', 'composer');

// Campaign publishing path
workflow.addEdge('composer', '__end__');

// Initialize checkpointer
const checkpointer = new MySQLCheckpointer();

// Compile graph
const graph = workflow.compile({ checkpointer });

module.exports = {
  graph
};
