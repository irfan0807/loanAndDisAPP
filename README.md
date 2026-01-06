# Loan Management System (LMS)

A comprehensive backend system for managing the complete loan lifecycle using event-driven Pub/Sub architecture.

## Features

- **Event-Driven Architecture**: Pub/Sub pattern for decoupled, scalable services
- **Complete Loan Lifecycle**: From creation to activation and beyond
- **Automated Ledger Management**: Double-entry bookkeeping with automated entries
- **Multi-Channel Notifications**: Email and SMS notifications for borrowers
- **External Integrations**: Payment gateways, regulators, credit bureaus
- **Real-time Analytics**: Dashboard updates and comprehensive reporting
- **Accounting Sync**: Seamless integration with external accounting systems

## Architecture

The system is built with a modular, event-driven architecture:

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Loan Service  │───▶│    Event Bus     │◀───│ Ledger Service  │
└─────────────────┘    │    (Pub/Sub)     │    └─────────────────┘
                       └──────────────────┘
                              ▲    ▲
                              │    │
┌─────────────────┐          │    │          ┌─────────────────┐
│Notification Svc │──────────┘    └──────────│Analytics Service│
└─────────────────┘                         └─────────────────┘
                              │    │
┌─────────────────┐          │    │          ┌─────────────────┐
│ Accounting Svc  │──────────┘    └──────────│External Partners│
└─────────────────┘                         └─────────────────┘
```

## Services

### Core Services
- **LoanService**: Manages loan creation, activation, and status updates
- **LedgerService**: Handles double-entry bookkeeping and financial records
- **NotificationService**: Sends email/SMS notifications to borrowers
- **AccountingService**: Syncs with external accounting systems
- **ExternalPartnerService**: Integrates with payment gateways and regulators
- **AnalyticsService**: Tracks metrics and generates reports

### Event Flow
1. Loan created → Notifications sent
2. Loan activated → Ledger entries created → Accounting synced → Partners notified
3. All events tracked for analytics and reporting

## Quick Start

1. **Installation**
   ```bash
   npm install
   ```

2. **Environment Setup**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start the Server**
   ```bash
   npm run dev
   ```

## API Endpoints

### Loans
- `POST /api/loans` - Create new loan
- `POST /api/loans/activate` - Activate loan
- `GET /api/loans/:loanId` - Get loan details
- `GET /api/loans/:loanId/ledger` - Get loan ledger entries
- `PATCH /api/loans/:loanId/status` - Update loan status

### Analytics
- `GET /api/analytics/metrics` - Get current metrics
- `POST /api/analytics/reports/:reportType` - Generate reports

## Example Usage

### Create a Loan
```javascript
POST /api/loans
{
  "borrowerId": "borrower123",
  "amount": 50000,
  "interestRate": 8.5,
  "term": 60,
  "borrowerDetails": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "address": "123 Main St, City, State"
  }
}
```

### Activate a Loan
```javascript
POST /api/loans/activate
{
  "loanId": "loan-uuid-here"
}
```

## Event System

The system uses a centralized EventBus for communication:

```javascript
// Publishing events
eventBus.publish('loan.activated', { loan });

// Subscribing to events
eventBus.subscribe('loan.activated', handleLoanActivation);
```

## Configuration

Key environment variables:

- `MONGODB_URI` - Database connection
- `SMTP_*` - Email configuration
- `TWILIO_*` - SMS configuration
- External service URLs and API keys

## Monitoring

- Comprehensive logging with Winston
- Health check endpoint: `GET /health`
- Real-time metrics tracking
- Error handling and reporting

## Development

```bash
# Development mode with auto-reload
npm run dev

# Run tests
npm test

# Lint code
npm run lint
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Configure all external service credentials
3. Set up MongoDB cluster
4. Configure logging aggregation
5. Set up monitoring and alerts

## License

MIT