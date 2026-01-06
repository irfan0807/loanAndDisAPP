const eventBus = require('../events/EventBus');
const logger = require('../config/logger');
const axios = require('axios');

class ExternalPartnerService {
  constructor() {
    this.setupEventListeners();
    this.partners = {
      paymentGateway: {
        url: process.env.PAYMENT_GATEWAY_URL || 'http://localhost:3003',
        apiKey: process.env.PAYMENT_GATEWAY_API_KEY
      },
      regulator: {
        url: process.env.REGULATOR_URL || 'http://localhost:3004',
        apiKey: process.env.REGULATOR_API_KEY
      },
      creditBureau: {
        url: process.env.CREDIT_BUREAU_URL || 'http://localhost:3005',
        apiKey: process.env.CREDIT_BUREAU_API_KEY
      }
    };
  }

  setupEventListeners() {
    eventBus.subscribe('loan.activated', this.notifyPartners.bind(this));
    eventBus.subscribe('payment.received', this.notifyPaymentGateway.bind(this));
    eventBus.subscribe('loan.defaulted', this.reportToRegulator.bind(this));
  }

  async notifyPartners(data) {
    try {
      const { loan } = data;
      
      // Notify payment gateway about active loan
      await this.notifyPaymentGateway({
        loanId: loan.loanId,
        borrowerId: loan.borrowerId,
        amount: loan.amount,
        status: 'active',
        monthlyPayment: loan.monthlyPayment
      });

      // Report to regulator
      await this.reportToRegulator({
        loanId: loan.loanId,
        amount: loan.amount,
        borrowerId: loan.borrowerId,
        disbursementDate: loan.disbursementDate,
        reportType: 'loan_activation'
      });

      // Update credit bureau
      await this.updateCreditBureau({
        borrowerId: loan.borrowerId,
        loanId: loan.loanId,
        creditAction: 'loan_disbursed',
        amount: loan.amount
      });

      logger.info(`External partners notified for loan: ${loan.loanId}`);
    } catch (error) {
      logger.error('Error notifying external partners:', error);
    }
  }

  async notifyPaymentGateway(data) {
    try {
      const response = await axios.post(
        `${this.partners.paymentGateway.url}/api/loans/update`,
        data,
        {
          headers: {
            'Authorization': `Bearer ${this.partners.paymentGateway.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      eventBus.publish('partner.notification.sent', {
        partner: 'payment_gateway',
        loanId: data.loanId,
        status: 'success'
      });

      logger.info(`Payment gateway notified for loan: ${data.loanId}`);
      return response.data;
    } catch (error) {
      logger.error('Error notifying payment gateway:', error);
      
      eventBus.publish('partner.notification.failed', {
        partner: 'payment_gateway',
        loanId: data.loanId,
        error: error.message
      });
    }
  }

  async reportToRegulator(data) {
    try {
      const response = await axios.post(
        `${this.partners.regulator.url}/api/reports/loan`,
        data,
        {
          headers: {
            'Authorization': `Bearer ${this.partners.regulator.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 15000
        }
      );

      eventBus.publish('regulator.reported', {
        loanId: data.loanId,
        reportType: data.reportType,
        status: 'success'
      });

      logger.info(`Regulator reported for loan: ${data.loanId}`);
      return response.data;
    } catch (error) {
      logger.error('Error reporting to regulator:', error);
    }
  }

  async updateCreditBureau(data) {
    try {
      const response = await axios.post(
        `${this.partners.creditBureau.url}/api/credit/update`,
        data,
        {
          headers: {
            'Authorization': `Bearer ${this.partners.creditBureau.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      logger.info(`Credit bureau updated for borrower: ${data.borrowerId}`);
      return response.data;
    } catch (error) {
      logger.error('Error updating credit bureau:', error);
    }
  }
}

module.exports = new ExternalPartnerService();