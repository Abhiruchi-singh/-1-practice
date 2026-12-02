class EventBus {
  publish() {
    throw new Error('publish() must be implemented');
  }

  subscribe() {
    throw new Error('subscribe() must be implemented');
  }
}

module.exports = EventBus;
