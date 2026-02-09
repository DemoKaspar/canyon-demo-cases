# SAP HANA Controlling Dashboard

A lightweight analytics dashboard for controlling teams that provides essential cost variance analysis without requiring a dedicated BI tool. Built with Next.js, TypeScript, Tailwind CSS, and Recharts for a modern, fast user experience.

## 🎯 Demo Story (3-Minute Presentation)

### **The Business Problem**
*"You're the controlling manager at a mid-size company using SAP HANA for your ERP data. Your team needs to analyze cost variances across departments and vendors, but you don't have a dedicated BI tool like SAP Analytics Cloud. Spreadsheet exports are time-consuming and can't handle real-time analysis. You need something fast, interactive, and purpose-built for controlling workflows."*

### **The Solution Overview** (30 seconds)
*"This dashboard connects directly to SAP HANA and provides exactly what controlling teams need: real-time variance analysis, drill-down capabilities, and the ability to separate price vs volume effects on your budget deviations."*

### **Live Demo Walkthrough** (2 minutes)

**1. KPI Overview (15 seconds)**
- *"At the top, you immediately see your key metrics: €197M actual vs €195M planned spend, with a 1.2% variance."*
- *"The dashboard automatically calculates price vs volume impact - here we see €2.3M in price increases offset by volume changes."*

**2. Interactive Filtering (20 seconds)**
- *"Filter by date range, cost center, vendor, or category in real-time."*
- *"Let's look at just Q4 data..."* [Demo: Select date range]
- *"Or focus on Software spend..."* [Demo: Category filter]

**3. Trend Analysis (15 seconds)**
- *"The trend chart shows daily actual vs planned spending over time."*
- *"You can spot the Oracle price spike in mid-December - that's the €300K price variance we're investigating."*

**4. Cost Center Drilldown (30 seconds)**
- *"Click any cost center bar to drill down."* [Demo: Click CC-1001]
- *"Now I see exactly which vendors and categories are driving the variance in this department."*
- *"SAP licenses went over budget, but telecommunications came in under - I can investigate both immediately."*

**5. Price vs Volume Analysis (20 seconds)**
- *"This breakdown shows whether variances come from price changes or quantity changes."*
- *"Price impact: €2.1M - mostly from vendor rate increases"*
- *"Volume impact: €200K - some departments used more services than planned."*

**6. Vendor Deep-Dive (20 seconds)**
- *"The vendor table shows exactly which suppliers are driving variances."*
- *"Oracle Corp: €300K over budget due to a 40% price increase on existing licenses."*
- *"I can immediately see both the financial impact and the root cause for my monthly controlling report."*

### **Key Value Propositions** (30 seconds)
- **Speed**: *"No waiting for IT to export data - real-time HANA connection"*
- **Focus**: *"Built specifically for controlling workflows, not generic BI"*
- **Insight**: *"Separates price vs volume effects - critical for budget analysis"*
- **Drilldown**: *"Click from summary to detail without losing context"*
- **Cost-effective**: *"No expensive BI licenses needed"*

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- SAP HANA database (optional - demo mode available)

### Installation & Setup

```bash
# Clone and install dependencies
git clone <repository-url>
cd sap-hana-controlling-dashboard
npm install

# Generate mock data (for demo mode)
npm run generate-data

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the dashboard.

### Environment Configuration

Create a `.env.local` file in the root directory:

```bash
# Data source mode: 'mock' or 'hana'
DATA_MODE=mock

# SAP HANA Configuration (only needed when DATA_MODE=hana)
HANA_HOST=your-hana-server.com
HANA_PORT=30015
HANA_USER=your-username
HANA_PASSWORD=your-password
HANA_SCHEMA=CONTROLLING
```

## 📊 Features

### Core Analytics Capabilities
- **KPI Dashboard**: Actual vs Plan totals, variance (€ and %), price/volume impact
- **Trend Analysis**: Daily/weekly time series of actual vs planned spend
- **Cost Center Analysis**: Variance breakdown by organizational unit with drill-down
- **Vendor Analysis**: Top vendors by variance impact with price/volume split
- **Category Analysis**: Spend analysis by procurement category
- **Interactive Filtering**: Real-time filtering by date, cost center, vendor, category

### Advanced Features
- **Price vs Volume Variance**: Separate price effects from quantity effects
- **Drill-down Navigation**: Click cost centers to see vendor/category details
- **Real-time Calculations**: All metrics calculated on-demand from source data
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Mock Data Mode**: Full demo functionality without HANA connection

## 🗃️ Data Model

The dashboard uses a standardized controlling data model:

```typescript
interface DataRow {
  date: string;              // YYYY-MM-DD format
  cost_center: string;       // Organizational unit (e.g., 'CC-1001')
  vendor: string;            // Supplier name
  category: string;          // Spend category (e.g., 'Software Licenses')
  actual_cost_eur: number;   // Actual spend in EUR
  plan_cost_eur: number;     // Planned spend in EUR  
  actual_qty: number;        // Actual quantity
  plan_qty: number;          // Planned quantity
  actual_price_eur: number;  // Actual unit price
  plan_price_eur: number;    // Planned unit price
}
```

### Price vs Volume Variance Calculation

The dashboard implements standard controlling variance analysis:

- **Price Variance** = (Actual Price - Plan Price) × Actual Quantity
- **Volume Variance** = (Actual Quantity - Plan Quantity) × Plan Price  
- **Total Variance** = Price Variance + Volume Variance

## 🔧 Architecture

### Tech Stack
- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Recharts**: Data visualization library

### Project Structure
```
src/
├── app/                 # Next.js App Router pages
│   ├── page.tsx        # Main dashboard page
│   └── api/            # API route handlers
├── components/         # Reusable UI components
├── lib/               # Core business logic
│   ├── types.ts       # TypeScript definitions
│   ├── metrics.ts     # Calculations and aggregations
│   └── hana.ts        # Data connectors
scripts/               # Utilities
└── data/             # Generated mock data
```

## 🔌 SAP HANA Integration

### Database Setup

Execute this DDL in your SAP HANA system:

```sql
-- Create controlling schema and table
CREATE SCHEMA CONTROLLING;

CREATE TABLE CONTROLLING.CONTROLLING_DATA (
    ID BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    POSTING_DATE DATE NOT NULL,
    COST_CENTER NVARCHAR(20) NOT NULL,
    VENDOR NVARCHAR(100) NOT NULL,
    CATEGORY NVARCHAR(50) NOT NULL,
    ACTUAL_COST_EUR DECIMAL(15,2) NOT NULL,
    PLAN_COST_EUR DECIMAL(15,2) NOT NULL,
    ACTUAL_QTY INTEGER NOT NULL,
    PLAN_QTY INTEGER NOT NULL,
    ACTUAL_PRICE_EUR DECIMAL(10,2) NOT NULL,
    PLAN_PRICE_EUR DECIMAL(10,2) NOT NULL,
    CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UPDATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Performance indexes
CREATE INDEX IDX_CONTROLLING_DATE ON CONTROLLING.CONTROLLING_DATA(POSTING_DATE);
CREATE INDEX IDX_CONTROLLING_CC ON CONTROLLING.CONTROLLING_DATA(COST_CENTER);
CREATE INDEX IDX_CONTROLLING_VENDOR ON CONTROLLING.CONTROLLING_DATA(VENDOR);
```

### Connection Setup

Install the SAP HANA client library:

```bash
npm install @sap/hana-client
```

Set environment variables:
```bash
DATA_MODE=hana
HANA_HOST=your-hana-server.com
HANA_PORT=30015
HANA_USER=your-username  
HANA_PASSWORD=your-password
HANA_SCHEMA=CONTROLLING
```

## 🧪 Testing

### Run Unit Tests
```bash
npm test                # Run once
npm run test:watch      # Watch mode for development
```

### Test Coverage
- **Metrics Logic**: Complete test coverage for all calculation functions
- **Data Filtering**: Comprehensive filter combination testing  
- **Edge Cases**: Empty data, invalid inputs, boundary conditions
- **Type Safety**: Full TypeScript coverage prevents runtime errors

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

## 📖 API Documentation

### Available Endpoints

- **GET `/api/summary`** - Returns KPI summary including variance analysis
- **GET `/api/trend`** - Returns time-series data for trend charts
- **GET `/api/by-cost-center`** - Returns variance analysis grouped by cost center
- **GET `/api/top-vendors`** - Returns vendors ranked by variance impact
- **GET `/api/drilldown`** - Returns detailed analysis for specific cost center
- **GET `/api/filter-options`** - Returns available filter values

## 🆘 Troubleshooting

### Common Issues

**"Mock data file not found"**
```bash
npm run generate-data
```

**HANA connection fails**
- Verify network connectivity to HANA server
- Check credentials and schema name
- Ensure user has SELECT permissions on CONTROLLING schema

**Charts not rendering**  
- Ensure Recharts is properly installed: `npm install recharts`
- Check browser console for JavaScript errors

---

*Built for controlling teams who need fast, focused analytics without the complexity of enterprise BI tools.*
