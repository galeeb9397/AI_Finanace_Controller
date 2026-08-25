# AI Finance Controller

An intelligent, full-stack personal finance management system designed to help users track transactions, visualize spending patterns, detect unusual transaction spikes, and query their financial data using a built-in AI assistant. 

The project is structured as a monorepo consisting of:
*   **[`/frontend`](file:///c:/Users/Dell/Desktop/projects%20zip/expense/frontend)**: A React + Vite SPA using TailwindCSS v4 and Recharts.
*   **[`/backend`](file:///c:/Users/Dell/Desktop/projects%20zip/expense/backend)**: A Node.js + Express REST API using MongoDB (Mongoose) with JWT authentication and integrated Gemini LLM.

---

## 🏗️ Folder Structure

```
expense/
├── backend/
│   ├── config/
│   │   └── db.js                 # Mongo memory-fallback DB connection
│   ├── controllers/
│   │   ├── aiController.js       # AI endpoints controller
│   │   ├── dashboardController.js
│   │   ├── expenseController.js
│   │   ├── incomeController.js
│   │   └── userController.js
│   ├── middleware/
│   │   └── auth.js               # JWT security middleware
│   ├── models/
│   │   ├── expenseModel.js
│   │   ├── incomeModel.js
│   │   └── userModel.js
│   ├── routes/
│   │   ├── aiRoute.js            # AI endpoint routing
│   │   ├── dashboardRoute.js
│   │   ├── expenseRoute.js
│   │   ├── incomeRoute.js
│   │   └── userRoute.js
│   ├── services/
│   │   └── aiService.js          # Core AI & deterministic calculations
│   ├── utils/
│   │   └── datafilter.js         # Date range filter utilities
│   ├── server.js                 # Entry point
│   ├── package.json
│   ├── test_dynamic_flow.js      # Backend integration CRUD tests
│   └── test_e2e_api.js           # Programmatic full-flow integration tests
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Add.jsx           # Input blur auto-categorization
│   │   │   ├── Layout.jsx
│   │   │   ├── Siderbar.jsx      # Navigation sidebar with AI pages
│   │   │   └── ...
│   │   ├── pages/
│   │   │   ├── AIChat.jsx        # Real-time transaction AI chatbot
│   │   │   ├── AIController.jsx  # AI Insights & scoring dashboard
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Expense.jsx
│   │   │   └── income.jsx
│   │   ├── App.jsx               # Routes setup
│   │   ├── index.css             # Tailwind v4 import
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## 🚀 Key Features

### 1. AI Finance Controller Dashboard
*   **Financial Health Score**: Calculates a score from 0–100 based on savings rate, expense-to-income ratio, period-over-period budget adherence, and anomalous transaction presence.
*   **AI Financial Summary**: Automatically generates concise summaries of income, outflows, and MoM changes.
*   **Budgets & Target Recommendations**: Analyzes historic averages and suggests realistic category limits.
*   **Unusual Spending Alerts**: Flags transactions that statistically exceed 2.5x the category baseline.

### 2. Conversational AI Chat Assistant
*   Interacts with the user about their actual transactions in natural language.
*   *Security Isolation*: Users can only query their own data (strictly filtered by `req.user._id`).
*   Pre-configured suggested prompts for fast mobile navigation.

### 3. Intelligent Transaction Categorization
*   Automatically predicts the category of a transaction description (e.g., "Swiggy" -> "Food", "Netflix" -> "Entertainment") when the input loses focus (`onBlur`).
*   Equipped with a reliable rule-based regex fallback so the application works even when the AI API is unavailable.

### 4. Zero-Config Database Fallback
*   If MongoDB Atlas is unreachable (e.g., blocked IP whitelisting or corporate firewalls), the backend automatically starts a local `mongodb-memory-server` instance in the background. The app runs on localhost with zero manual setup.

---

## 🛠️ Environment Variables

### Backend (`/backend/.env`)
Create a `.env` file in the `/backend` folder:
```env
PORT=4000
MONGODB_URI=your_mongodb_connection_uri  # Optional, falls back to in-memory database
JWT_SECRET=your_jwt_secret_key_here
GEMINI_API_KEY=your_gemini_api_key_here  # Optional, enables LLM AI (falls back to smart rules if blank)
```

### Frontend (`/frontend/.env`)
Create a `.env` file in the `/frontend` folder:
```env
VITE_API_URL=http://localhost:4000
```

---

## 🚀 Local Installation & Execution

### 1. Clone & Setup Dependencies
In the root directory, install all required dependencies:
```bash
# Setup backend packages
cd backend
npm install

# Setup frontend packages
cd ../frontend
npm install
```

### 2. Run the Application Localhost

#### Start Backend:
```bash
cd backend
npm start
```
*Note: The server will run on `http://localhost:4000`.*

#### Start Frontend:
```bash
cd frontend
npm run dev
```
*Note: The React app will run on `http://localhost:5173`.*

---

## 🧪 Integration Testing

We have built-in programmatic tests that verify the full REST API flows without a browser:
```bash
cd backend
# 1. Run core CRUD, auth, and database isolation tests
node test_dynamic_flow.js

# 2. Run E2E AI calculations, auto-categorizations, chat responses, and anomaly checks
node test_e2e_api.js
```

---

## 🌐 Production Deployment

### Backend (Render)
1.  Connect your repository to Render as a **Web Service**.
2.  Set the **Root Directory** to `backend`.
3.  Configure the build settings:
    *   **Build Command**: `npm install`
    *   **Start Command**: `npm start`
4.  Add the environment variables in Render:
    *   `MONGODB_URI`: (Your MongoDB connection URI)
    *   `JWT_SECRET`: (Your JWT token key)
    *   `GEMINI_API_KEY`: (Your Gemini LLM API Key)
    *   `FRONTEND_URL`: `https://your-vercel-frontend-domain.vercel.app` (for CORS whitelisting).

### Frontend (Vercel)
1.  Connect your repository to Vercel and import the project.
2.  Set the **Root Directory** to `frontend`.
3.  Vercel will auto-detect Vite build commands.
4.  Add the environment variables in Vercel:
    *   `VITE_API_URL`: (Your Render backend URL, e.g. `https://your-app-backend.onrender.com`)
