// index.js

const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const fs = require("fs");
const csv = require("csv-parser");
const path = require("path");
const stringSimilarity = require("string-similarity");
const fetch = require("node-fetch"); // npm install node-fetch@2
const { spawn } = require("child_process");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ---- Conversation Memory ----
let conversationMemory = {};
const memoryFilePath = path.join(__dirname, "conversation_memory.json");

if (fs.existsSync(memoryFilePath)) {
  try {
    conversationMemory = JSON.parse(fs.readFileSync(memoryFilePath, "utf-8"));
    console.log("💾 Loaded previous conversation memory");
  } catch (e) {
    console.error("⚠️ Failed to load memory:", e.message);
  }
}

function saveMemory() {
  fs.writeFileSync(memoryFilePath, JSON.stringify(conversationMemory, null, 2));
}

// ---- Load CoT Dataset ----
let cotData = [];
fs.createReadStream(path.join(__dirname, "diabetes_CoT_full_dataset_1.csv"))
  .pipe(csv())
  .on("data", (row) => cotData.push(row))
  .on("end", () => console.log("✅ CoT CSV loaded:", cotData.length, "rows"));

// ---- Load ToT Dataset (Fixed) ----
let totData = [];
const totFilePath = path.join(__dirname, "ToT_dataset_diabetes_utf8.json");

try {
  if (!fs.existsSync(totFilePath)) {
    console.error("❌ ToT dataset file not found:", totFilePath);
  } else {
    const rawData = fs.readFileSync(totFilePath, "utf-8").trim();
    try {
      const parsed = JSON.parse(rawData);
      // Ensure parsed content is an array
      if (Array.isArray(parsed)) {
        totData = parsed;
        console.log(`✅ ToT dataset loaded successfully (${totData.length} entries)`);
      } else if (parsed.data && Array.isArray(parsed.data)) {
        totData = parsed.data;
        console.log(`✅ ToT dataset loaded successfully (from nested 'data' field, ${totData.length} entries)`);
      } else {
        console.error("❌ Invalid ToT JSON structure – expected an array.");
      }
    } catch (parseErr) {
      console.error("❌ JSON parse error in ToT dataset:", parseErr.message);
    }
  }
} catch (err) {
  console.error("❌ Error reading ToT dataset file:", err.message);
}

// ---- JS Semantic Search ----
function semanticSearchJS(dataset, query) {
  const questions = dataset.map((item) => item.question || "");
  const { bestMatch } = stringSimilarity.findBestMatch(query, questions);
  const bestMatchObj = dataset.find((item) => item.question === bestMatch.target);
  return { best_match: bestMatchObj, best_score: bestMatch.rating };
}

// ---- Python Embeddings Semantic Search ----
function semanticSearchPython(dataset, query) {
  return new Promise((resolve, reject) => {
    const py = spawn("python", [path.join(__dirname, "embeddings.py")]);
    const inputData = JSON.stringify({ query, dataset });
    let output = "";

    py.stdout.on("data", (data) => (output += data.toString()));
    py.stderr.on("data", (err) => console.error("🐍 Python error:", err.toString()));

    py.on("close", () => {
      try {
        const result = JSON.parse(output);
        resolve(result);
      } catch (e) {
        reject(e);
      }
    });

    py.stdin.write(inputData);
    py.stdin.end();
  });
}

// ---- Gemini fallback (CoT + ToT) ----
async function generateCoT(prompt, type, previousContext = null) {
  if (!process.env.GEMINI_API_KEY)
    return "❌ No Gemini API key available.";

  const contextNote = previousContext
    ? `\nPrevious conversation:\nUser asked: "${previousContext.lastQuestion}"\nAssistant answered: "${previousContext.lastAnswer}"\nNow refine the reasoning based on this context.\n`
    : "";

  const instruction =
    type === "cot"
      ? `You are a medical reasoning assistant.${contextNote}
User question: "${prompt}"

Answer concisely in this format:
{
  "question": "<repeat user question>",
  "cot_reasoning": "<1 short paragraph reasoning>",
  "final_answer": "<1-2 lines final answer>"
}`
      : `You are a medical reasoning assistant.${contextNote}
User question: "${prompt}"

Answer concisely in this format:
{
  "question": "<repeat user question>",
  "paths": ["<short path 1>", "<short path 2>", "<short path 3>", "<short path 4>"],
  "final_answer": "<1-2 lines final answer>"
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: instruction }] }] }),
      }
    );

    const data = await response.json();
    let text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    try {
      const parsed = JSON.parse(text);

      if (type === "cot") {
        const reasoning = parsed.cot_reasoning
          ? parsed.cot_reasoning.replace(/\n+/g, " ").trim()
          : "No reasoning available.";
        const finalAnswer = parsed.final_answer
          ? parsed.final_answer.replace(/\n+/g, " ").trim()
          : "No final answer provided.";
        return `Question: ${parsed.question}\nChain of Thought: ${reasoning}\nFinal Answer: ${finalAnswer}`;
      } else {
        const paths = (parsed.paths || []).slice(0, 4);
        let totText = `Question: ${parsed.question}\n`;
        paths.forEach((p, idx) => {
          const cleanPath = p.replace(/^Path\s*\d*:\s*/i, "").trim();
          totText += `Path ${idx + 1}: ${cleanPath}\n`;
        });
        const finalAnswer = (parsed.final_answer || "")
          .replace(/\n+/g, " ")
          .trim();
        totText += `Final Answer: ${finalAnswer}`;
        return totText;
      }
    } catch {
      return text;
    }
  } catch (e) {
    console.error("❌ Gemini API error:", e.message);
    return "⚠️ Gemini fallback failed";
  }
}

// ---- Format Answer ----
function formatAnswer(item, type) {
  if (type === "cot") {
    const reasoning = (item.cot_reasoning || item.reasoning || "No reasoning available")
      .replace(/\n+/g, " ")
      .trim();
    const finalAnswer = (
      item.final_answer ||
      item.desired_answer ||
      "Not available"
    )
      .replace(/\n+/g, " ")
      .trim();
    return `Question: ${item.question}\nChain of Thought: ${reasoning}\nFinal Answer: ${finalAnswer}`;
  } else {
    let ans = `Question: ${item.question}\n`;
    const paths =
      item.paths ||
      (typeof item.desired_tot === "string"
        ? item.desired_tot.split("\n").slice(0, 4)
        : []);
    paths.forEach((p, idx) => {
      const cleanPath = p.replace(/^Path\s*\d*:\s*/i, "").trim();
      ans += `Path ${idx + 1}: ${cleanPath}\n`;
    });
    const finalAnswer =
      item.desired_answer || item.final_answer || "Not available";
    ans += `Final Answer: ${finalAnswer}`;
    return ans;
  }
}

// ---- /chat endpoint ----
app.post("/chat", async (req, res) => {
  const { prompt, type, userId = "default_user" } = req.body;
  if (!prompt)
    return res.status(400).json({ error: "Please provide a prompt." });

  try {
    const dataset = type === "cot" ? cotData : type === "tot" ? totData : null;
    if (!dataset || dataset.length === 0)
      return res
        .status(400)
        .json({ error: "❌ Dataset not loaded or invalid type." });

    const previousContext = conversationMemory[userId] || null;

    // 1️⃣ Direct Match
    const directMatch = dataset.find(
      (item) =>
        item.question &&
        item.question.toLowerCase().includes(prompt.toLowerCase())
    );
    if (directMatch) {
      const answer = formatAnswer(directMatch, type);
      conversationMemory[userId] = { lastQuestion: prompt, lastAnswer: answer };
      saveMemory();
      return res.json({ text: answer });
    }

    // 2️⃣ JS Semantic Search
    const { best_match, best_score } = semanticSearchJS(dataset, prompt);
    if (best_match && best_score > 0.7) {
      const answer = formatAnswer(best_match, type);
      conversationMemory[userId] = { lastQuestion: prompt, lastAnswer: answer };
      saveMemory();
      return res.json({ text: answer });
    }

    // 3️⃣ Python Embeddings
    const pyResult = await semanticSearchPython(dataset, prompt);
    if (pyResult.best_match && pyResult.best_score >= 0.9) {
      const answer = formatAnswer(pyResult.best_match, type);
      conversationMemory[userId] = { lastQuestion: prompt, lastAnswer: answer };
      saveMemory();
      return res.json({ text: answer });
    }

    // 4️⃣ Gemini fallback
    const gptAnswer = await generateCoT(prompt, type, previousContext);
    conversationMemory[userId] = { lastQuestion: prompt, lastAnswer: gptAnswer };
    saveMemory();

    return res.json({ text: gptAnswer });
  } catch (err) {
    console.error("❌ Backend error:", err);
    return res.json({
      text: `⚠️ Something went wrong. Please try again. (${err.message})`,
    });
  }
});

// ---- Start Server ----
const PORT = process.env.PORT || 3030;
app.listen(PORT, () =>
  console.log(`🚀 Backend running on port ${PORT} with CoT & ToT support`)
);
