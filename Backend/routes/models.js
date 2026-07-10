const express = require('express');
const router = express.Router();
const ollamaService = require('../services/ollamaService');

// @desc    List available Ollama models
// @route   GET /api/models
router.get('/', async (req, res) => {
  try {
    const models = await ollamaService.listModels();
    res.json(models);
  } catch (error) {
    res.json({ models: [], error: 'Ollama not available' });
  }
});

// @desc    Unload an Ollama model
// @route   POST /api/models/unload
router.post('/unload', async (req, res) => {
  const { model } = req.body;
  if (!model) return res.status(400).json({ error: 'Model is required' });
  
  try {
    await ollamaService.unloadModel(model);
    res.json({ success: true, message: `Unloaded ${model}` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to unload model' });
  }
});

module.exports = router;
