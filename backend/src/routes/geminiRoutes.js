import express from "express";
import { askGemini } from "../services/geminiService.js";

const router = express.Router();

router.post("/chat", async (req, res) => {
  try {
    const userMessage = req.body.message;

    const response = await askGemini(userMessage);

    res.json({
      success: true,
      reply: response
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

export default router;