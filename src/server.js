const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const MemorySystem = require('./memory/MemorySystem');
const OllamaClient = require('./ollama/OllamaClient');
const ToolCallSystem = require('./tools/ToolCallSystem');
const LocalAI = require('./tools/LocalAI');
const ModelSelector = require('./config/ModelSelector');
const errorHandler = require('./middleware/errorHandler');
const { chat: chatLimiter, tools: toolsLimiter, general: generalLimiter } = require('./middleware/rateLimiter');

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize systems
const memory = new MemorySystem();
const ollama = new OllamaClient();
const toolSystem = new ToolCallSystem();
const localAI = new LocalAI();
const modelSelector = new ModelSelector();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend/build')));

// Routes

// Health check
app.get('/api/health', generalLimiter, (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Get available models
app.get('/api/models', generalLimiter, async (req, res) => {
    try {
        const models = await ollama.listModels();
        
        // Update model selector with available models
        modelSelector.updateAvailableModels(models);
        
        // Get all configured models
        const configuredModels = require('./config/models').getAllModels();
        const allModelNames = Object.keys(configuredModels);
        
        res.json({ 
            available: allModelNames,
            installed: models.map(m => m.name),
            all: models,
            modelInfo: modelSelector.getAllModels(),
            supportsAutoSelection: true
        });
    } catch (error) {
        next(error);
    }
});

// Preview model selection without sending message
app.post('/api/select-model', generalLimiter, async (req, res) => {
    try {
        const { message } = req.body;
        
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }
        
        // Update available models
        try {
            const availableModels = await ollama.listModels();
            modelSelector.updateAvailableModels(availableModels);
        } catch (e) {
            console.log('Could not fetch models for selector:', e.message);
        }
        
        // Get model selection
        const selection = modelSelector.selectModel(message);
        
        res.json({
            selection,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        next(error);
    }
});

// Get available tools
app.get('/api/tools', generalLimiter, (req, res) => {
    res.json({ tools: toolSystem.getAvailableTools() });
});

// Chat with AI
app.post('/api/chat', chatLimiter, async (req, res, next) => {
    try {
        const { message, model: requestedModel = 'auto', useMemory = true } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // Automatic model selection
        let selectedModel = requestedModel;
        let modelSelectionInfo = null;
        
        if (requestedModel === 'auto') {
            // Update available models in selector
            try {
                const availableModels = await ollama.listModels();
                modelSelector.updateAvailableModels(availableModels);
            } catch (e) {
                console.log('Could not fetch models for selector:', e.message);
            }
            
            // Select best model
            modelSelectionInfo = modelSelector.selectModel(message);
            selectedModel = modelSelectionInfo.model;
            console.log(`Auto-selected model: ${selectedModel} (${modelSelectionInfo.reason})`);
        }

        // Build conversation context
        let messages = [{ role: 'user', content: message }];
        
        if (useMemory) {
            const context = memory.formatForContext(3);
            const contextMessages = context.flatMap(conv => [
                { role: 'user', content: conv.user },
                { role: 'assistant', content: conv.assistant }
            ]);
            messages = [...contextMessages, { role: 'user', content: message }];
        }

        // Add system message
        const systemMessage = {
            role: 'system',
            content: `You are an AI assistant with access to real-time information through tools. 
Current date: ${new Date().toLocaleDateString()}
If the user asks for current information, news, or recent events, use the websearch tool.
Be helpful, accurate, and concise.`
        };
        messages = [systemMessage, ...messages];

        // Generate response with tool support
        let response;
        try {
            // Extract the last user message for the prompt
            const userPrompt = messages.filter(m => m.role === 'user').pop()?.content || message;
            response = await ollama.generateWithTools(selectedModel, userPrompt, toolSystem.getAvailableTools());
        } catch (error) {
            if (error.message.includes('Ollama is not running')) {
                return res.status(503).json({
                    error: 'Ollama service unavailable',
                    message: 'Please start Ollama on port 11434. Install from https://ollama.com',
                    details: error.message
                });
            } else if (error.message.includes('llama runner process has terminated') || 
                       error.message.includes('500') || 
                       error.message.includes('502') ||
                       error.message.includes('connection was forcibly closed') ||
                       error.message.includes('wsarecv') ||
                       error.message.includes('unavailable') ||
                       error.message.includes('read tcp')) {
                // Model crashed or connection closed - provide fallback response
                console.error('Model/Connection error:', error.message);
                
                // Try to execute any tool commands directly from the user's message
                let toolResult = null;
                const lowerMessage = message.toLowerCase();
                
                // Check for tool intent
                const detectedTool = localAI.detectToolIntent(message);
                
                if (detectedTool) {
                    // Execute the detected tool
                    try {
                        toolResult = await toolSystem.executeTool({ tool: detectedTool, parameters: {} });
                    } catch (toolError) {
                        console.error('Tool execution error:', toolError);
                    }
                }
                
                // Generate local AI response
                const localResponse = localAI.generateResponse(message);
                
                const fallbackResponse = toolResult 
                    ? `${localResponse}\n\n**Tool executed:**\n${JSON.stringify(toolResult, null, 2)}`
                    : `${localResponse}\n\n*Note: Cloud AI model unavailable. Using local fallback mode. For full AI capabilities, install local Ollama models.*`;

                return res.json({
                    response: fallbackResponse,
                    model: selectedModel,
                    modelSelection: modelSelectionInfo,
                    toolsUsed: toolResult ? [{ tool: 'auto_executed', result: toolResult }] : [],
                    fallback: true,
                    timestamp: new Date().toISOString()
                });
            }
            throw error;
        }
        
        let aiResponse = response?.message?.content || response?.response || 'No response from AI';
        let toolsUsed = [];

        // Check if AI wants to use a tool
        const toolCall = toolSystem.parseToolCall(aiResponse);
        
        if (toolCall) {
            // Execute the tool
            const toolResult = await toolSystem.executeTool(toolCall);
            toolsUsed.push({ tool: toolCall.tool, result: toolResult });

            // Add tool result to conversation and get final response
            messages.push({ role: 'assistant', content: aiResponse });
            messages.push({ 
                role: 'user', 
                content: `Tool result: ${JSON.stringify(toolResult, null, 2)}. Please provide a helpful response based on this information.` 
            });

            const finalResponse = await ollama.chat(selectedModel, messages);
            aiResponse = finalResponse?.message?.content || finalResponse?.response || 'No response';
        }

        // Store in memory
        if (useMemory) {
            memory.addConversation(message, aiResponse, toolsUsed);
        }

        res.json({
            response: aiResponse,
            model: selectedModel,
            modelSelection: modelSelectionInfo,
            toolsUsed,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Chat error:', error);
        next(error);
    }
});

// Get conversation history
app.get('/api/memory', generalLimiter, (req, res) => {
    const { count = 10 } = req.query;
    const conversations = memory.getLastConversations(parseInt(count));
    res.json({ conversations });
});

// Clear memory
app.delete('/api/memory', generalLimiter, (req, res) => {
    memory.clearHistory();
    res.json({ message: 'Memory cleared successfully' });
});

// Search conversations
app.get('/api/memory/search', generalLimiter, (req, res) => {
    const { q } = req.query;
    if (!q) {
        return res.status(400).json({ error: 'Search query is required' });
    }
    
    const results = memory.searchByKeyword(q);
    res.json({ results });
});

// Execute tool directly
app.post('/api/tools/:toolName', toolsLimiter, async (req, res, next) => {
    try {
        const { toolName } = req.params;
        const parameters = req.body;

        const toolCall = { tool: toolName, parameters };
        const result = await toolSystem.executeTool(toolCall);
        
        res.json(result);
    } catch (error) {
        next(error);
    }
});

// Serve React app
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/build/index.html'));
});

// Error handling middleware
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
    console.log(`🚀 AI Tool Call Backend running on port ${PORT}`);
    console.log(`📊 API endpoints:`);
    console.log(`   GET  /api/health - Health check`);
    console.log(`   GET  /api/models - Available models`);
    console.log(`   GET  /api/tools - Available tools`);
    console.log(`   POST /api/chat - Chat with AI`);
    console.log(`   GET  /api/memory - Conversation history`);
    console.log(`   POST /api/tools/:toolName - Execute tool directly`);
    console.log(`🔗 Ollama endpoint: http://localhost:11434`);
});

module.exports = app;
