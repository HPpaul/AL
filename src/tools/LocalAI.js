class LocalAI {
    constructor() {
        this.responses = {
            greeting: [
                "Hello! I'm your AI assistant with access to 9 powerful tools. How can I help you today?",
                "Hi there! I can help with web search, terminal commands, time info, skin cancer detection, face recognition, and more. What would you like to do?",
                "Welcome! I have access to various tools including machine learning, voice processing, and vector databases. What can I assist you with?"
            ],
            help: [
                "I have 9 tools available: websearch, terminal, get_current_time, fetch_url, skin_cancer_detect, vector_database, machine_learning, face_recognition, and voice. Just tell me what you need!",
                "My capabilities include: searching the web, running commands, getting current time, fetching URLs, detecting skin cancer, face recognition, machine learning analysis, vector search, and voice processing. How can I help?",
                "I can help you with real-time information using various tools. Try asking me to search for something, get the time, or use any of my specialized tools!"
            ],
            time: [
                "I can get the current time for you! Just ask 'what time is it' and I'll use my time tool.",
                "Let me check the current time for you using my time tool.",
                "I'll get the current date and time for you right now."
            ],
            search: [
                "I can search the web for you! Just tell me what you're looking for.",
                "Let me search the internet for that information.",
                "I'll use my web search tool to find current information for you."
            ],
            default: [
                "I'm here to help! I can search the web, run commands, get time information, detect skin cancer, recognize faces, analyze data with machine learning, process voice, and more. What would you like me to do?",
                "I have access to 9 different tools to help you. Try asking me to search for information, get the current time, or use any of my specialized tools!",
                "I'm your AI assistant with multiple capabilities. I can help with web searches, terminal commands, time queries, URL fetching, skin cancer detection, face recognition, machine learning, vector databases, and voice processing. How can I assist?"
            ]
        };
    }

    generateResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        // Check for specific intents
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
            return this.getRandomResponse('greeting');
        }
        
        if (lowerMessage.includes('help') || lowerMessage.includes('what can you do') || lowerMessage.includes('tools')) {
            return this.getRandomResponse('help');
        }
        
        if (lowerMessage.includes('time') || lowerMessage.includes('date') || lowerMessage.includes('what time')) {
            return this.getRandomResponse('time');
        }
        
        if (lowerMessage.includes('search') || lowerMessage.includes('find') || lowerMessage.includes('look up')) {
            return this.getRandomResponse('search');
        }
        
        // Default response
        return this.getRandomResponse('default');
    }

    getRandomResponse(category) {
        const responses = this.responses[category];
        return responses[Math.floor(Math.random() * responses.length)];
    }

    // Check if message contains tool keywords
    detectToolIntent(message) {
        const lowerMessage = message.toLowerCase();
        
        if (lowerMessage.includes('time') || lowerMessage.includes('date')) {
            return 'get_current_time';
        }
        
        if (lowerMessage.includes('search') || lowerMessage.includes('find')) {
            return 'websearch';
        }
        
        if (lowerMessage.includes('terminal') || lowerMessage.includes('command') || lowerMessage.includes('run')) {
            return 'terminal';
        }
        
        if (lowerMessage.includes('fetch') || lowerMessage.includes('url') || lowerMessage.includes('website')) {
            return 'fetch_url';
        }
        
        if (lowerMessage.includes('skin') || lowerMessage.includes('cancer') || lowerMessage.includes('melanoma')) {
            return 'skin_cancer_detect';
        }
        
        if (lowerMessage.includes('face') || lowerMessage.includes('recognize') || lowerMessage.includes('detect face')) {
            return 'face_recognition';
        }
        
        if (lowerMessage.includes('voice') || lowerMessage.includes('speech') || lowerMessage.includes('audio')) {
            return 'voice';
        }
        
        if (lowerMessage.includes('machine learning') || lowerMessage.includes('ml') || lowerMessage.includes('classify')) {
            return 'machine_learning';
        }
        
        if (lowerMessage.includes('vector') || lowerMessage.includes('search similar') || lowerMessage.includes('embedding')) {
            return 'vector_database';
        }
        
        return null;
    }
}

module.exports = LocalAI;
