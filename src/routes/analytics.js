const express = require('express');
const AnalyticsService = require('../services/AnalyticsService');
const logger = require('../config/logger');

const router = express.Router();

// Get current metrics
router.get('/metrics', async (req, res) => {
  try {
    const metrics = AnalyticsService.getMetrics();
    
    res.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    logger.error('Error retrieving metrics:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Generate report
router.post('/reports/:reportType', async (req, res) => {
  try {
    const { reportType } = req.params;
    const filters = req.body;
    
    const report = await AnalyticsService.generateReport(reportType, filters);
    
    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Error generating report:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;