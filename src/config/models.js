// Available Ollama models configuration
const MODELS = {
    // Cloud models (require internet)
    CLOUD: {
        'qwen3.5:397b-cloud': {
            name: 'Qwen 3.5',
            size: '397B',
            type: 'cloud',
            description: 'Large language model for complex reasoning'
        },
        'deepseek-v3.1:671b-cloud': {
            name: 'DeepSeek V3.1',
            size: '671B',
            type: 'cloud',
            description: 'Large language model for complex reasoning'
        },
        'gpt-oss:120b-cloud': {
            name: 'GPT-OSS',
            size: '120B',
            type: 'cloud',
            description: 'Open source GPT-like model'
        },
        'kimi-k2.5:cloud': {
            name: 'Kimi K2.5',
            size: 'Unknown',
            type: 'cloud',
            description: 'Cloud-based model for conversations'
        }
    },
    
    // Local models (run on your machine)
    LOCAL: {
        'gemma2:2b': {
            name: 'Gemma 2',
            size: '2B',
            type: 'local',
            description: 'Efficient model for general tasks'
        },
        'gemma:2b': {
            name: 'Gemma',
            size: '2B',
            type: 'local',
            description: 'Google\'s lightweight model'
        },
        'gemma3:270m': {
            name: 'Gemma 3',
            size: '270M',
            type: 'local',
            description: 'Very lightweight model for simple tasks'
        },
        'ALmodle:latest': {
            name: 'AL Model',
            size: 'Unknown',
            type: 'local',
            description: 'Custom AL model'
        },
        'al:latest': {
            name: 'AL Model Latest',
            size: 'Unknown',
            type: 'local',
            description: 'Latest version of AL model'
        }
    }
};

// Get all available models
const getAllModels = () => {
    return {
        ...MODELS.CLOUD,
        ...MODELS.LOCAL
    };
};

// Ensure qwen3.5:397b-cloud is always included
const ensureQwenModel = () => {
    if (!MODELS.CLOUD['qwen3.5:397b-cloud']) {
        MODELS.CLOUD['qwen3.5:397b-cloud'] = {
            name: 'Qwen 3.5',
            size: '397B',
            type: 'cloud',
            description: 'Large language model for complex reasoning'
        };
    }
};

ensureQwenModel();

// Get models by type
const getModelsByType = (type) => {
    return MODELS[type.toUpperCase()] || {};
};

// Check if model is cloud-based
const isCloudModel = (modelName) => {
    return MODELS.CLOUD.hasOwnProperty(modelName);
};

// Get recommended model for different use cases
const getRecommendedModel = (useCase) => {
    const recommendations = {
        'general': 'gemma2:2b',
        'research': 'deepseek-v3.1:671b-cloud',
        'lightweight': 'gemma3:270m',
        'conversation': 'kimi-k2.5:cloud'
    };
    
    return recommendations[useCase] || 'gemma2:2b';
};

module.exports = {
    MODELS,
    getAllModels,
    getModelsByType,
    isCloudModel,
    getRecommendedModel
};
