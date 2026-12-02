const entryNode = async (state) => {
  console.log('[Orchestrator Node] Entered flow for thread:', state.thread_uuid, 'with status:', state.status);
  return {
    status: state.status || 'generating'
  };
};

const routeScenario = (state) => {
  const type = state.input_type || (state.user_input && state.user_input.input_type);
  console.log('[Orchestrator Node] Routing scenario for type:', type);
  
  if (type === 'image_prompt') {
    return 'scenario_b'; // Image upload scenario
  } else if (type === 'draft') {
    return 'scenario_c'; // Draft optimization scenario
  } else {
    return 'scenario_a'; // Text prompt scenario
  }
};

module.exports = {
  entryNode,
  routeScenario
};
