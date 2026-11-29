const dns = require("dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./src/config/db");
const authRoutes = require("./src/routes/authRoutes");
const skillRoutes = require("./src/routes/skillRoutes");
const sessionRoutes = require("./src/routes/sessionRoutes");
const reviewRoutes = require("./src/routes/reviewRoutes");
const profileRoutes = require("./src/routes/profileRoutes");
const { protect } = require("./src/middleware/authMiddleware");

dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

const allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://skillbridge-frontend-qz0f.onrender.com",
    ...(process.env.FRONTEND_URLS || "").split(","),
]
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}));
app.use(express.json());

app.get("/", (req, res) => {
    res.send("SkillBridge API Running 🚀");
});

app.use("/api/auth", authRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/users", profileRoutes);

// Temporary protected route
app.get("/api/protected", protect, (req, res) => {
    res.json({
        message: "You accessed protected route",
        user: req.user,
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});