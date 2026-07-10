const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    default: 'New Chat',
  },
  model: {
    type: String,
    required: true,
  }
}, { timestamps: true });

module.exports = mongoose.model('Conversation', conversationSchema);
