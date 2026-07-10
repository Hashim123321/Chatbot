const express = require('express');
const router = express.Router();
const ollamaService = require('../services/ollamaService');
const conversationService = require('../services/conversationService');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// @desc    Stream chat with Ollama
// @route   POST /api/chat
router.post('/', async (req, res) => {
  const { conversationId, message, images, model } = req.body;

  if (!conversationId || (!message && (!images || images.length === 0))) {
    return res.status(400).json({ error: 'conversationId and message/images are required' });
  }

  try {
    // Verify conversation belongs to user
    const conversation = await require('../models/Conversation').findOne({ 
      _id: conversationId, 
      userId: req.user._id 
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found or unauthorized' });
    }

    // Update model if changed mid-chat
    if (model && conversation.model !== model) {
      conversation.model = model;
      await conversation.save();
    }

    // Call service to handle SSE streaming
    await ollamaService.streamChat(res, conversation, message, images);
    
  } catch (error) {
    console.error('Chat error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Server error during chat processing' });
    } else {
      res.end();
    }
  }
});

module.exports = router;
