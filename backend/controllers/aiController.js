import incomeModel from '../models/incomeModel.js';
import expenseModel from '../models/expenseModel.js';
import {
  getFinancialSummary,
  getSpendingAnalysis,
  getBudgetRecommendations,
  getFinancialHealthScore,
  getRecommendationsList,
  detectAnomalies,
  getChatResponse,
  autoCategorize
} from '../services/aiService.js';

// Helper to fetch and format all user transactions (incomes + expenses)
async function getUserTransactions(userId) {
  const [incomes, expenses] = await Promise.all([
    incomeModel.find({ userId }).lean(),
    expenseModel.find({ userId }).lean()
  ]);

  const formattedIncomes = incomes.map(i => ({
    id: i._id,
    description: i.description,
    amount: Number(i.amount),
    category: i.category,
    date: i.date,
    type: "income"
  }));

  const formattedExpenses = expenses.map(e => ({
    id: e._id,
    description: e.description,
    amount: Number(e.amount),
    category: e.category,
    date: e.date,
    type: "expense"
  }));

  return [...formattedIncomes, ...formattedExpenses].sort((a, b) => new Date(b.date) - new Date(a.date));
}

// 1. GET /api/ai/summary
export async function getSummary(req, res) {
  try {
    const userId = req.user._id;
    const { range = "monthly" } = req.query;
    const transactions = await getUserTransactions(userId);
    const summary = await getFinancialSummary(transactions, range);
    
    res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    console.error("AI Controller Summary error:", error);
    res.status(500).json({
      success: false,
      message: "Could not generate financial summary."
    });
  }
}

// 2. GET /api/ai/insights
export async function getInsights(req, res) {
  try {
    const userId = req.user._id;
    const { range = "monthly" } = req.query;
    const transactions = await getUserTransactions(userId);
    const analysis = await getSpendingAnalysis(transactions, range);
    const anomaliesList = detectAnomalies(transactions);

    res.status(200).json({
      success: true,
      data: {
        ...analysis,
        anomalies: anomaliesList
      }
    });
  } catch (error) {
    console.error("AI Controller Insights error:", error);
    res.status(500).json({
      success: false,
      message: "Could not generate spending insights."
    });
  }
}

// 3. GET /api/ai/recommendations
export async function getRecommendations(req, res) {
  try {
    const userId = req.user._id;
    const transactions = await getUserTransactions(userId);
    const budgetBuds = getBudgetRecommendations(transactions);
    const recsList = await getRecommendationsList(transactions);

    res.status(200).json({
      success: true,
      data: {
        budgetRecommendations: budgetBuds,
        recommendations: recsList
      }
    });
  } catch (error) {
    console.error("AI Controller Recommendations error:", error);
    res.status(500).json({
      success: false,
      message: "Could not generate budget recommendations."
    });
  }
}

// 4. GET /api/ai/financial-health
export async function getHealth(req, res) {
  try {
    const userId = req.user._id;
    const transactions = await getUserTransactions(userId);
    const health = await getFinancialHealthScore(transactions);

    res.status(200).json({
      success: true,
      data: health
    });
  } catch (error) {
    console.error("AI Controller Health error:", error);
    res.status(500).json({
      success: false,
      message: "Could not calculate financial health score."
    });
  }
}

// 5. GET /api/ai/anomalies
export async function getAnomalies(req, res) {
  try {
    const userId = req.user._id;
    const transactions = await getUserTransactions(userId);
    const anomaliesList = detectAnomalies(transactions);

    res.status(200).json({
      success: true,
      data: anomaliesList
    });
  } catch (error) {
    console.error("AI Controller Anomalies error:", error);
    res.status(500).json({
      success: false,
      message: "Could not scan for anomalies."
    });
  }
}

// 6. POST /api/ai/chat
export async function postChat(req, res) {
  try {
    const userId = req.user._id;
    const { message, history = [] } = req.body;

    if (!message || message.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Message is required."
      });
    }

    const transactions = await getUserTransactions(userId);
    const responseText = await getChatResponse(transactions, history, message);

    res.status(200).json({
      success: true,
      data: responseText
    });
  } catch (error) {
    console.error("AI Controller Chat error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to process chat response."
    });
  }
}

// 7. POST /api/ai/categorize
export async function postCategorize(req, res) {
  try {
    const { description, type = "expense" } = req.body;

    if (!description || description.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Description is required."
      });
    }

    const category = await autoCategorize(description, type);

    res.status(200).json({
      success: true,
      category
    });
  } catch (error) {
    console.error("AI Controller Categorize error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to predict transaction category."
    });
  }
}
