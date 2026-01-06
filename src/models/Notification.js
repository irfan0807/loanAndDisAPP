const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  notificationId: {
    type: String,
    required: true,
    unique: true
  },
  loanId: String,
  borrowerId: String,
  type: {
    type: String,
    enum: ['email', 'sms', 'push'],
    required: true
  },
  template: String,
  recipient: String,
  subject: String,
  message: String,
  status: {
    type: String,
    enum: ['pending', 'sent', 'delivered', 'failed'],
    default: 'pending'
  },
  sentAt: Date,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Notification', notificationSchema);