import 'dotenv/config';
import { 
  calculateFinancialMetrics, 
  getFinancialSummary, 
  getSpendingAnalysis, 
  getBudgetRecommendations, 
  getFinancialHealthScore, 
  getRecommendationsList, 
  detectAnomalies, 
  getChatResponse, 
  autoCategorize 
} from './services/aiService.js';

// Setup Mock Transactions Data for testing
const mockTransactions = [
  // Income
  { description: 'Salary Deposit', amount: 5000, category: 'Salary', date: '2026-08-01T10:00:00.000Z', type: 'income' },
  { description: 'Freelance Design', amount: 800, category: 'Freelance', date: '2026-08-15T15:00:00.000Z', type: 'income' },
  
  // Expenses (Normal)
  { description: 'Weekly Groceries', amount: 150, category: 'Food', date: '2026-08-03T11:00:00.000Z', type: 'expense' },
  { description: 'Weekly Groceries 2', amount: 120, category: 'Food', date: '2026-08-10T11:00:00.000Z', type: 'expense' },
  { description: 'Weekly Groceries 3', amount: 130, category: 'Food', date: '2026-08-17T11:00:00.000Z', type: 'expense' },
  { description: 'Apartment Rent', amount: 1200, category: 'Housing', date: '2026-08-01T08:00:00.000Z', type: 'expense' },
  { description: 'Electric Bill', amount: 95, category: 'Utilities', date: '2026-08-05T09:00:00.000Z', type: 'expense' },
  { description: 'Netflix Premium', amount: 15, category: 'Entertainment', date: '2026-08-01T00:00:00.000Z', type: 'expense' },
  { description: 'Spotify Duo', amount: 10, category: 'Entertainment', date: '2026-08-02T00:00:00.000Z', type: 'expense' },
  { description: 'Fuel Refill', amount: 45, category: 'Transport', date: '2026-08-06T14:00:00.000Z', type: 'expense' },
  { description: 'Dinner Outing', amount: 80, category: 'Food', date: '2026-08-08T20:00:00.000Z', type: 'expense' },
  { description: 'Shopping Mall', amount: 200, category: 'Shopping', date: '2026-08-12T16:00:00.000Z', type: 'expense' },
  
  // Expenses (Anomalous)
  { description: 'Mega Luxury Dining Spend', amount: 950, category: 'Food', date: '2026-08-20T21:00:00.000Z', type: 'expense' },
  
  // Previous Month Expenses (to test MoM delta)
  { description: 'Rent Last Month', amount: 1200, category: 'Housing', date: '2026-07-01T08:00:00.000Z', type: 'expense' },
  { description: 'Food Last Month', amount: 600, category: 'Food', date: '2026-07-15T12:00:00.000Z', type: 'expense' }
];

async function runTests() {
  console.log("=== STARTING AI SERVICE LOCAL VALIDATION ===");
  console.log(`Loaded Gemini Key configured: ${!!(process.env.GEMINI_API_KEY || process.env.AI_API_KEY)}`);

  // 1. Test Financial Metrics calculations
  console.log("\n1. Testing Financial Metrics...");
  const metrics = calculateFinancialMetrics(mockTransactions, "monthly");
  console.log(`- Income: $${metrics.totalIncome}`);
  console.log(`- Expenses: $${metrics.totalExpenses}`);
  console.log(`- Savings: $${metrics.netSavings} (Rate: ${metrics.savingsRate}%)`);
  console.log(`- Highest Spending Category: ${metrics.highestSpendingCategory} ($${metrics.maxSpent})`);
  console.log(`- MoM Expense Change: ${metrics.expenseChange}%`);

  // 2. Test Financial Summary
  console.log("\n2. Testing Financial Summary...");
  const summary = await getFinancialSummary(mockTransactions, "monthly");
  console.log(`- AI Text Summary: "${summary.textSummary}"`);

  // 3. Test Spending Analysis
  console.log("\n3. Testing Spending Analysis...");
  const analysis = await getSpendingAnalysis(mockTransactions, "monthly");
  console.log(`- High Spending Categories (>30%): ${JSON.stringify(analysis.highSpending)}`);
  console.log(`- Recurring Expenses identified: ${JSON.stringify(analysis.recurring)}`);
  console.log(`- Structured Insights:`);
  analysis.insights.forEach(insight => console.log(`  * ${insight}`));

  // 4. Test Budget Recommendations
  console.log("\n4. Testing Budget Recommendations...");
  const budgets = getBudgetRecommendations(mockTransactions);
  console.log(JSON.stringify(budgets, null, 2));

  // 5. Test Financial Health Score
  console.log("\n5. Testing Financial Health Score...");
  const health = await getFinancialHealthScore(mockTransactions);
  console.log(`- Health Score: ${health.score}/100`);
  console.log(`- Analysis reasoning:`);
  health.reasons.forEach(reason => console.log(`  * ${reason}`));

  // 6. Test Recommendations List
  console.log("\n6. Testing Actionable Recommendations...");
  const recs = await getRecommendationsList(mockTransactions);
  recs.forEach(rec => console.log(`  - ${rec}`));

  // 7. Test Anomaly Detection
  console.log("\n7. Testing Anomaly / Unusual Spending Detection...");
  const anomalies = detectAnomalies(mockTransactions);
  console.log(`- Found ${anomalies.length} anomaly/anomalies.`);
  anomalies.forEach(anomaly => {
    console.log(`  * Target: "${anomaly.description}" | Amount: $${anomaly.amount} | Reason: "${anomaly.reason}"`);
  });

  // 8. Test auto-categorization
  console.log("\n8. Testing Intelligent Auto-Categorization...");
  const testDescriptions = [
    { desc: 'Swiggy Online Food Delivery', type: 'expense' },
    { desc: 'Uber Ride City Center', type: 'expense' },
    { desc: 'Netflix Monthly Subscription', type: 'expense' },
    { desc: 'Salary Payout Acme Corp', type: 'income' },
    { desc: 'Unknown description transaction', type: 'expense' }
  ];
  for (const item of testDescriptions) {
    const cat = await autoCategorize(item.desc, item.type);
    console.log(`  * "${item.desc}" (${item.type}) -> Category: "${cat}"`);
  }

  // 9. Test Chat Responses
  console.log("\n9. Testing AI Chat Responses...");
  const chatQueries = [
    "What did I spend most on this month?",
    "Compare this month with last month.",
    "Give me advice to save money."
  ];
  for (const query of chatQueries) {
    const reply = await getChatResponse(mockTransactions, [], query);
    console.log(`\nQuery: "${query}"\nResponse:\n${reply}`);
  }

  console.log("\n=== LOCAL VALIDATION COMPLETE ===");
}

runTests().catch(err => {
  console.error("Test execution failed:", err);
});
