const axios = require('axios');
const conversationService = require('./conversationService');

const OLLAMA_BASE = process.env.OLLAMA_URL || 'http://localhost:11434';

const streamChat = async (res, conversation, userMessageContent, userImages) => {
  try {
    // Save user message to DB
    await conversationService.addMessage(
      conversation._id,
      'user',
      userMessageContent,
      userImages
    );

    // Fetch full history to send to Ollama
    const messages = await require('../models/Message').find({ conversationId: conversation._id }).sort({ createdAt: 1 });
    
    // Format for Ollama
    const ollamaMessages = messages.map((m) => {
      const obj = { role: m.role, content: m.content };
      if (m.images && m.images.length > 0) obj.images = m.images;
      return obj;
    });

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const ollamaRes = await axios.post(
      `${OLLAMA_BASE}/api/chat`,
      {
        model: conversation.model,
        messages: ollamaMessages,
        stream: true,
      },
      { responseType: 'stream' }
    );

    const stream = ollamaRes.data;
    let buffer = '';
    let fullAssistantContent = '';

    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop(); // keep incomplete line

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
          // Skip malformed JSON
        }
      }
    });

    stream.on('end', async () => {
      // Process remaining buffer
      if (buffer.trim()) {
        try {
          const parsed = JSON.parse(buffer);
          if (parsed.message && parsed.message.content) {
            const token = parsed.message.content;
            fullAssistantContent += token;
            res.write(`data: ${JSON.stringify({ content: token })}\n\n`);
          }
        } catch (e) {}
      }

      // Save assistant message
      await conversationService.addMessage(
        conversation._id,
        'assistant',
        fullAssistantContent
      );
      
      // Update conversation updatedAt
      conversation.updatedAt = new Date();
      await conversation.save();

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    });

    stream.on('error', (err) => {
      console.error('Ollama stream error:', err.message);
      res.write(`data: ${JSON.stringify({ error: 'Stream error from Ollama.' })}\n\n`);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    });

  } catch (err) {
    console.error('Cannot connect to Ollama:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Cannot connect to Ollama. Make sure it is running.' });
    } else {
      res.write(`data: ${JSON.stringify({ error: 'Cannot connect to Ollama. Make sure it is running.' })}\n\n`);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    }
  }
};

const unloadModel = async (model) => {
  await axios.post(`${OLLAMA_BASE}/api/generate`, {
    model: model,
    keep_alive: 0
  });
};

const listModels = async () => {
  const response = await axios.get(`${OLLAMA_BASE}/api/tags`);
  return response.data;
};

module.exports = {
  streamChat,
  unloadModel,
  listModels
};
