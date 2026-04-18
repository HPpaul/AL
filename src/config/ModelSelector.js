/**
 * Automatic Model Selection System
 * Selects the best model based on query complexity, task type, and availability
 */

class ModelSelector {
    constructor() {
        // Model definitions with capabilities and constraints
        this.models = {
            'gemma3:270m': {
                size: '270M',
                ramRequired: 0.5, // GB
                capabilities: ['basic_chat', 'simple_qa', 'greeting'],
                speed: 'very_fast',
                quality: 'basic',
                maxTokens: 2048,
                bestFor: ['quick_responses', 'low_resource', 'simple_tasks']
            },
            'gemma:2b': {
                size: '2B',
                ramRequired: 4,
                capabilities: ['chat', 'qa', 'reasoning', 'tool_use', 'summarization'],
                speed: 'fast',
                quality: 'good',
                maxTokens: 4096,
                bestFor: ['general_chat', 'tool_usage', 'balanced_performance']
            },
            'gemma2:2b': {
                size: '2B',
                ramRequired: 4,
                capabilities: ['chat', 'qa', 'reasoning', 'tool_use', 'code', 'summarization'],
                speed: 'fast',
                quality: 'good',
                maxTokens: 4096,
                bestFor: ['general_chat', 'coding', 'tool_usage', 'improved_accuracy']
            },
            'ALmodle:latest': {
                size: '7B',
                ramRequired: 8,
                capabilities: ['chat', 'qa', 'reasoning', 'analysis', 'tool_use', 'code'],
                speed: 'moderate',
                quality: 'very_good',
                maxTokens: 8192,
                bestFor: ['complex_reasoning', 'detailed_analysis', 'coding_tasks']
            },
            'al:latest': {
                size: '7B',
                ramRequired: 8,
                capabilities: ['chat', 'qa', 'reasoning', 'analysis', 'tool_use', 'code'],
                speed: 'moderate',
                quality: 'very_good',
                maxTokens: 8192,
                bestFor: ['complex_reasoning', 'analysis', 'professional_tasks']
            },
            'deepseek-v3.1:671b-cloud': {
                size: '671B',
                ramRequired: 0, // Cloud model, no local RAM needed
                capabilities: ['chat', 'qa', 'reasoning', 'analysis', 'coding', 'math', 'all_tasks'],
                speed: 'depends_on_network',
                quality: 'excellent',
                maxTokens: 32000,
                bestFor: ['complex_tasks', 'advanced_reasoning', 'professional_work', 'cloud_only'],
                cloud: true
            },
            'gpt-oss:120b-cloud': {
                size: '120B',
                ramRequired: 0,
                capabilities: ['chat', 'qa', 'reasoning', 'analysis', 'coding', 'creative_writing'],
                speed: 'depends_on_network',
                quality: 'excellent',
                maxTokens: 16000,
                bestFor: ['complex_tasks', 'creative_work', 'advanced_analysis', 'cloud_only'],
                cloud: true
            },
            'kimi-k2.5:cloud': {
                size: 'unknown',
                ramRequired: 0,
                capabilities: ['chat', 'qa', 'reasoning', 'long_context', 'analysis'],
                speed: 'depends_on_network',
                quality: 'excellent',
                maxTokens: 128000,
                bestFor: ['long_documents', 'complex_analysis', 'cloud_only'],
                cloud: true
            },
            'qwen3.5:397b-cloud': {
                size: '397B',
                ramRequired: 0,
                capabilities: ['chat', 'qa', 'reasoning', 'analysis', 'coding', 'math', 'all_tasks', 'creative_writing'],
                speed: 'depends_on_network',
                quality: 'excellent',
                maxTokens: 32000,
                bestFor: ['complex_tasks', 'advanced_reasoning', 'professional_work', 'cloud_only'],
                cloud: true
            }
        };

        this.availableModels = [];
    }

    /**
     * Update list of available models from Ollama
     */
    updateAvailableModels(ollamaModels) {
        this.availableModels = ollamaModels.map(m => m.name);
        console.log('Available models:', this.availableModels);
    }

    /**
     * Analyze query to determine complexity and requirements
     */
    analyzeQuery(message) {
        const lowerMessage = message.toLowerCase();
        
        const analysis = {
            complexity: 'simple',
            requiresTools: false,
            requiresReasoning: false,
            requiresCode: false,
            requiresLongContext: false,
            requiresCloud: false,
            priority: ['speed', 'accuracy']
        };

        // Check for tool usage indicators
        const toolKeywords = [
            'search', 'find', 'look up', 'current', 'latest', 'news', 'weather',
            'time', 'date', 'terminal', 'command', 'run', 'execute',
            'skin cancer', 'melanoma', 'detect', 'face', 'recognition',
            'vector', 'database', 'machine learning', 'ml', 'voice', 'audio'
        ];
        
        if (toolKeywords.some(kw => lowerMessage.includes(kw))) {
            analysis.requiresTools = true;
            analysis.complexity = 'moderate';
        }

        // Check for reasoning requirements
        const reasoningKeywords = [
            'explain', 'why', 'how', 'analyze', 'compare', 'contrast',
            'evaluate', 'solve', 'calculate', 'reason', 'think'
        ];
        
        if (reasoningKeywords.some(kw => lowerMessage.includes(kw))) {
            analysis.requiresReasoning = true;
            analysis.complexity = 'moderate';
        }

        // Check for code
        if (lowerMessage.includes('code') || lowerMessage.includes('program') || 
            lowerMessage.includes('function') || lowerMessage.includes('script')) {
            analysis.requiresCode = true;
            analysis.complexity = 'moderate';
        }

        // Check for long context (document analysis)
        if (message.length > 2000 || lowerMessage.includes('document') || 
            lowerMessage.includes('long text') || lowerMessage.includes('summarize this')) {
            analysis.requiresLongContext = true;
            analysis.complexity = 'complex';
        }

        // Check if explicitly requesting cloud model
        if (lowerMessage.includes('best model') || lowerMessage.includes('most accurate') ||
            lowerMessage.includes('deep analysis')) {
            analysis.requiresCloud = true;
            analysis.complexity = 'complex';
        }

        // Adjust complexity based on message length
        if (message.length > 500) {
            analysis.complexity = 'moderate';
        }
        if (message.length > 2000) {
            analysis.complexity = 'complex';
        }

        return analysis;
    }

    /**
     * Score each available model for the given task
     */
    scoreModels(analysis) {
        const scores = [];

        for (const [modelName, capabilities] of Object.entries(this.models)) {
            // Skip cloud models if not explicitly requested (to save bandwidth)
            if (capabilities.cloud && !analysis.requiresCloud) {
                continue;
            }

            let score = 0;

            // Base score by quality
            switch (capabilities.quality) {
                case 'basic': score += 1; break;
                case 'good': score += 3; break;
                case 'very_good': score += 5; break;
                case 'excellent': score += 7; break;
            }

            // Adjust for complexity
            if (analysis.complexity === 'simple') {
                // Prefer fast, small models for simple tasks
                if (capabilities.speed === 'very_fast') score += 5;
                if (capabilities.speed === 'fast') score += 3;
                // Penalize large/cloud models for simple tasks
                if (capabilities.cloud) score -= 3;
                if (capabilities.ramRequired > 8) score -= 2;
            }
            
            if (analysis.complexity === 'moderate') {
                // Balanced approach
                if (capabilities.quality === 'good' || capabilities.quality === 'very_good') score += 3;
                if (capabilities.speed === 'fast') score += 2;
            }
            
            if (analysis.complexity === 'complex') {
                // Prefer high-quality models
                if (capabilities.quality === 'excellent') score += 10;
                if (capabilities.quality === 'very_good') score += 5;
                // Prefer models with reasoning
                if (capabilities.bestFor.includes('complex_reasoning')) score += 3;
            }

            // Task-specific scoring
            if (analysis.requiresTools && capabilities.bestFor.includes('tool_usage')) {
                score += 3;
            }

            if (analysis.requiresCode && capabilities.bestFor.includes('coding')) {
                score += 3;
            }

            if (analysis.requiresReasoning && capabilities.bestFor.includes('complex_reasoning')) {
                score += 3;
            }

            if (analysis.requiresLongContext && capabilities.maxTokens > 8000) {
                score += 5;
            }

            // Check if model is available locally
            const isAvailable = this.availableModels.some(m => 
                m === modelName || m.startsWith(modelName.split(':')[0])
            );
            
            if (!isAvailable && !capabilities.cloud) {
                score -= 10; // Heavily penalize unavailable local models
            }

            scores.push({
                model: modelName,
                score: score,
                capabilities: capabilities,
                available: isAvailable || capabilities.cloud
            });
        }

        // Sort by score descending
        return scores.sort((a, b) => b.score - a.score);
    }

    /**
     * Select the best model for the given message
     */
    selectModel(message, preferredModel = null) {
        // If user explicitly specified a model, use it
        if (preferredModel && preferredModel !== 'auto') {
            const modelExists = this.availableModels.some(m => m.includes(preferredModel)) ||
                              this.models[preferredModel]?.cloud;
            
            if (modelExists) {
                return {
                    model: preferredModel,
                    reason: 'User selected',
                    confidence: 1.0
                };
            }
        }

        // Analyze the query
        const analysis = this.analyzeQuery(message);
        console.log('Query analysis:', analysis);

        // Score all models
        const scoredModels = this.scoreModels(analysis);
        console.log('Model scores:', scoredModels.slice(0, 3).map(m => ({ model: m.model, score: m.score })));

        if (scoredModels.length === 0) {
            // Fallback to gemma2:2b or first available
            const fallback = this.availableModels.find(m => m.includes('gemma')) || 
                           this.availableModels[0] || 
                           'gemma2:2b';
            
            return {
                model: fallback,
                reason: 'Fallback - no models scored well',
                confidence: 0.5
            };
        }

        // Select top model
        const bestModel = scoredModels[0];
        
        return {
            model: bestModel.model,
            reason: this.generateReason(analysis, bestModel),
            confidence: this.calculateConfidence(scoredModels),
            alternatives: scoredModels.slice(1, 3).map(m => m.model),
            analysis: analysis
        };
    }

    /**
     * Generate human-readable reason for model selection
     */
    generateReason(analysis, selectedModel) {
        const reasons = [];
        
        if (analysis.complexity === 'simple') {
            reasons.push('fast response for simple query');
        } else if (analysis.complexity === 'complex') {
            reasons.push('high capability for complex task');
        }

        if (analysis.requiresTools) {
            reasons.push('good tool usage');
        }

        if (analysis.requiresCode) {
            reasons.push('coding proficiency');
        }

        if (selectedModel.capabilities.cloud) {
            reasons.push('cloud model with superior capabilities');
        } else if (selectedModel.capabilities.speed === 'very_fast') {
            reasons.push('very fast inference');
        }

        return reasons.join(', ') || 'balanced performance';
    }

    /**
     * Calculate confidence score based on score distribution
     */
    calculateConfidence(scoredModels) {
        if (scoredModels.length < 2) return 1.0;
        
        const topScore = scoredModels[0].score;
        const secondScore = scoredModels[1].score;
        
        if (topScore === 0) return 0.5;
        
        const gap = topScore - secondScore;
        const confidence = Math.min(0.5 + (gap / topScore) * 0.5, 1.0);
        
        return confidence;
    }

    /**
     * Get model info
     */
    getModelInfo(modelName) {
        return this.models[modelName] || null;
    }

    /**
     * List all supported models
     */
    getAllModels() {
        return Object.entries(this.models).map(([name, info]) => ({
            name,
            ...info,
            available: this.availableModels.some(m => m === name || m.startsWith(name.split(':')[0]))
        }));
    }
}

module.exports = ModelSelector;
