const eventBus = require('../events/EventBus');
const logger = require('../config/logger');
const axios = require('axios');

class AnalyticsService {
  constructor() {
    this.setupEventListeners();
    this.analyticsUrl = process.env.ANALYTICS_URL || 'http://localhost:3006';
    this.metrics = {
      totalLoansCreated: 0,
      totalLoansActivated: 0,
      totalDisbursed: 0,
      avgLoanAmount: 0
    };
  }

  setupEventListeners() {
    eventBus.subscribe('loan.created', this.trackLoanCreation.bind(this));
    eventBus.subscribe('loan.activated', this.trackLoanActivation.bind(this));
    eventBus.subscribe('payment.received', this.trackPayment.bind(this));
    eventBus.subscribe('ledger.entry.created', this.trackLedgerActivity.bind(this));
  }

  async trackLoanCreation(data) {
    try {
      const { loan } = data;
      
      const analyticsData = {
        eventType: 'loan_created',
        timestamp: new Date(),
        loanId: loan.loanId,
        borrowerId: loan.borrowerId,
        amount: loan.amount,
        interestRate: loan.interestRate,
        term: loan.term,
        metadata: {
          borrowerLocation: loan.borrowerDetails.address,
          applicationSource: 'web'
        }
      };

      await this.sendToAnalytics(analyticsData);
      this.metrics.totalLoansCreated++;
      
      logger.info(`Loan creation tracked: ${loan.loanId}`);
    } catch (error) {
      logger.error('Error tracking loan creation:', error);
    }
  }

  async trackLoanActivation(data) {
    try {
      const { loan } = data;
      
      const analyticsData = {
        eventType: 'loan_activated',
        timestamp: new Date(),
        loanId: loan.loanId,
        borrowerId: loan.borrowerId,
        amount: loan.amount,
        disbursementDate: loan.disbursementDate,
        maturityDate: loan.maturityDate,
        monthlyPayment: loan.monthlyPayment
      };

      await this.sendToAnalytics(analyticsData);
      this.metrics.totalLoansActivated++;
      this.metrics.totalDisbursed += loan.amount;
      this.updateAverageAmount();
      
      // Send real-time dashboard update
      eventBus.publish('dashboard.update', {
        type: 'loan_activation',
        data: {
          loanId: loan.loanId,
          amount: loan.amount,
          metrics: this.metrics
        }
      });

      logger.info(`Loan activation tracked: ${loan.loanId}`);
    } catch (error) {
      logger.error('Error tracking loan activation:', error);
    }
  }

  async trackPayment(data) {
    try {
      const { loanId, amount, paymentType, borrowerId } = data;
      
      const analyticsData = {
        eventType: 'payment_received',
        timestamp: new Date(),
        loanId,
        borrowerId,
        amount,
        paymentType,
        metadata: {
          paymentMethod: data.paymentMethod || 'bank_transfer'
        }
      };

      await this.sendToAnalytics(analyticsData);
      
      eventBus.publish('dashboard.update', {
        type: 'payment_received',
        data: {
          loanId,
          amount,
          timestamp: new Date()
        }
      });

      logger.info(`Payment tracked: ${loanId}`);
    } catch (error) {
      logger.error('Error tracking payment:', error);
    }
  }

  async trackLedgerActivity(data) {
    try {
      const { entry } = data;
      
      const analyticsData = {
        eventType: 'ledger_entry',
        timestamp: new Date(),
        entryId: entry.entryId,
        loanId: entry.loanId,
        transactionType: entry.transactionType,
        amount: entry.amount,
        accounts: {
          debit: entry.debitAccount,
          credit: entry.creditAccount
        }
      };

      await this.sendToAnalytics(analyticsData);
      logger.info(`Ledger activity tracked: ${entry.entryId}`);
    } catch (error) {
      logger.error('Error tracking ledger activity:', error);
    }
  }

  async sendToAnalytics(data) {
    try {
      await axios.post(`${this.analyticsUrl}/api/events`, data, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.ANALYTICS_API_KEY}`
        },
        timeout: 5000
      });
    } catch (error) {
      // Don't let analytics failures affect core business logic
      logger.warn('Analytics service unavailable:', error.message);
    }
  }

  updateAverageAmount() {
    if (this.metrics.totalLoansActivated > 0) {
      this.metrics.avgLoanAmount = this.metrics.totalDisbursed / this.metrics.totalLoansActivated;
    }
  }

  getMetrics() {
    return this.metrics;
  }

  async generateReport(reportType, filters = {}) {
    try {
      const response = await axios.post(`${this.analyticsUrl}/api/reports/${reportType}`, {
        filters,
        timestamp: new Date()
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.ANALYTICS_API_KEY}`
        }
      });

      return response.data;
    } catch (error) {
      logger.error('Error generating analytics report:', error);
      throw error;
    }
  }
}

module.exports = new AnalyticsService();