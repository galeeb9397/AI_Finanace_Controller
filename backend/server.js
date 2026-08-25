import express from "express";
import cors from "cors";
import "dotenv/config";
import { connectDB } from "./config/db.js";
import userRouter from "./routes/userRoute.js";
import incomeRouter from "./routes/incomeRoute.js";
import expenseRouter from "./routes/expenseRoute.js";
import dashboardRouter from "./routes/dashboardRoute.js";
import aiRouter from "./routes/aiRoute.js";


const app = express();
const port = process.env.PORT || 4000;

const allowedOrigins = [
    "http://localhost:5173", // local Vite dev server
    ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(",").map(url => url.trim()) : [])
].filter(Boolean);

//MIDDLEWARES
app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}));

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

//DB
connectDB();

//ROUTES
app.use("/api/users", userRouter);
app.use("/api/income", incomeRouter);
app.use("/api/expense", expenseRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/ai", aiRouter);

app.get("/", (req, res) => {
    res.send("API WORKING");
});
app.listen(port, () => {
    console.log(`Server Started on port ${port}`);
});