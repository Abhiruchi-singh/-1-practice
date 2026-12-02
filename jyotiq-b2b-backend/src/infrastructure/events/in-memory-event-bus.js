const EventEmitter = require('events');
const EventBus = require('./event-bus');

class InMemoryEventBus extends EventBus {
  constructor() {
    super();
    this.emitter = new EventEmitter();
  }

  async publish(event) {
    this.emitter.emit(event.eventName, event);
  }

  subscribe(eventName, handler) {
    this.emitter.on(eventName, async (event) => {
      try {
        await handler(event);
      } catch (error) {
        console.error(`Event handler failed for ${eventName}`, error.message);
      }
    });
  }
}

module.exports = new InMemoryEventBus();
