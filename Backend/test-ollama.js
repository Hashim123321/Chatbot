const axios = require('axios');

async function test() {
  try {
    const titleRes = await axios.post(`http://localhost:11434/api/chat`, {
      model: "qwen2.5:3b",
      messages: [
        { role: "user", content: "Conversation history:\nUser: Explain quantum computing in simple terms\nAssistant: Quantum computing is...\n\nGenerate a concise title (max 5 words) for this conversation. Reply with ONLY the title, nothing else." }
      ],
      stream: false,
    });
    console.log(titleRes.data);
  } catch (e) {
    console.error(e.message, e.response?.data);
  }
}

test();
