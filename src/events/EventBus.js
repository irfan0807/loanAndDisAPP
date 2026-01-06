const EventEmitter = require('events');
const logger = require('../config/logger');

class EventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50);
  }

  publish(eventName, data) {
    logger.info(`Publishing event: ${eventName}`, { data });
    this.emit(eventName, data);
  }

  subscribe(eventName, handler) {
    logger.info(`Subscribing to event: ${eventName}`);
    this.on(eventName, handler);
  }
}

const eventBus = new EventBus();
module.exports = eventBus;