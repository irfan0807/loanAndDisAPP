const Notification = require('../models/Notification');
const eventBus = require('../events/EventBus');
const logger = require('../config/logger');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const { v4: uuidv4 } = require('uuid');

class NotificationService {
  constructor() {
    this.setupEventListeners();
    this.setupEmailTransporter();
    this.setupSMSClient();
  }

  setupEventListeners() {
    eventBus.subscribe('loan.activated', this.handleLoanActivation.bind(this));
    eventBus.subscribe('payment.due', this.handlePaymentDue.bind(this));
    eventBus.subscribe('payment.received', this.handlePaymentReceived.bind(this));
  }

  setupEmailTransporter() {
    this.emailTransporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  setupSMSClient() {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      this.smsClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    }
  }

  async sendNotification(notificationData) {
    try {
      const notification = new Notification({
        ...notificationData,
        notificationId: uuidv4()
      });

      await notification.save();

      let result;
      switch (notification.type) {
        case 'email':
          result = await this.sendEmail(notification);
          break;
        case 'sms':
          result = await this.sendSMS(notification);
          break;
        default:
          throw new Error(`Unsupported notification type: ${notification.type}`);
      }

      notification.status = result.success ? 'sent' : 'failed';
      notification.sentAt = new Date();
      await notification.save();

      eventBus.publish('notification.sent', { 
        notification: notification.toObject(),
        result
      });

      logger.info(`Notification sent: ${notification.notificationId}`);
      return notification;
    } catch (error) {
      logger.error('Error sending notification:', error);
      throw error;
    }
  }

  async sendEmail(notification) {
    try {
      const mailOptions = {
        from: process.env.FROM_EMAIL || 'noreply@lms.com',
        to: notification.recipient,
        subject: notification.subject,
        html: notification.message
      };

      await this.emailTransporter.sendMail(mailOptions);
      return { success: true };
    } catch (error) {
      logger.error('Email sending failed:', error);
      return { success: false, error: error.message };
    }
  }

  async sendSMS(notification) {
    try {
      if (!this.smsClient) {
        throw new Error('SMS client not configured');
      }

      await this.smsClient.messages.create({
        body: notification.message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: notification.recipient
      });

      return { success: true };
    } catch (error) {
      logger.error('SMS sending failed:', error);
      return { success: false, error: error.message };
    }
  }

  async handleLoanActivation(data) {
    try {
      const { loan } = data;
      
      // Send email notification
      await this.sendNotification({
        loanId: loan.loanId,
        borrowerId: loan.borrowerId,
        type: 'email',
        recipient: loan.borrowerDetails.email,
        subject: 'Loan Activated - Funds Disbursed',
        message: `
          <h2>Congratulations! Your loan has been activated</h2>
          <p>Dear ${loan.borrowerDetails.name},</p>
          <p>Your loan of $${loan.amount} has been successfully activated and funds have been disbursed.</p>
          <p><strong>Loan Details:</strong></p>
          <ul>
            <li>Loan ID: ${loan.loanId}</li>
            <li>Amount: $${loan.amount}</li>
            <li>Monthly Payment: $${loan.monthlyPayment}</li>
            <li>Maturity Date: ${loan.maturityDate}</li>
          </ul>
          <p>Thank you for choosing our services!</p>
        `
      });

      // Send SMS notification
      if (loan.borrowerDetails.phone) {
        await this.sendNotification({
          loanId: loan.loanId,
          borrowerId: loan.borrowerId,
          type: 'sms',
          recipient: loan.borrowerDetails.phone,
          message: `Your loan ${loan.loanId} of $${loan.amount} has been activated. Monthly payment: $${loan.monthlyPayment}. Thank you!`
        });
      }
    } catch (error) {
      logger.error('Error handling loan activation notifications:', error);
    }
  }

  async handlePaymentDue(data) {
    try {
      const { loan, dueDate, amount } = data;
      
      await this.sendNotification({
        loanId: loan.loanId,
        borrowerId: loan.borrowerId,
        type: 'email',
        recipient: loan.borrowerDetails.email,
        subject: 'Payment Due Reminder',
        message: `
          <h2>Payment Due Reminder</h2>
          <p>Dear ${loan.borrowerDetails.name},</p>
          <p>This is a friendly reminder that your loan payment is due.</p>
          <p><strong>Payment Details:</strong></p>
          <ul>
            <li>Loan ID: ${loan.loanId}</li>
            <li>Amount Due: $${amount}</li>
            <li>Due Date: ${dueDate}</li>
          </ul>
          <p>Please ensure payment is made on time to avoid late fees.</p>
        `
      });
    } catch (error) {
      logger.error('Error handling payment due notifications:', error);
    }
  }

  async handlePaymentReceived(data) {
    try {
      const { loan, amount, paymentDate } = data;
      
      await this.sendNotification({
        loanId: loan.loanId,
        borrowerId: loan.borrowerId,
        type: 'email',
        recipient: loan.borrowerDetails.email,
        subject: 'Payment Received Confirmation',
        message: `
          <h2>Payment Received</h2>
          <p>Dear ${loan.borrowerDetails.name},</p>
          <p>We have successfully received your payment.</p>
          <p><strong>Payment Details:</strong></p>
          <ul>
            <li>Loan ID: ${loan.loanId}</li>
            <li>Amount: $${amount}</li>
            <li>Payment Date: ${paymentDate}</li>
          </ul>
          <p>Thank you for your payment!</p>
        `
      });
    } catch (error) {
      logger.error('Error handling payment received notifications:', error);
    }
  }
}

module.exports = new NotificationService();