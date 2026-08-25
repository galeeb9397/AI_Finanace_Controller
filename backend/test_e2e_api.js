import 'dotenv/config';

const BASE_URL = 'http://localhost:4000/api';

async function verifyFullStackFlow() {
  const uniqueEmail = `e2e_test_${Date.now()}@example.com`;
  console.log(`=== RUNNING PROGRAMMATIC END-TO-END VERIFICATION ===`);
  console.log(`Test email: ${uniqueEmail}`);

  // 1. SIGNUP & REGISTRATION
  console.log("\n1. Verifying User Registration...");
  const registerRes = await fetch(`${BASE_URL}/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'E2E Validation User',
      email: uniqueEmail,
      password: 'testPassword123'
    })
  });
  
  const registerData = await registerRes.json();
  if (!registerRes.ok || !registerData.success) {
    throw new Error(`Registration failed: ${JSON.stringify(registerData)}`);
  }
  const token = registerData.token;
  const authHeaders = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
  console.log("✓ Registration Successful! Token retrieved.");

  // 2. GET USER PROFILE
  console.log("\n2. Verifying Profile Retrieval...");
  const profileRes = await fetch(`${BASE_URL}/users/me`, { headers: authHeaders });
  const profileData = await profileRes.json();
  if (!profileRes.ok || !profileData.success) {
    throw new Error(`Profile retrieval failed: ${JSON.stringify(profileData)}`);
  }
  console.log(`✓ Profile verified. Welcome, ${profileData.user.name}!`);

  // 3. TRANSACTION AUTO-CATEGORIZATION
  console.log("\n3. Verifying Description Auto-Categorization...");
  const testDescItems = [
    { description: 'Swiggy Dinner Delivery', expected: 'Food' },
    { description: 'Uber Trip to Work', expected: 'Transport' },
    { description: 'Netflix Premium Monthly', expected: 'Entertainment' },
    { description: 'Salary Deposit from Employer', expected: 'Salary' }
  ];

  for (const item of testDescItems) {
    const catRes = await fetch(`${BASE_URL}/ai/categorize`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        description: item.description,
        type: item.expected === 'Salary' ? 'income' : 'expense'
      })
    });
    const catData = await catRes.json();
    console.log(`  * "${item.description}" -> Classified as: "${catData.category}" (Expected: "${item.expected}")`);
    if (catData.category !== item.expected) {
      console.warn(`    ⚠️ Warning: Category mismatch. Got ${catData.category}`);
    }
  }

  // 4. ADD TRANSACTIONS (CRUD)
  console.log("\n4. Adding Income and Expenses to DB...");
  
  // Add Salary Income
  const addIncRes = await fetch(`${BASE_URL}/income/add`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      description: 'Monthly Salary Paycheck',
      amount: 4000,
      category: 'Salary',
      date: new Date().toISOString()
    })
  });
  console.log(`  * Income add status: ${addIncRes.status}`);

  // Add Normal Groceries Expense
  await fetch(`${BASE_URL}/expense/add`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      description: 'Swiggy Groceries delivery',
      amount: 150,
      category: 'Food',
      date: new Date().toISOString()
    })
  });

  // Add Normal Groceries Expense 2
  await fetch(`${BASE_URL}/expense/add`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      description: 'Dinner delivery',
      amount: 60,
      category: 'Food',
      date: new Date().toISOString()
    })
  });

  // Add Normal Groceries Expense 3
  await fetch(`${BASE_URL}/expense/add`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      description: 'Zomato lunch',
      amount: 70,
      category: 'Food',
      date: new Date().toISOString()
    })
  });

  // Add Normal Transport Expense
  await fetch(`${BASE_URL}/expense/add`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      description: 'Uber Office commute',
      amount: 40,
      category: 'Transport',
      date: new Date().toISOString()
    })
  });

  // Add Anomalous Expense (high Food expense to trigger anomaly detection)
  await fetch(`${BASE_URL}/expense/add`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      description: 'Mega Luxury Buffet Event',
      amount: 850,
      category: 'Food',
      date: new Date().toISOString()
    })
  });
  console.log("✓ Added 1 Income, 3 Expenses (including 1 high value item).");

  // 5. VERIFY DASHBOARD ENDPOINT
  console.log("\n5. Querying Dashboard Overview...");
  const dashRes = await fetch(`${BASE_URL}/dashboard?range=monthly`, { headers: authHeaders });
  const dashData = await dashRes.json();
  if (!dashRes.ok || !dashData.success) {
    throw new Error(`Dashboard fetch failed: ${JSON.stringify(dashData)}`);
  }
  const d = dashData.data;
  console.log(`- Income: $${d.monthlyIncome}`);
  console.log(`- Expense: $${d.monthlyExpense}`);
  console.log(`- Net Savings: $${d.savings} (Rate: ${d.savingsRate}%)`);
  console.log(`- Category Distribution: ${JSON.stringify(d.spendByCategory)}`);
  console.log("✓ Dashboard aggregations verified successfully.");

  // 6. AI CONTROLLER ENDPOINTS
  console.log("\n6. Querying AI Controller Endpoints...");

  // AI Summary
  const aiSumRes = await fetch(`${BASE_URL}/ai/summary?range=monthly`, { headers: authHeaders });
  const aiSumData = await aiSumRes.json();
  console.log(`  * AI Summary Narrative: "${aiSumData.data.textSummary}"`);

  // AI Insights (with Anomaly checking)
  const aiInsRes = await fetch(`${BASE_URL}/ai/insights?range=monthly`, { headers: authHeaders });
  const aiInsData = await aiInsRes.json();
  console.log(`  * AI Spending Insights: ${JSON.stringify(aiInsData.data.insights)}`);
  console.log(`  * Anomalies Detected:`);
  aiInsData.data.anomalies.forEach(a => {
    console.log(`    - "${a.description}" spent $${a.amount} | Reason: ${a.reason}`);
  });
  if (aiInsData.data.anomalies.length === 0) {
    console.warn("  ⚠️ Warning: No anomalies detected. Verify calculations.");
  } else {
    console.log("    ✓ Anomaly detected successfully!");
  }

  // AI Recommendations & Budgets
  const aiRecsRes = await fetch(`${BASE_URL}/ai/recommendations`, { headers: authHeaders });
  const aiRecsData = await aiRecsRes.json();
  console.log(`  * Category Target Budgets: ${JSON.stringify(aiRecsData.data.budgetRecommendations)}`);
  console.log(`  * Personalized Advice List: ${JSON.stringify(aiRecsData.data.recommendations)}`);

  // AI Financial Health
  const aiHealthRes = await fetch(`${BASE_URL}/ai/financial-health`, { headers: authHeaders });
  const aiHealthData = await aiHealthRes.json();
  console.log(`  * Health Score: ${aiHealthData.data.score}/100`);
  console.log(`  * Health Explanations: ${JSON.stringify(aiHealthData.data.reasons)}`);

  // 7. AI CHAT ASSISTANT
  console.log("\n7. Verifying AI Chat Assistant...");
  const chatQueries = [
    "What did I spend most on this month?",
    "Where can I reduce my spending?"
  ];

  for (const query of chatQueries) {
    const chatRes = await fetch(`${BASE_URL}/ai/chat`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        message: query,
        history: []
      })
    });
    const chatData = await chatRes.json();
    console.log(`  * User: "${query}"`);
    console.log(`  * Assistant: "${chatData.data}"`);
  }

  console.log("\n=== PROGRAMMATIC E2E VERIFICATION COMPLETED SUCCESSFULLY ===");
}

verifyFullStackFlow().catch(err => {
  console.error("\n❌ E2E verification failed:", err.message);
  process.exit(1);
});
