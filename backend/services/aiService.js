import getDateRange from '../utils/datafilter.js';

// Categories list matching frontend AddTransactionModal options
const CATEGORIES = [
  "Food", "Housing", "Transport", "Shopping", "Entertainment", 
  "Utilities", "Healthcare", "Salary", "Freelance", "Investments", "Bonus", "Other"
];

// Regex matching rules for categorization
const CATEGORY_RULES = [
  { regex: /swiggy|zomato|restaurant|food|cafe|starbucks|mcdonald|burger|pizza|dine|grocery|groceries|eat/i, category: "Food" },
  { regex: /rent|lease|pg|housing|apartment|room/i, category: "Housing" },
  { regex: /uber|ola|rapido|metro|train|bus|flight|cab|taxi|petrol|fuel|garage|car|toll/i, category: "Transport" },
  { regex: /amazon|flipkart|shopping|myntra|zara|h&m|clothing|shoes|mall|store|supermarket/i, category: "Shopping" },
  { regex: /netflix|spotify|prime|youtube|hulu|disney|hbo|game|steam|playstation|xbox|movie|cinema|show/i, category: "Entertainment" },
  { regex: /electricity|water|gas|wifi|internet|recharge|broadband|utility|bill|mobile/i, category: "Utilities" },
  { regex: /hospital|doctor|medicine|pharmacy|health|insurance|clinic|dentist/i, category: "Healthcare" },
  { regex: /salary|wages|payroll|paycheck/i, category: "Salary" },
  { regex: /upwork|fiverr|freelance|gig|contract|project/i, category: "Freelance" },
  { regex: /invest|stock|crypto|mutual fund|sip|dividend|shares/i, category: "Investments" },
  { regex: /bonus|gift|reward|cashback/i, category: "Bonus" }
];

// Helper to check if API key is present
const getGeminiApiKey = () => {
  return process.env.GEMINI_API_KEY || process.env.AI_API_KEY;
};

// Call Gemini API using direct fetch
async function callGemini(prompt) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("No Gemini API key configured.");
  }
  
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2
        }
      })
    });
    
    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Gemini API returned status ${response.status}: ${errBody}`);
    }
    
    const result = await response.json();
    return result?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } catch (error) {
    console.error("Error calling Gemini API:", error.message);
    throw error;
  }
}

// 1. DYNAMIC FINANCIAL CALCULATIONS (DETERMINISTIC METRICS)
export function calculateFinancialMetrics(transactions, timeFrame = "monthly") {
  const { start, end } = getDateRange(timeFrame);
  
  // Previous range calculations
  const now = new Date();
  let prevStart, prevEnd;
  if (timeFrame === "monthly") {
    prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    prevEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  } else if (timeFrame === "weekly") {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    const day = d.getDay();
    const diff = d.getDate() - day;
    prevStart = new Date(d.setDate(diff));
    prevStart.setHours(0,0,0,0);
    prevEnd = new Date(prevStart);
    prevEnd.setDate(prevEnd.getDate() + 6);
    prevEnd.setHours(23,59,59,999);
  } else {
    // daily
    prevStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    prevStart.setHours(0,0,0,0);
    prevEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    prevEnd.setHours(23,59,59,999);
  }

  const currentTxs = transactions.filter(t => {
    const d = new Date(t.date);
    return d >= start && d <= end;
  });

  const prevTxs = transactions.filter(t => {
    const d = new Date(t.date);
    return d >= prevStart && d <= prevEnd;
  });

  // Calculate current totals
  const totalIncome = currentTxs.filter(t => t.type === "income").reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpenses = currentTxs.filter(t => t.type === "expense").reduce((sum, t) => sum + Number(t.amount), 0);
  const netSavings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  // Calculate previous totals
  const prevIncome = prevTxs.filter(t => t.type === "income").reduce((sum, t) => sum + Number(t.amount), 0);
  const prevExpenses = prevTxs.filter(t => t.type === "expense").reduce((sum, t) => sum + Number(t.amount), 0);

  // Growth percentage
  const expenseChange = prevExpenses > 0 ? Math.round(((totalExpenses - prevExpenses) / prevExpenses) * 100) : 0;
  const incomeChange = prevIncome > 0 ? Math.round(((totalIncome - prevIncome) / prevIncome) * 100) : 0;

  // Category breakdown
  const categoryBreakdown = {};
  currentTxs.filter(t => t.type === "expense").forEach(t => {
    categoryBreakdown[t.category] = (categoryBreakdown[t.category] || 0) + Number(t.amount);
  });

  let highestSpendingCategory = "None";
  let maxSpent = 0;
  for (const [cat, amt] of Object.entries(categoryBreakdown)) {
    if (amt > maxSpent) {
      maxSpent = amt;
      highestSpendingCategory = cat;
    }
  }

  return {
    totalIncome,
    totalExpenses,
    netSavings,
    savingsRate,
    highestSpendingCategory,
    maxSpent,
    prevExpenses,
    prevIncome,
    expenseChange,
    incomeChange,
    categoryBreakdown,
    transactionCount: currentTxs.length
  };
}

// A. FINANCIAL SUMMARY
export async function getFinancialSummary(transactions, range = "monthly") {
  const metrics = calculateFinancialMetrics(transactions, range);
  
  if (transactions.length === 0) {
    return {
      metrics,
      textSummary: "Add a few transactions to unlock personalized AI financial insights."
    };
  }

  const apiKey = getGeminiApiKey();
  if (apiKey) {
    try {
      const prompt = `
        You are a professional financial assistant. 
        Analyze the user's financial metrics for the current period (${range}):
        - Total Income: $${metrics.totalIncome}
        - Total Expenses: $${metrics.totalExpenses}
        - Net Savings: $${metrics.netSavings}
        - Savings Rate: ${metrics.savingsRate}%
        - Highest Spending Category: ${metrics.highestSpendingCategory} (spent $${metrics.maxSpent})
        - Expense Change from previous period: ${metrics.expenseChange}% (Positive means increased, negative means decreased)
        - Income Change from previous period: ${metrics.incomeChange}%

        Provide a concise, professional 2-3 sentence overview describing their saving rate, spending changes, and what drove it.
        Be friendly and action-oriented. Keep the text brief and suitable for a mobile dashboard. Do not give official financial advice.
      `;
      const textSummary = await callGemini(prompt);
      return { metrics, textSummary: textSummary.trim() };
    } catch (e) {
      console.warn("Gemini Summary error, falling back to deterministic:", e.message);
    }
  }

  // Fallback deterministic text summary
  let trendText = "";
  if (metrics.expenseChange > 0) {
    trendText = `increased by ${metrics.expenseChange}% compared with last period, mainly driven by ${metrics.highestSpendingCategory}.`;
  } else if (metrics.expenseChange < 0) {
    trendText = `decreased by ${Math.abs(metrics.expenseChange)}% compared with last period. Excellent job controlling your outflow!`;
  } else {
    trendText = `remained flat compared with last period. Your top category was ${metrics.highestSpendingCategory}.`;
  }

  const textSummary = `Your total income is $${metrics.totalIncome.toLocaleString()} and expenses are $${metrics.totalExpenses.toLocaleString()}, saving $${metrics.netSavings.toLocaleString()} (Savings Rate: ${metrics.savingsRate}%). Overall, your expenses ${trendText}`;

  return { metrics, textSummary };
}

// B. SPENDING ANALYSIS
export async function getSpendingAnalysis(transactions, range = "monthly") {
  const metrics = calculateFinancialMetrics(transactions, range);
  
  if (transactions.length === 0) {
    return {
      highSpending: [],
      recurring: [],
      insights: ["Add some transactions to enable deep category spending analysis."]
    };
  }

  // High spending: Categories > 30% of total expenses
  const highSpending = [];
  for (const [cat, amt] of Object.entries(metrics.categoryBreakdown)) {
    const percent = metrics.totalExpenses > 0 ? Math.round((amt / metrics.totalExpenses) * 100) : 0;
    if (percent >= 30) {
      highSpending.push({ category: cat, amount: amt, percent });
    }
  }

  // Recurring expenses: Match identical descriptions of expenses occurring across different weeks/months
  const expenseTxs = transactions.filter(t => t.type === "expense");
  const descriptionCounts = {};
  expenseTxs.forEach(t => {
    const key = t.description.toLowerCase().trim();
    if (!descriptionCounts[key]) {
      descriptionCounts[key] = {
        description: t.description,
        count: 0,
        amounts: [],
        category: t.category
      };
    }
    descriptionCounts[key].count++;
    descriptionCounts[key].amounts.push(t.amount);
  });

  const recurring = Object.values(descriptionCounts)
    .filter(item => item.count >= 2)
    .map(item => {
      const avgAmt = item.amounts.reduce((a, b) => a + b, 0) / item.amounts.length;
      return {
        description: item.description,
        frequency: `${item.count} times historical`,
        averageAmount: Math.round(avgAmt),
        category: item.category
      };
    });

  const apiKey = getGeminiApiKey();
  if (apiKey) {
    try {
      const prompt = `
        You are an AI financial analyst. 
        Analyze the user's spending habits for the current period:
        - Total expenses: $${metrics.totalExpenses}
        - High spending categories (>30%): ${JSON.stringify(highSpending)}
        - Frequently appearing transaction descriptions: ${JSON.stringify(recurring.slice(0, 5))}
        - Highest spending category: ${metrics.highestSpendingCategory}

        Provide 3 bullet points of structured insights identifying monthly spending patterns, overspending threats, and structural expenses (like subscriptions or recurring items).
        Format the response as bullet points (starting with "- "). Avoid long introductions. Keep it short.
      `;
      const aiResponse = await callGemini(prompt);
      const insights = aiResponse.split("\n").map(l => l.replace(/^[-*\s]+/, "").trim()).filter(Boolean);
      return { highSpending, recurring, insights };
    } catch (e) {
      console.warn("Gemini Spending Analysis error, falling back to deterministic:", e.message);
    }
  }

  // Fallback insights
  const insights = [];
  if (metrics.maxSpent > 0) {
    insights.push(`Your highest expense category is ${metrics.highestSpendingCategory}, consuming $${metrics.maxSpent.toLocaleString()} (${Math.round((metrics.maxSpent/metrics.totalExpenses)*100)}% of total outflows).`);
  }
  if (highSpending.length > 0) {
    highSpending.forEach(h => {
      insights.push(`Overspending risk detected in ${h.category} which constitutes ${h.percent}% of your budget.`);
    });
  }
  if (recurring.length > 0) {
    insights.push(`You have ${recurring.length} recurring expense patterns, including "${recurring[0].description}" ($${recurring[0].averageAmount}/avg).`);
  } else {
    insights.push("No clear recurring subscription or identical transaction patterns detected yet.");
  }
  if (metrics.expenseChange > 10) {
    insights.push(`Warning: Your expenses are trending up by ${metrics.expenseChange}% compared to last period.`);
  }

  return { highSpending, recurring, insights };
}

// C. BUDGET RECOMMENDATIONS
export function getBudgetRecommendations(transactions) {
  if (transactions.length === 0) {
    return [];
  }

  // Group all expense transactions by month and category
  const expenses = transactions.filter(t => t.type === "expense");
  const categoryTotals = {};
  const distinctMonths = new Set();

  expenses.forEach(t => {
    const date = new Date(t.date);
    const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
    distinctMonths.add(monthKey);

    if (!categoryTotals[t.category]) {
      categoryTotals[t.category] = 0;
    }
    categoryTotals[t.category] += Number(t.amount);
  });

  const monthCount = Math.max(distinctMonths.size, 1);
  const recommendations = [];

  for (const cat of CATEGORIES) {
    // If it's an expense category
    if (cat === "Salary" || cat === "Freelance" || cat === "Bonus") continue;

    const total = categoryTotals[cat] || 0;
    const monthlyAverage = Math.round(total / monthCount);

    if (monthlyAverage > 0) {
      // Recommend 15% reduction, rounded to nearest 100
      let recommended = Math.round((monthlyAverage * 0.85) / 100) * 100;
      if (recommended === 0) recommended = 100;
      
      recommendations.push({
        category: cat,
        currentAverage: monthlyAverage,
        recommendedBudget: recommended
      });
    }
  }

  // If no transactions, add a default fallback
  if (recommendations.length === 0) {
    recommendations.push({ category: "Food", currentAverage: 0, recommendedBudget: 150 });
    recommendations.push({ category: "Shopping", currentAverage: 0, recommendedBudget: 100 });
  }

  return recommendations;
}

// D. FINANCIAL HEALTH SCORE
export async function getFinancialHealthScore(transactions) {
  const metrics = calculateFinancialMetrics(transactions, "monthly");
  
  if (transactions.length === 0) {
    return {
      score: 50,
      reasons: ["Add transactions to start tracking your financial health score."]
    };
  }

  let score = 50; // Starting middle base
  const reasons = [];

  // 1. Savings Rate factor (max 40 pts)
  const savingsRate = metrics.savingsRate;
  if (savingsRate >= 30) {
    score += 40;
    reasons.push("Outstanding savings rate! Saving more than 30% of your earnings builds long-term wealth rapidly.");
  } else if (savingsRate >= 15) {
    score += 25;
    reasons.push("Good savings rate of " + savingsRate + "%. You are safely meeting the standard 15% retirement contribution rule.");
  } else if (savingsRate > 0) {
    score += 10;
    reasons.push("Positive net savings rate, but below the recommended 15% threshold. Try trimming discretionary expenses.");
  } else {
    score -= 15;
    reasons.push("Critical: Savings rate is negative. You are spending more than you earn, which can lead to debt.");
  }

  // 2. Expense-to-Income ratio (max 30 pts)
  const expenseRatio = metrics.totalIncome > 0 ? (metrics.totalExpenses / metrics.totalIncome) * 100 : 150;
  if (expenseRatio <= 50) {
    score += 30;
    reasons.push("Highly efficient cost-of-living index! Your essential and non-essential expenses consume less than 50% of your income.");
  } else if (expenseRatio <= 75) {
    score += 20;
    reasons.push("Moderate expense-to-income ratio. You keep structural fixed costs in a reasonable range.");
  } else if (expenseRatio <= 90) {
    score += 5;
    reasons.push("High expense-to-income ratio. Most of your earnings are spent immediately.");
  } else {
    score -= 10;
    reasons.push("Overdraft warning: Outflows consume almost all or more of your incoming revenues.");
  }

  // 3. Month-over-Month growth (max 15 pts)
  if (metrics.expenseChange <= 0) {
    score += 15;
    reasons.push("Controlled budgeting: Monthly expenses have shrunk or stayed flat compared to last month.");
  } else if (metrics.expenseChange < 15) {
    score += 5;
    reasons.push("Minor expense inflation of " + metrics.expenseChange + "%. Fits normal variance, but stay vigilant.");
  } else {
    score -= 10;
    reasons.push("Warning: Spending grew rapidly by " + metrics.expenseChange + "% this month compared to previous periods.");
  }

  // 4. Anomaly presence factor (max 15 pts)
  const anomalies = detectAnomalies(transactions);
  if (anomalies.length === 0) {
    score += 15;
    reasons.push("Stable transactions: No unusual spikes or massive unbudgeted outflows were detected.");
  } else {
    score += 5;
    reasons.push(`Spike warning: Spotted ${anomalies.length} anomalous transactions that were significantly larger than normal.`);
  }

  // Clamp score between 0 and 100
  score = Math.max(0, Math.min(100, score));

  // If Gemini is available, personalize the reasons
  const apiKey = getGeminiApiKey();
  if (apiKey) {
    try {
      const prompt = `
        You are a financial coach. Analyze the user's computed score:
        - Score: ${score}/100
        - Rules feedback: ${JSON.stringify(reasons)}
        - Saving rate: ${metrics.savingsRate}%
        - Expense growth: ${metrics.expenseChange}%

        Provide 3 concise, bulleted explanations explaining why they received this score and what specific item (e.g. food, savings rate) they should focus on next.
        Start each bullet with "- ". Keep the sentences short and friendly. Add a small disclaimer that this is not official financial advice.
      `;
      const aiResponse = await callGemini(prompt);
      const aiReasons = aiResponse.split("\n").map(l => l.replace(/^[-*\s]+/, "").trim()).filter(Boolean);
      if (aiReasons.length > 0) {
        return { score, reasons: aiReasons };
      }
    } catch (e) {
      console.warn("Gemini Health Score error, falling back to rules:", e.message);
    }
  }

  return { score, reasons: reasons.slice(0, 3) };
}

// E. AI RECOMMENDATIONS (PRACTICAL GENERAL RECOMMENDATIONS)
export async function getRecommendationsList(transactions) {
  const metrics = calculateFinancialMetrics(transactions, "monthly");
  const budgets = getBudgetRecommendations(transactions);
  
  if (transactions.length === 0) {
    return ["Add expenses and income to generate smart budgeting recommendations."];
  }

  const list = [];
  if (metrics.savingsRate < 15) {
    list.push("Your savings rate is currently " + metrics.savingsRate + "%. Try saving at least 15% of your income for emergencies.");
  } else {
    list.push("Excellent work! Saving " + metrics.savingsRate + "% of your income is higher than average.");
  }

  if (metrics.expenseChange > 10) {
    list.push("Your expenses rose by " + metrics.expenseChange + "% this month. We recommend pausing non-essential shopping next month.");
  }

  if (metrics.highestSpendingCategory !== "None") {
    list.push(`Reducing spending on ${metrics.highestSpendingCategory} by $50 can directly boost your savings rate.`);
  }

  const subscriptions = transactions.filter(t => t.type === "expense" && t.category === "Entertainment");
  if (subscriptions.length > 2) {
    list.push("You have multiple entertainment/subscription payments. Review them to see if any can be canceled.");
  }

  const apiKey = getGeminiApiKey();
  if (apiKey) {
    try {
      const prompt = `
        You are an intelligent finance controller. Generate 4 personalized, practical recommendations for the user based on their data:
        - Saving Rate: ${metrics.savingsRate}%
        - Top category: ${metrics.highestSpendingCategory} ($${metrics.maxSpent})
        - Expense growth: ${metrics.expenseChange}%
        - Target Budgets: ${JSON.stringify(budgets)}

        Output exactly 4 bullet points (each line starting with "- ") offering actionable advice. Keep it specific and personalized. Do not give professional financial advice.
      `;
      const aiResponse = await callGemini(prompt);
      const aiRecs = aiResponse.split("\n").map(l => l.replace(/^[-*\s]+/, "").trim()).filter(Boolean);
      if (aiRecs.length > 0) {
        return aiRecs.slice(0, 4);
      }
    } catch (e) {
      console.warn("Gemini Recommendations list error, falling back to rules:", e.message);
    }
  }

  return list.slice(0, 4);
}

// F. ANOMALY / UNUSUAL SPENDING DETECTION
export function detectAnomalies(transactions) {
  const expenses = transactions.filter(t => t.type === "expense");
  if (expenses.length < 3) return [];

  // Group amounts by category to calculate averages
  const categoryAmounts = {};
  expenses.forEach(t => {
    if (!categoryAmounts[t.category]) {
      categoryAmounts[t.category] = [];
    }
    categoryAmounts[t.category].push(Number(t.amount));
  });

  const categoryStats = {};
  for (const [cat, amts] of Object.entries(categoryAmounts)) {
    const sum = amts.reduce((a, b) => a + b, 0);
    const avg = sum / amts.length;
    categoryStats[cat] = { avg, count: amts.length };
  }

  const anomalies = [];
  expenses.forEach(t => {
    const stats = categoryStats[t.category];
    // Flag if transaction is > 2.5x the category average, and average exists, and the amount is > 150 (to avoid small triggers)
    if (stats && stats.count >= 2 && t.amount > 150 && t.amount > stats.avg * 2.5) {
      anomalies.push({
        id: t._id || t.id,
        description: t.description,
        amount: t.amount,
        category: t.category,
        date: t.date,
        averageForCategory: Math.round(stats.avg),
        reason: `This transaction of $${t.amount} is significantly higher than your typical $${Math.round(stats.avg)} expense in ${t.category}.`
      });
    }
  });

  return anomalies;
}

// G. AI CHAT ASSISTANT
export async function getChatResponse(transactions, chatHistory = [], userMessage) {
  const metrics = calculateFinancialMetrics(transactions, "monthly");
  const query = userMessage.toLowerCase().trim();

  // Create clean JSON summary of transactions for LLM context
  const transactionSummary = transactions.slice(0, 40).map(t => ({
    description: t.description,
    amount: t.amount,
    category: t.category,
    date: new Date(t.date).toISOString().split('T')[0],
    type: t.type
  }));

  const apiKey = getGeminiApiKey();
  if (apiKey) {
    try {
      const prompt = `
        You are "AI Finance Assistant", a smart personal finance controller.
        You are assisting a user in analyzing their personal finances.
        
        Here is the user's actual transactional data for the current month:
        - Income: $${metrics.totalIncome}
        - Expenses: $${metrics.totalExpenses}
        - Net Savings: $${metrics.netSavings} (Savings Rate: ${metrics.savingsRate}%)
        - Top spending category: ${metrics.highestSpendingCategory}
        - Expense growth: ${metrics.expenseChange}% MoM
        
        Recent transaction logs (up to 40 items):
        ${JSON.stringify(transactionSummary)}

        And the conversation history:
        ${JSON.stringify(chatHistory.slice(-5))}

        User's question: "${userMessage}"

        Respond directly to the user's question using their actual transaction logs. 
        - If they ask about food spending, calculate the food expenses.
        - If they ask comparison, use the numbers provided.
        - Be friendly, brief, and structured in your explanations.
        - Explicitly state that you are analyzing their actual logs.
        - Do not give professional financial advice.
      `;
      const response = await callGemini(prompt);
      return response.trim();
    } catch (e) {
      console.warn("Gemini Chat error, falling back to parser:", e.message);
    }
  }

  // Fallback deterministic chatbot parser
  if (query.includes("spend") || query.includes("spending") || query.includes("highest") || query.includes("most")) {
    if (metrics.maxSpent > 0) {
      return `Based on your logs this month, your highest spending category is **${metrics.highestSpendingCategory}**, where you spent a total of **$${metrics.maxSpent.toLocaleString()}** (representing ${Math.round((metrics.maxSpent/metrics.totalExpenses)*100)}% of your expenses).`;
    }
    return "You haven't recorded any expenses for this period yet. Try adding some expenses in the Expenses page!";
  }

  if (query.includes("save") || query.includes("savings") || query.includes("saving rate")) {
    return `In this period, you saved **$${metrics.netSavings.toLocaleString()}** out of **$${metrics.totalIncome.toLocaleString()}** in income, resulting in a savings rate of **${metrics.savingsRate}%**. ${metrics.savingsRate > 20 ? "Fantastic job, you're on a solid savings track!" : "Consider looking for ways to trim expenses to hit the standard 15-20% goal."}`;
  }

  if (query.includes("compare") || query.includes("previous month") || query.includes("last month") || query.includes("mom")) {
    const dir = metrics.expenseChange >= 0 ? "increase" : "decrease";
    return `Comparing this month with the previous month:
- Income change: **${metrics.incomeChange >= 0 ? "+" : ""}${metrics.incomeChange}%** (from $${metrics.prevIncome.toLocaleString()} to $${metrics.totalIncome.toLocaleString()})
- Expenses change: **${metrics.expenseChange >= 0 ? "+" : ""}${metrics.expenseChange}%** (from $${metrics.prevExpenses.toLocaleString()} to $${metrics.totalExpenses.toLocaleString()})
Overall, your monthly expenses saw a **${Math.abs(metrics.expenseChange)}% ${dir}**.`;
  }

  if (query.includes("food") || query.includes("restaurant") || query.includes("swiggy")) {
    const foodSpent = metrics.categoryBreakdown["Food"] || 0;
    return `You have spent **$${foodSpent.toLocaleString()}** on Food & Groceries in this period, which is ${metrics.totalExpenses > 0 ? Math.round((foodSpent / metrics.totalExpenses) * 100) : 0}% of your total expenses.`;
  }

  if (query.includes("reduce") || query.includes("cut") || query.includes("budget")) {
    if (metrics.highestSpendingCategory !== "None") {
      return `To increase your savings, we recommend starting with **${metrics.highestSpendingCategory}** since it is your highest spending category ($${metrics.maxSpent.toLocaleString()}). Implementing a budget cap of **$${Math.round(metrics.maxSpent * 0.8)}** (a 20% reduction) could help you save an extra $${Math.round(metrics.maxSpent * 0.2)} this month!`;
    }
    return "You have no expenses recorded yet. Once you add transactions, I will analyze them and suggest specific category budget caps to reduce your outflows.";
  }

  if (query.includes("summary") || query.includes("overview") || query.includes("insights")) {
    return `Here is a summary of your financial status:
- **Total Income**: $${metrics.totalIncome.toLocaleString()}
- **Total Expenses**: $${metrics.totalExpenses.toLocaleString()}
- **Net Savings**: $${metrics.netSavings.toLocaleString()} (Rate: ${metrics.savingsRate}%)
- **Top Category**: ${metrics.highestSpendingCategory} ($${metrics.maxSpent.toLocaleString()})
- **MoM Expense Trend**: ${metrics.expenseChange >= 0 ? "Up" : "Down"} by ${Math.abs(metrics.expenseChange)}%
Please let me know if you would like to drill down into any of these areas!`;
  }

  return "Hello! I am your AI Finance Assistant. I can answer questions about your actual spending patterns, savings rate, and category budgets. Try asking me:\n\n- *'What did I spend most on this month?'*\n- *'How much did I save?'*\n- *'Compare this month with last month.'*";
}

// H. INTELLIGENT TRANSACTION CATEGORIZATION
export async function autoCategorize(description, type = "expense") {
  if (!description) return "Other";
  
  // If it's an income, default to Salary, Freelance or Bonus
  if (type === "income") {
    if (/salary|wages|payroll|paycheck/i.test(description)) return "Salary";
    if (/freelance|gig|contract|fiverr|upwork/i.test(description)) return "Freelance";
    if (/bonus|gift|reward|cashback|interest/i.test(description)) return "Bonus";
    return "Freelance";
  }

  // 1. Try regex rules first
  for (const rule of CATEGORY_RULES) {
    if (rule.regex.test(description)) {
      return rule.category;
    }
  }

  // 2. Try Gemini categorization if API key is present
  const apiKey = getGeminiApiKey();
  if (apiKey) {
    try {
      const prompt = `
        You are a categorization engine for a finance app. 
        Classify the transaction description: "${description}"
        Into exactly one of these allowed categories: ${JSON.stringify(CATEGORIES)}
        Return only the category name, nothing else. No punctuation, no explanation.
      `;
      const category = await callGemini(prompt);
      const cleanedCategory = category.trim();
      if (CATEGORIES.includes(cleanedCategory)) {
        return cleanedCategory;
      }
    } catch (e) {
      console.warn("Gemini categorization failed, falling back to default:", e.message);
    }
  }

  return "Other";
}
