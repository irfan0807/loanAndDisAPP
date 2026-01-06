const Loan = require('../models/Loan');
const eventBus = require('../events/EventBus');
const logger = require('../config/logger');
const { v4: uuidv4 } = require('uuid');

class LoanService {
  async createLoan(loanData) {
    try {
      const loan = new Loan({
        ...loanData,
        loanId: uuidv4(),
        monthlyPayment: this.calculateMonthlyPayment(
          loanData.amount,
          loanData.interestRate,
          loanData.term
        )
      });

      await loan.save();
      
      eventBus.publish('loan.created', { loan: loan.toObject() });
      logger.info(`Loan created: ${loan.loanId}`);
      
      return loan;
    } catch (error) {
      logger.error('Error creating loan:', error);
      throw error;
    }
  }

  async activateLoan(loanId) {
    try {
      const loan = await Loan.findOne({ loanId });
      if (!loan) {
        throw new Error('Loan not found');
      }

      if (loan.status !== 'approved') {
        throw new Error('Only approved loans can be activated');
      }

      loan.status = 'active';
      loan.disbursementDate = new Date();
      loan.maturityDate = new Date(Date.now() + loan.term * 30 * 24 * 60 * 60 * 1000);
      
      await loan.save();

      eventBus.publish('loan.activated', { loan: loan.toObject() });
      logger.info(`Loan activated: ${loanId}`);
      
      return loan;
    } catch (error) {
      logger.error(`Error activating loan ${loanId}:`, error);
      throw error;
    }
  }

  async getLoan(loanId) {
    try {
      const loan = await Loan.findOne({ loanId });
      if (!loan) {
        throw new Error('Loan not found');
      }
      return loan;
    } catch (error) {
      logger.error(`Error retrieving loan ${loanId}:`, error);
      throw error;
    }
  }

  async updateLoanStatus(loanId, status) {
    try {
      const loan = await Loan.findOneAndUpdate(
        { loanId },
        { status, updatedAt: Date.now() },
        { new: true }
      );

      if (!loan) {
        throw new Error('Loan not found');
      }

      eventBus.publish('loan.status.updated', { 
        loan: loan.toObject(),
        previousStatus: loan.status,
        newStatus: status
      });
      
      return loan;
    } catch (error) {
      logger.error(`Error updating loan status ${loanId}:`, error);
      throw error;
    }
  }

  calculateMonthlyPayment(principal, annualRate, termInMonths) {
    const monthlyRate = annualRate / 100 / 12;
    const payment = (principal * monthlyRate * Math.pow(1 + monthlyRate, termInMonths)) / 
                   (Math.pow(1 + monthlyRate, termInMonths) - 1);
    return Math.round(payment * 100) / 100;
  }
}

module.exports = new LoanService();