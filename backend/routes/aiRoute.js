import express from 'express';
import authMiddleware from '../middleware/auth.js';
import {
  getSummary,
  getInsights,
  getRecommendations,
  getHealth,
  getAnomalies,
  postChat,
  postCategorize
} from '../controllers/aiController.js';

const aiRouter = express.Router();

// Protected AI Endpoints
aiRouter.get("/summary", authMiddleware, getSummary);
aiRouter.get("/insights", authMiddleware, getInsights);
aiRouter.get("/recommendations", authMiddleware, getRecommendations);
aiRouter.get("/financial-health", authMiddleware, getHealth);
aiRouter.get("/anomalies", authMiddleware, getAnomalies);
aiRouter.post("/chat", authMiddleware, postChat);
aiRouter.post("/categorize", authMiddleware, postCategorize);

export default aiRouter;
