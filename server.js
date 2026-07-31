import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { 
  chatbot, 
  weeklyInsights, 
  complaintGenerator, 
  fatigueAdvice, 
  savingsAdvice, 
  unsafeAlert 
} from './ai.js';

const app = express();
app.use(cors());
app.use(express.json());

// 1. CHATBOT ROUTE
app.post('/api/chat', async (req, res) => {
    try {
        const { message } = req.body;
        if (!message) return res.status(400).json({ success: false, error: "Message missing" });
        const reply = await chatbot(message);
        res.json({ success: true, reply });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 2. WEEKLY INSIGHTS ROUTE
app.post('/api/insights', async (req, res) => {
    try {
        const { jobs } = req.body;
        if (!jobs) return res.status(400).json({ success: false, error: "Jobs array missing" });
        const insights = await weeklyInsights(jobs);
        res.json({ success: true, insights });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 3. COMPLAINT GENERATOR ROUTE
app.post('/api/complaint', async (req, res) => {
    try {
        const { platform, date, gigType, actualFare, expectedFare, distance, hoursWorked } = req.body;
        const message = await complaintGenerator(platform, date, gigType, actualFare, expectedFare, distance, hoursWorked);
        res.json({ success: true, message });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 4. FATIGUE WARNING ROUTE
app.post('/api/fatigue', async (req, res) => {
    try {
        const { hoursWorked } = req.body;
        if (hoursWorked === undefined) return res.status(400).json({ success: false, error: "hoursWorked missing" });
        const advice = await fatigueAdvice(hoursWorked);
        res.json({ success: true, advice });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 5. SAVINGS ADVICE ROUTE
app.post('/api/savings', async (req, res) => {
    try {
        const { goal, current, weeklyAvgEarning } = req.body;
        if (!goal || current === undefined) return res.status(400).json({ success: false, error: "Required inputs missing" });
        const advice = await savingsAdvice(goal, current, weeklyAvgEarning);
        res.json({ success: true, advice });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 6. EMERGENCY UNSAFE ROUTE
app.post('/api/unsafe', async (req, res) => {
    try {
        const { location } = req.body;
        if (!location) return res.status(400).json({ success: false, error: "Location missing" });
        const alertDraft = await unsafeAlert(location);
        res.json({ success: true, alertDraft });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 GigShield server fully configured at http://localhost:${PORT}`);
});
