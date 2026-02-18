import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "40kb" }));

// ================= CONFIG =================

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const AUTH_TOKEN = process.env.EXYNOS_TOKEN;

// ================= RATE LIMIT =================

const limiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false
});

app.use("/corrigir", limiter);

// ================= AUTH =================

function autenticar(req, res, next) {
  const token = req.headers["authorization"];
  if (!token || token !== `Bearer ${AUTH_TOKEN}`) {
    return res.status(401).json({ result: "" });
  }
  next();
}

// ================= ROTA IA =================

app.post("/corrigir", autenticar, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || typeof text !== "string") {
      return res.json({ result: "" });
    }

    const textoLimpo = text.trim().slice(0, 300);

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 120,
      messages: [
        {
          role: "system",
          content:
            "Você é uma IA especialista em português brasileiro. Corrija erros gramaticais, ortográficos e de concordância. Preserve o sentido original. Retorne apenas o texto corrigido."
        },
        {
          role: "user",
          content: textoLimpo
        }
      ]
    });

    const resultado =
      completion.choices?.[0]?.message?.content?.trim() || textoLimpo;

    console.log("✔ Texto corrigido");
    res.json({ result: resultado });

  } catch (err) {
    console.error("❌ Erro IA:", err.message);
    res.json({ result: "" });
  }
});

// ================= START =================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🔥 Exynos IA Server rodando na porta ${PORT}`);
});
