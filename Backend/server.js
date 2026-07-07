const express = require("express");
const cors = require("cors");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// ─── Constants ───────────────────────────────────────────────────────────────
const PORT = 3001;
const OLLAMA_BASE = "http://localhost:11434";
const DEFAULT_MODEL = "qwen3-vl:4b";
const DATA_DIR = path.join(__dirname, "data", "conversations");

// Ensure the data directory exists on startup
fs.mkdirSync(DATA_DIR, { recursive: true });

// ─── App setup ───────────────────────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

// ─── Request logging middleware ──────────────────────────────────────────────
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ─── Helper: conversation file path ─────────────────────────────────────────
function conversationPath(id) {
  return path.join(DATA_DIR, `${id}.json`);
}

// ─── Helper: load conversation from disk ────────────────────────────────────
function loadConversation(id) {
  const filePath = conversationPath(id);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw);
}

// ─── Helper: save conversation to disk ──────────────────────────────────────
function saveConversation(conversation) {
  const filePath = conversationPath(conversation.id);
  fs.writeFileSync(filePath, JSON.stringify(conversation, null, 2), "utf-8");
}

// ─── POST /api/chat — streaming chat with SSE ──────────────────────────────
app.post("/api/chat", async (req, res) => {
  const { conversationId, message, images, model } = req.body;

  if (!conversationId || (!message && (!images || images.length === 0))) {
    return res.status(400).json({ error: "conversationId and message/images are required" });
  }

  // Load or reject
  const conversation = loadConversation(conversationId);
  if (!conversation) {
    return res.status(404).json({ error: "Conversation not found" });
  }

  // Update conversation model if changed
  if (model) {
    conversation.model = model;
  }

  // Append user message
  conversation.messages.push({
    role: "user",
    content: message || "",
    images: images && images.length > 0 ? images : undefined,
    timestamp: new Date().toISOString(),
  });
  conversation.updatedAt = new Date().toISOString();
  saveConversation(conversation);

  // Set SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Build messages array for Ollama
  const ollamaMessages = conversation.messages.map((m) => {
    const obj = { role: m.role, content: m.content };
    if (m.images) obj.images = m.images;
    return obj;
  });

  let fullAssistantContent = "";

  try {
    const ollamaRes = await axios.post(
      `${OLLAMA_BASE}/api/chat`,
      {
        model: conversation.model || DEFAULT_MODEL,
        messages: ollamaMessages,
        stream: true,
      },
      { responseType: "stream" }
    );

    const stream = ollamaRes.data;
    let buffer = "";

    stream.on("data", (chunk) => {
      buffer += chunk.toString();

      // Ollama sends newline-delimited JSON
      const lines = buffer.split("\n");
      buffer = lines.pop(); // keep incomplete line in buffer

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const parsed = JSON.parse(line);
          if (parsed.message && parsed.message.content) {
            const token = parsed.message.content;
            fullAssistantContent += token;
            res.write(`data: ${JSON.stringify({ content: token })}\n\n`);
          }
        } catch (e) {
          // Skip malformed JSON fragments
        }
      }
    });

    stream.on("end", async () => {
      // Process any remaining buffer
      if (buffer.trim()) {
        try {
          const parsed = JSON.parse(buffer);
          if (parsed.message && parsed.message.content) {
            const token = parsed.message.content;
            fullAssistantContent += token;
            res.write(`data: ${JSON.stringify({ content: token })}\n\n`);
          }
        } catch (e) {
          // Skip
        }
      }

      // Save assistant message to conversation
      conversation.messages.push({
        role: "assistant",
        content: fullAssistantContent,
        timestamp: new Date().toISOString(),
      });
      conversation.updatedAt = new Date().toISOString();
      saveConversation(conversation);

      // Signal completion immediately so frontend loading stops
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();

      // Auto-generate title on first exchange (1 user + 1 assistant message)
      const userMessages = conversation.messages.filter((m) => m.role === "user");
      const assistantMessages = conversation.messages.filter((m) => m.role === "assistant");

      if (userMessages.length === 1 && assistantMessages.length === 1) {
        try {
          const titleRes = await axios.post(`${OLLAMA_BASE}/api/chat`, {
            model: conversation.model || DEFAULT_MODEL,
            messages: [
              { 
                role: "user", 
                content: `Conversation history:\nUser: ${userMessages[0].content}\nAssistant: ${assistantMessages[0].content}\n\nGenerate a concise title (max 5 words) for this conversation. Reply with ONLY the title, nothing else.` 
              }
            ],
            stream: false,
          });

          const generatedTitle =
            titleRes.data.message?.content?.trim() || "New Chat";
          conversation.title = generatedTitle;
          conversation.updatedAt = new Date().toISOString();
          saveConversation(conversation);
        } catch (e) {
          console.error("Failed to generate title:", e.message);
        }
      }
    });

    stream.on("error", (err) => {
      console.error("Ollama stream error:", err.message);
      res.write(
        `data: ${JSON.stringify({
          error: "Stream error from Ollama.",
        })}\n\n`
      );
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    });
  } catch (err) {
    console.error("Cannot connect to Ollama:", err.message);
    res.write(
      `data: ${JSON.stringify({
        error: "Cannot connect to Ollama. Make sure it is running.",
      })}\n\n`
    );
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  }
});

// ─── GET /api/conversations — list all conversations ────────────────────────
app.get("/api/conversations", (req, res) => {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      return res.json([]);
    }

    const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith(".json"));
    const conversations = files
      .map((file) => {
        try {
          const raw = fs.readFileSync(path.join(DATA_DIR, file), "utf-8");
          const data = JSON.parse(raw);
          return {
            id: data.id,
            title: data.title,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    res.json(conversations);
  } catch (err) {
    console.error("Error listing conversations:", err.message);
    res.json([]);
  }
});

// ─── GET /api/conversations/:id — get single conversation ───────────────────
app.get("/api/conversations/:id", (req, res) => {
  const conversation = loadConversation(req.params.id);
  if (!conversation) {
    return res.status(404).json({ error: "Conversation not found" });
  }
  res.json(conversation);
});

// ─── POST /api/conversations — create new conversation ──────────────────────
app.post("/api/conversations", (req, res) => {
  const model = req.body.model || DEFAULT_MODEL;
  const now = new Date().toISOString();

  const conversation = {
    id: crypto.randomUUID(),
    title: "New Chat",
    model,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };

  saveConversation(conversation);
  res.status(201).json(conversation);
});

// ─── PUT /api/conversations/:id — rename conversation ───────────────────────
app.put("/api/conversations/:id", (req, res) => {
  const conversation = loadConversation(req.params.id);
  if (!conversation) {
    return res.status(404).json({ error: "Conversation not found" });
  }

  if (req.body.title !== undefined) {
    conversation.title = req.body.title;
  }
  conversation.updatedAt = new Date().toISOString();
  saveConversation(conversation);

  res.json(conversation);
});

// ─── DELETE /api/conversations/:id — delete conversation ────────────────────
app.delete("/api/conversations/:id", (req, res) => {
  const filePath = conversationPath(req.params.id);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  res.json({ success: true });
});

// ─── GET /api/models — list available Ollama models ─────────────────────────
app.get("/api/models", async (req, res) => {
  try {
    const response = await axios.get(`${OLLAMA_BASE}/api/tags`);
    res.json(response.data);
  } catch (err) {
    console.error("Cannot reach Ollama for models:", err.message);
    res.json({ models: [], error: "Ollama not available" });
  }
});

// ─── POST /api/models/unload — Unload a model from VRAM ───────────────────
app.post("/api/models/unload", async (req, res) => {
  const { model } = req.body;
  if (!model) return res.status(400).json({ error: "Model is required" });
  try {
    // Calling generate with keep_alive: 0 unloads the model from memory in Ollama
    await axios.post(`${OLLAMA_BASE}/api/generate`, {
      model: model,
      keep_alive: 0
    });
    res.json({ success: true, message: `Unloaded ${model}` });
  } catch (err) {
    console.error("Failed to unload model:", err.message);
    res.status(500).json({ error: "Failed to unload model" });
  }
});

// ─── Error handling middleware ───────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`);
  res.status(500).json({ error: "Internal server error" });
});

// ─── Start server ───────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  console.log(`Data directory: ${DATA_DIR}`);
});