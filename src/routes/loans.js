const express = require('express');
const Joi = require('joi');
const LoanService = require('../services/LoanService');
const LedgerService = require('../services/LedgerService');
const logger = require('../config/logger');

const router = express.Router();

// Validation schemas
const createLoanSchema = Joi.object({
  borrowerId: Joi.string().required(),
  amount: Joi.number().positive().required(),
  interestRate: Joi.number().positive().max(50).required(),
  term: Joi.number().integer().positive().max(360).required(),
  borrowerDetails: Joi.object({
    name: Joi.string().required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^\+?[\d\s-()]+$/).required(),
    address: Joi.string().required()
  }).required()
});

const activateLoanSchema = Joi.object({
  loanId: Joi.string().required()
});

// Create new loan
router.post('/', async (req, res) => {
  try {
    const { error, value } = createLoanSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details
      });
    }

    const loan = await LoanService.createLoan(value);
    
    res.status(201).json({
      success: true,
      message: 'Loan created successfully',
      data: loan
    });
  } catch (error) {
    logger.error('Error creating loan:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Activate loan
router.post('/activate', async (req, res) => {
  try {
    const { error, value } = activateLoanSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details
      });
    }

    const loan = await LoanService.activateLoan(value.loanId);
    
    res.json({
      success: true,
      message: 'Loan activated successfully',
      data: loan
    });
  } catch (error) {
    logger.error('Error activating loan:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Get loan details
router.get('/:loanId', async (req, res) => {
  try {
    const loan = await LoanService.getLoan(req.params.loanId);
    
    res.json({
      success: true,
      data: loan
    });
  } catch (error) {
    logger.error('Error retrieving loan:', error);
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
});

// Get loan ledger entries
router.get('/:loanId/ledger', async (req, res) => {
  try {
    const entries = await LedgerService.getLedgerEntries(req.params.loanId);
    
    res.json({
      success: true,
      data: entries
    });
  } catch (error) {
    logger.error('Error retrieving ledger entries:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Update loan status
router.patch('/:loanId/status', async (req, res) => {
  try {
    const { status } = req.body;
    const loan = await LoanService.updateLoanStatus(req.params.loanId, status);
    
    res.json({
      success: true,
      message: 'Loan status updated successfully',
      data: loan
    });
  } catch (error) {
    logger.error('Error updating loan status:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;