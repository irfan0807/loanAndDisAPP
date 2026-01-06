const LedgerEntry = require('../models/LedgerEntry');
const eventBus = require('../events/EventBus');
const logger = require('../config/logger');
const { v4: uuidv4 } = require('uuid');

class LedgerService {
  constructor() {
    this.setupEventListeners();
  }

  setupEventListeners() {
    eventBus.subscribe('loan.activated', this.handleLoanActivation.bind(this));
    eventBus.subscribe('payment.received', this.handlePaymentReceived.bind(this));
  }

  async createLedgerEntry(entryData) {
    try {
      const entry = new LedgerEntry({
        ...entryData,
        entryId: uuidv4()
      });

      await entry.save();
      
      eventBus.publish('ledger.entry.created', { entry: entry.toObject() });
      logger.info(`Ledger entry created: ${entry.entryId}`);
      
      return entry;
    } catch (error) {
      logger.error('Error creating ledger entry:', error);
      throw error;
    }
  }

  async handleLoanActivation(data) {
    try {
      const { loan } = data;
      
      // Create disbursement entry
      await this.createLedgerEntry({
        loanId: loan.loanId,
        transactionType: 'disbursement',
        debitAccount: 'loan_receivable',
        creditAccount: 'cash',
        amount: loan.amount,
        description: `Loan disbursement for loan ${loan.loanId}`,
        status: 'completed'
      });

      logger.info(`Disbursement ledger entry created for loan: ${loan.loanId}`);
    } catch (error) {
      logger.error('Error handling loan activation for ledger:', error);
    }
  }

  async handlePaymentReceived(data) {
    try {
      const { loanId, amount, paymentType } = data;
      
      await this.createLedgerEntry({
        loanId,
        transactionType: 'payment',
        debitAccount: 'cash',
        creditAccount: 'loan_receivable',
        amount,
        description: `Payment received for loan ${loanId} - ${paymentType}`,
        status: 'completed'
      });

      logger.info(`Payment ledger entry created for loan: ${loanId}`);
    } catch (error) {
      logger.error('Error handling payment for ledger:', error);
    }
  }

  async getLedgerEntries(loanId) {
    try {
      const entries = await LedgerEntry.find({ loanId }).sort({ transactionDate: -1 });
      return entries;
    } catch (error) {
      logger.error(`Error retrieving ledger entries for loan ${loanId}:`, error);
      throw error;
    }
  }
}

module.exports = new LedgerService();