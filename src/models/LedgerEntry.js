const mongoose = require('mongoose');

const ledgerEntrySchema = new mongoose.Schema({
  entryId: {
    type: String,
    required: true,
    unique: true
  },
  loanId: {
    type: String,
    required: true
  },
  transactionType: {
    type: String,
    enum: ['disbursement', 'payment', 'fee', 'interest', 'penalty'],
    required: true
  },
  debitAccount: String,
  creditAccount: String,
  amount: {
    type: Number,
    required: true
  },
  description: String,
  transactionDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('LedgerEntry', ledgerEntrySchema);