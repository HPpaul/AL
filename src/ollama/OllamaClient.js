const axios = require('axios');

class OllamaClient {
    constructor(baseURL = 'http://localhost:11434') {
        this.baseURL = baseURL;
        this.client = axios.create({
            baseURL: this.baseURL,
            timeout: 120000, // Increased timeout to 120 seconds for model loading
            headers: {
                'Content-Type': 'application/json'
            }
        });
    }

    // Check if Ollama is available
    async isAvailable() {
        try {
            const response = await this.client.get('/api/tags', { timeout: 5000 });
            return true;
        } catch (error) {
            console.error('Ollama not available:', error.message);
            return false;
        }
    }

    // List available models
    async listModels() {
        try {
            const response = await this.client.get('/api/tags');
            return response.data.models || [];
        } catch (error) {
            if (error.code === 'ECONNREFUSED') {
                throw new Error('Ollama is not running. Please start Ollama on port 11434.');
            }
            throw new Error(`Failed to list models: ${error.message}`);
        }
    }

    // Generate completion with tool calling support
    async generate(model, prompt, options = {}) {
        try {
            const payload = {
                model: model,
                prompt: prompt,
                stream: false,
                options: {
                    temperature: 0.7,
                    top_p: 0.9,
                    ...options
                }
            };

            const response = await this.client.post('/api/generate', payload);
            return response.data;
        } catch (error) {
            if (error.code === 'ECONNREFUSED') {
                throw new Error('Ollama is not running. Please start Ollama on port 11434.');
            } else if (error.response) {
                const status = error.response.status;
                if (status === 502) {
                    throw new Error('Ollama server error (502). The model may be loading or unavailable.');
                } else if (status === 404) {
                    throw new Error(`Model '${model}' not found. Please pull the model first: ollama pull ${model}`);
                }
                throw new Error(`Ollama API error (${status}): ${error.response.data?.error || error.message}`);
            }
            throw new Error(`Failed to generate response: ${error.message}`);
        }
    }

    // Chat completion
    async chat(model, messages, options = {}) {
        try {
            const payload = {
                model: model,
                messages: messages,
                stream: false,
                options: {
                    temperature: 0.7,
                    top_p: 0.9,
                    ...options
                }
            };

            const response = await this.client.post('/api/chat', payload);
            return response.data;
        } catch (error) {
            if (error.code === 'ECONNREFUSED') {
                throw new Error('Ollama is not running. Please start Ollama on port 11434.');
            } else if (error.response) {
                const status = error.response.status;
                if (status === 502) {
                    throw new Error('Ollama server error (502). The model may be loading or unavailable.');
                } else if (status === 404) {
                    throw new Error(`Model '${model}' not found. Please pull the model first: ollama pull ${model}`);
                }
                throw new Error(`Ollama API error (${status}): ${error.response.data?.error || error.message}`);
            }
            throw new Error(`Failed to generate chat response: ${error.message}`);
        }
    }

    // Generate with tools
    async generateWithTools(model, prompt, tools, options = {}) {
        try {
            // Add tool information to the prompt
            const toolPrompt = this.buildToolPrompt(tools);
            const fullPrompt = `${toolPrompt}\n\nUser: ${prompt}\n\nAssistant:`;

            return await this.generate(model, fullPrompt, options);
        } catch (error) {
            throw error;
        }
    }

    // Build tool prompt for AI
    buildToolPrompt(tools) {
        const toolDescriptions = tools.map(tool => {
            return `- ${tool.name}: ${tool.description}\n  Parameters: ${JSON.stringify(tool.parameters, null, 2)}`;
        }).join('\n\n');

        return `You have access to the following tools. When you need to use a tool, respond with TOOL_CALL: {"tool": "tool_name", "parameters": {...}}.

Available Tools:
${toolDescriptions}

Instructions:
1. Use tools when you need information that requires web search, terminal commands, current time, URL fetching, or specialized analysis.
2. Always format tool calls as: TOOL_CALL: {"tool": "tool_name", "parameters": {...}}
3. After receiving tool results, provide a helpful response based on the information.
4. If no tools are needed, respond directly to the user.`;
    }

    // Pull a model
    async pullModel(model) {
        try {
            const response = await this.client.post('/api/pull', { model: model });
            return response.data;
        } catch (error) {
            throw new Error(`Failed to pull model ${model}: ${error.message}`);
        }
    }

    // Get model info
    async getModelInfo(model) {
        try {
            const response = await this.client.post('/api/show', { name: model });
            return response.data;
        } catch (error) {
            throw new Error(`Failed to get model info for ${model}: ${error.message}`);
        }
    }

    // Check if model is available
    async isModelAvailable(modelName) {
        try {
            const models = await this.listModels();
            return models.some(model => model.name === modelName);
        } catch (error) {
            return false;
        }
    }
}

module.exports = OllamaClient;
