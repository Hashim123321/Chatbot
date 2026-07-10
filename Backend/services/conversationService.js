const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

const getConversations = async (userId) => {
  return await Conversation.find({ userId }).sort({ updatedAt: -1 });
};

const getConversationById = async (conversationId, userId) => {
  const conversation = await Conversation.findOne({ _id: conversationId, userId });
  if (!conversation) {
    throw new Error('Conversation not found');
  }
  
  const messages = await Message.find({ conversationId }).sort({ createdAt: 1 });
  
  return {
    ...conversation.toObject(),
    messages
  };
};

const createConversation = async (userId, model) => {
  return await Conversation.create({
    userId,
    model: model || process.env.DEFAULT_MODEL || 'qwen3-vl:4b',
    title: 'New Chat'
  });
};

const renameConversation = async (conversationId, userId, title) => {
  const conversation = await Conversation.findOneAndUpdate(
    { _id: conversationId, userId },
    { title },
    { new: true }
  );
  
  if (!conversation) {
    throw new Error('Conversation not found');
  }
  
  return conversation;
};

const deleteConversation = async (conversationId, userId) => {
  const conversation = await Conversation.findOne({ _id: conversationId, userId });
  if (!conversation) {
    throw new Error('Conversation not found');
  }
  
  await Message.deleteMany({ conversationId });
  await conversation.deleteOne();
  return true;
};

const addMessage = async (conversationId, role, content, images = []) => {
  const message = await Message.create({
    conversationId,
    role,
    content,
    images
  });

  // Instantly title the chat using the first few words of the user's first message
  if (role === 'user') {
    const conv = await Conversation.findById(conversationId);
    if (conv && conv.title === 'New Chat') {
      const words = content.trim().split(/\s+/).slice(0, 5).join(' ');
      conv.title = words.length < content.length ? words + '...' : words;
      await conv.save();
    }
  }

  return message;
};

const updateConversationModel = async (conversationId, userId, model) => {
  return await Conversation.findOneAndUpdate(
    { _id: conversationId, userId },
    { model },
    { new: true }
  );
};

module.exports = {
  getConversations,
  getConversationById,
  createConversation,
  renameConversation,
  deleteConversation,
  addMessage,
  updateConversationModel
};
