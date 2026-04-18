class MemorySystem {
    constructor() {
        this.conversationHistory = [];
        this.maxHistorySize = 50; // Keep last 50 conversations
    }

    // Add a new conversation to memory
    addConversation(userMessage, aiResponse, toolsUsed = []) {
        const conversation = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            userMessage,
            aiResponse,
            toolsUsed
        };
        
        this.conversationHistory.push(conversation);
        
        // Keep only the last maxHistorySize conversations
        if (this.conversationHistory.length > this.maxHistorySize) {
            this.conversationHistory = this.conversationHistory.slice(-this.maxHistorySize);
        }
        
        return conversation;
    }

    // Get last N conversations
    getLastConversations(count = 3) {
        return this.conversationHistory.slice(-count);
    }

    // Get all conversations
    getAllConversations() {
        return this.conversationHistory;
    }

    // Clear all conversation history
    clearHistory() {
        this.conversationHistory = [];
    }

    // Format conversations for context in AI prompts
    formatForContext(count = 3) {
        const conversations = this.getLastConversations(count);
        return conversations.map(conv => ({
            user: conv.userMessage,
            assistant: conv.aiResponse,
            tools: conv.toolsUsed,
            timestamp: conv.timestamp
        }));
    }

    // Search conversations by keyword
    searchByKeyword(keyword) {
        return this.conversationHistory.filter(conv => 
            conv.userMessage.toLowerCase().includes(keyword.toLowerCase()) ||
            conv.aiResponse.toLowerCase().includes(keyword.toLowerCase())
        );
    }
}

module.exports = MemorySystem;
