const eventBus = require('../events/EventBus');
const logger = require('../config/logger');
const axios = require('axios');

class AccountingService {
  constructor() {
    this.setupEventListeners();
    this.accountingSystemUrl = process.env.ACCOUNTING_SYSTEM_URL || 'http://localhost:3002';
  }

  setupEventListeners() {
    eventBus.subscribe('ledger.entry.created', this.syncLedgerEntry.bind(this));
    eventBus.subscribe('loan.activated', this.syncLoanActivation.bind(this));
  }

  async syncLedgerEntry(data) {
    try {
      const { entry } = data;
      
      const accountingData = {
        transactionId: entry.entryId,
        loanId: entry.loanId,
        debitAccount: entry.debitAccount,
        creditAccount: entry.creditAccount,
        amount: entry.amount,
        description: entry.description,
        transactionDate: entry.transactionDate,
        type: entry.transactionType
      };

      // Sync with external accounting system
      await this.callAccountingAPI('/api/transactions', accountingData);
      
      eventBus.publish('accounting.synced', {
        entryId: entry.entryId,
        status: 'success'
      });

      logger.info(`Accounting sync completed for entry: ${entry.entryId}`);
    } catch (error) {
      logger.error('Error syncing with accounting system:', error);
      
      eventBus.publish('accounting.sync.failed', {
        entryId: data.entry.entryId,
        error: error.message
      });
    }
  }

  async syncLoanActivation(data) {
    try {
      const { loan } = data;
      
      const loanData = {
        loanId: loan.loanId,
        borrowerId: loan.borrowerId,
        principal: loan.amount,
        interestRate: loan.interestRate,
        term: loan.term,
        status: loan.status,
        disbursementDate: loan.disbursementDate,
        maturityDate: loan.maturityDate
      };

      await this.callAccountingAPI('/api/loans', loanData);
      
      logger.info(`Loan activation synced with accounting: ${loan.loanId}`);
    } catch (error) {
      logger.error('Error syncing loan activation with accounting:', error);
    }
  }

  async callAccountingAPI(endpoint, data) {
    try {
      const response = await axios.post(`${this.accountingSystemUrl}${endpoint}`, data, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.ACCOUNTING_API_KEY}`
        },
        timeout: 10000
      });

      return response.data;
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        logger.warn('Accounting system unavailable, will retry later');
        // Implement retry logic here
      }
      throw error;
    }
  }

  async generateFinancialReport(startDate, endDate) {
    try {
      const response = await this.callAccountingAPI('/api/reports/financial', {
        startDate,
        endDate,
        reportType: 'loan_portfolio'
      });

      return response;
    } catch (error) {
      logger.error('Error generating financial report:', error);
      throw error;
    }
  }
}

module.exports = new AccountingService();