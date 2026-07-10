const express = require('express');
const router = express.Router();
const conversationService = require('../services/conversationService');
const { protect } = require('../middleware/authMiddleware');

// All conversation routes are protected
router.use(protect);

// @desc    Get all conversations for logged in user
// @route   GET /api/conversations
router.get('/', async (req, res) => {
  try {
    const conversations = await conversationService.getConversations(req.user._id);
    res.json(conversations);
  } catch (error) {
    res.status(500).json({ error: 'Server error fetching conversations' });
  }
});

// @desc    Create new conversation
// @route   POST /api/conversations
router.post('/', async (req, res) => {
  try {
    const { model } = req.body;
    const conversation = await conversationService.createConversation(req.user._id, model);
    res.status(201).json(conversation);
  } catch (error) {
    res.status(500).json({ error: 'Server error creating conversation' });
  }
});

// @desc    Get conversation by ID
// @route   GET /api/conversations/:id
router.get('/:id', async (req, res) => {
  try {
    const conversation = await conversationService.getConversationById(req.params.id, req.user._id);
    res.json(conversation);
  } catch (error) {
    res.status(404).json({ error: 'Conversation not found or unauthorized' });
  }
});

// @desc    Rename conversation
// @route   PUT /api/conversations/:id
router.put('/:id', async (req, res) => {
  try {
    const { title } = req.body;
    const conversation = await conversationService.renameConversation(req.params.id, req.user._id, title);
    res.json(conversation);
  } catch (error) {
    res.status(404).json({ error: 'Conversation not found or unauthorized' });
  }
});

// @desc    Delete conversation
// @route   DELETE /api/conversations/:id
router.delete('/:id', async (req, res) => {
  try {
    await conversationService.deleteConversation(req.params.id, req.user._id);
    res.json({ success: true });
  } catch (error) {
    res.status(404).json({ error: 'Conversation not found or unauthorized' });
  }
});

module.exports = router;
