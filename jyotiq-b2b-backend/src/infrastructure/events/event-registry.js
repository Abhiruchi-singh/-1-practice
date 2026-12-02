const eventBus = require('./in-memory-event-bus');

const initializeEventRegistry = () => {
  eventBus.subscribe('health.pinged.v1', async (event) => {
    console.log('Handled event:', event.eventName);
  });
};

module.exports = {
  initializeEventRegistry
};
