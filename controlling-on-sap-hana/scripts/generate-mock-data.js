const fs = require('fs');
const path = require('path');

// Configuration
const DAYS = 90;
const NUM_ROWS = 15000;
const startDate = new Date('2024-11-01');

// Master data
const costCenters = [
  'CC-1001', 'CC-1002', 'CC-1003', 'CC-1004', 'CC-1005', 'CC-1006', 'CC-1007', 'CC-1008', 
  'CC-2001', 'CC-2002', 'CC-2003', 'CC-2004', 'CC-2005', 'CC-2006', 'CC-2007', 'CC-2008',
  'CC-3001', 'CC-3002', 'CC-3003', 'CC-3004', 'CC-3005', 'CC-3006', 'CC-3007', 'CC-3008',
  'CC-4001', 'CC-4002', 'CC-4003', 'CC-4004', 'CC-4005', 'CC-4006', 'CC-4007', 'CC-4008',
  'CC-5001', 'CC-5002', 'CC-5003', 'CC-5004', 'CC-5005', 'CC-5006', 'CC-5007', 'CC-5008'
];

const vendors = [
  'SAP SE', 'Microsoft Corp', 'Oracle Corp', 'IBM Corp', 'Amazon Web Services',
  'Google Cloud', 'Salesforce Inc', 'Adobe Systems', 'ServiceNow Inc', 'Workday Inc',
  'Atlassian Corp', 'Slack Technologies', 'Zoom Video', 'DocuSign Inc', 'Snowflake Inc',
  'MongoDB Inc', 'Databricks Inc', 'Palantir Technologies', 'Unity Software', 'CrowdStrike',
  'Okta Inc', 'Splunk Inc', 'New Relic Inc', 'Datadog Inc', 'Elastic NV',
  'Confluent Inc', 'HashiCorp Inc', 'GitLab Inc', 'JFrog Ltd', 'PagerDuty Inc',
  'Twilio Inc', 'SendGrid Inc', 'Mailchimp Inc', 'HubSpot Inc', 'Marketo Inc',
  'Zendesk Inc', 'Freshworks Inc', 'Intercom Inc', 'Drift Inc', 'Segment Inc',
  'Amplitude Inc', 'Mixpanel Inc', 'Heap Inc', 'FullStory Inc', 'LogRocket Inc',
  'Sentry Inc', 'Bugsnag Inc', 'Rollbar Inc', 'LaunchDarkly', 'Optimizely Inc',
  'VWO Inc', 'Hotjar Ltd', 'Crazy Egg Inc', 'Mouseflow ApS', 'ClickTale Ltd',
  'UserVoice Inc', 'Userback Pty', 'Usabilla BV', 'UserTesting Inc', 'Maze Design Inc',
  'Figma Inc', 'Sketch BV', 'InVision Corp', 'Abstract Inc', 'Zeplin Inc',
  'Notion Labs', 'Airtable Inc', 'Monday.com Ltd', 'Asana Inc', 'Trello Inc',
  'Linear Inc', 'Height Inc', 'ClickUp Inc', 'Todoist Inc', 'Any.do Inc'
];

const categories = [
  'Software Licenses', 'Cloud Services', 'Professional Services', 'Hardware',
  'Maintenance & Support', 'Training & Certification', 'Travel & Entertainment',
  'Office Supplies', 'Telecommunications', 'Marketing & Advertising',
  'Legal & Compliance', 'Security Services'
];

// Weighted selection functions
function weightedRandom(items, weights) {
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let random = Math.random() * totalWeight;
  
  for (let i = 0; i < items.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return items[i];
    }
  }
  return items[items.length - 1];
}

function getRandomDate(startDate, days) {
  const date = new Date(startDate);
  date.setDate(date.getDate() + Math.floor(Math.random() * days));
  return date.toISOString().split('T')[0];
}

function generateMockData() {
  const data = [];
  
  // Create vendor weights (Pareto distribution - 80/20 rule)
  const vendorWeights = vendors.map((_, i) => {
    if (i < 16) return 5; // Top 20% get 80% of weight
    return 1; // Bottom 80% get 20% of weight
  });
  
  // Create cost center weights (some centers have more activity)
  const costCenterWeights = costCenters.map((_, i) => {
    if (i < 8) return 3; // Some centers are more active
    return 1;
  });
  
  for (let i = 0; i < NUM_ROWS; i++) {
    const date = getRandomDate(startDate, DAYS);
    const costCenter = weightedRandom(costCenters, costCenterWeights);
    const vendor = weightedRandom(vendors, vendorWeights);
    const category = categories[Math.floor(Math.random() * categories.length)];
    
    // Base quantities and prices
    const planQty = Math.floor(Math.random() * 100) + 1; // 1-100
    const planPrice = Math.round((Math.random() * 500 + 10) * 100) / 100; // €10-€510
    
    // Create variance scenarios
    let actualQty = planQty;
    let actualPrice = planPrice;
    
    // 70% of records have minor variance
    if (Math.random() < 0.7) {
      actualQty = Math.floor(planQty * (0.8 + Math.random() * 0.4)); // ±20%
      actualPrice = Math.round(planPrice * (0.95 + Math.random() * 0.1) * 100) / 100; // ±5%
    }
    // 20% have moderate variance
    else if (Math.random() < 0.9) {
      actualQty = Math.floor(planQty * (0.5 + Math.random() * 1.0)); // -50% to +50%
      actualPrice = Math.round(planPrice * (0.8 + Math.random() * 0.4) * 100) / 100; // ±20%
    }
    // 10% have significant variance (price shocks, quantity changes)
    else {
      actualQty = Math.floor(planQty * (0.1 + Math.random() * 2.0)); // -90% to +100%
      actualPrice = Math.round(planPrice * (0.5 + Math.random() * 1.5) * 100) / 100; // ±50%
    }
    
    // Ensure no zero quantities
    actualQty = Math.max(1, actualQty);
    
    // Create price shock for one vendor in a specific week (realistic scenario)
    if (vendor === 'Oracle Corp' && date >= '2024-12-09' && date <= '2024-12-15') {
      actualPrice = Math.round(planPrice * 1.4 * 100) / 100; // 40% price increase
    }
    
    // Create major variance spike for specific cost centers
    if ((costCenter === 'CC-1001' || costCenter === 'CC-2003') && 
        date >= '2024-12-01' && date <= '2024-12-07') {
      actualQty = Math.floor(planQty * 2.5); // Major quantity increase
    }
    
    const actualCost = Math.round(actualQty * actualPrice * 100) / 100;
    const planCost = Math.round(planQty * planPrice * 100) / 100;
    
    data.push({
      date,
      cost_center: costCenter,
      vendor,
      category,
      actual_cost_eur: actualCost,
      plan_cost_eur: planCost,
      actual_qty: actualQty,
      plan_qty: planQty,
      actual_price_eur: actualPrice,
      plan_price_eur: planPrice
    });
  }
  
  // Sort by date for better visualization
  data.sort((a, b) => a.date.localeCompare(b.date));
  
  return data;
}

function main() {
  console.log('Generating mock SAP HANA controlling data...');
  console.log(`Configuration: ${NUM_ROWS} rows, ${DAYS} days, starting from ${startDate.toISOString().split('T')[0]}`);
  
  const data = generateMockData();
  
  // Write JSON file
  const jsonPath = path.join(__dirname, '../data/mock.json');
  fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2));
  
  // Write CSV file
  const csvPath = path.join(__dirname, '../data/mock.csv');
  const csvHeader = 'date,cost_center,vendor,category,actual_cost_eur,plan_cost_eur,actual_qty,plan_qty,actual_price_eur,plan_price_eur\n';
  const csvData = data.map(row => 
    `${row.date},${row.cost_center},"${row.vendor}",${row.category},${row.actual_cost_eur},${row.plan_cost_eur},${row.actual_qty},${row.plan_qty},${row.actual_price_eur},${row.plan_price_eur}`
  ).join('\n');
  
  fs.writeFileSync(csvPath, csvHeader + csvData);
  
  console.log(`✅ Generated ${data.length} rows of mock data`);
  console.log(`📁 Files created:`);
  console.log(`   - ${jsonPath}`);
  console.log(`   - ${csvPath}`);
  
  // Print some statistics
  const uniqueCostCenters = new Set(data.map(d => d.cost_center)).size;
  const uniqueVendors = new Set(data.map(d => d.vendor)).size;
  const uniqueCategories = new Set(data.map(d => d.category)).size;
  const dateRange = {
    min: Math.min(...data.map(d => new Date(d.date).getTime())),
    max: Math.max(...data.map(d => new Date(d.date).getTime()))
  };
  
  console.log(`📊 Data overview:`);
  console.log(`   - Cost Centers: ${uniqueCostCenters}`);
  console.log(`   - Vendors: ${uniqueVendors}`);
  console.log(`   - Categories: ${uniqueCategories}`);
  console.log(`   - Date range: ${new Date(dateRange.min).toISOString().split('T')[0]} to ${new Date(dateRange.max).toISOString().split('T')[0]}`);
  
  const totalActual = data.reduce((sum, d) => sum + d.actual_cost_eur, 0);
  const totalPlan = data.reduce((sum, d) => sum + d.plan_cost_eur, 0);
  const totalVariance = totalActual - totalPlan;
  
  console.log(`💰 Financial summary:`);
  console.log(`   - Total Actual: €${totalActual.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`);
  console.log(`   - Total Plan: €${totalPlan.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`);
  console.log(`   - Total Variance: €${totalVariance.toLocaleString('de-DE', { minimumFractionDigits: 2 })} (${((totalVariance / totalPlan) * 100).toFixed(1)}%)`);
}

if (require.main === module) {
  main();
}

module.exports = { generateMockData };