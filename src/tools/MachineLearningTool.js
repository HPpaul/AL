const fs = require('fs');
const path = require('path');
const VectorDatabase = require('./VectorDatabase');

class MachineLearningTool {
    constructor() {
        this.models = new Map();
        this.vectorDB = new VectorDatabase();
        this.initializeModels();
    }

    initializeModels() {
        // Simple ML models for demonstration
        this.models.set('sentiment', {
            type: 'sentiment_analysis',
            description: 'Analyze text sentiment (positive/negative/neutral)',
            predict: this.predictSentiment.bind(this)
        });

        this.models.set('classification', {
            type: 'text_classification',
            description: 'Classify text into categories',
            predict: this.classifyText.bind(this)
        });

        this.models.set('regression', {
            type: 'simple_regression',
            description: 'Simple numerical prediction',
            predict: this.predictValue.bind(this)
        });
    }

    // Simple sentiment analysis
    predictSentiment(text) {
        const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'love', 'best', 'happy', 'perfect'];
        const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'hate', 'worst', 'disappointed', 'sad', 'angry', 'poor'];
        
        const words = text.toLowerCase().split(/\s+/);
        let score = 0;
        
        words.forEach(word => {
            if (positiveWords.includes(word)) score += 1;
            if (negativeWords.includes(word)) score -= 1;
        });

        let sentiment = 'neutral';
        if (score > 0) sentiment = 'positive';
        else if (score < 0) sentiment = 'negative';

        return {
            sentiment,
            score,
            confidence: Math.min(Math.abs(score) / words.length * 10, 1)
        };
    }

    // Simple text classification
    classifyText(text) {
        const categories = {
            'medical': ['cancer', 'disease', 'medical', 'health', 'treatment', 'diagnosis', 'patient', 'doctor', 'hospital'],
            'technology': ['computer', 'software', 'programming', 'code', 'algorithm', 'data', 'machine', 'ai', 'technology'],
            'business': ['business', 'market', 'sales', 'profit', 'company', 'customer', 'product', 'service', 'revenue'],
            'education': ['education', 'learning', 'student', 'teacher', 'school', 'university', 'course', 'study', 'knowledge']
        };

        const words = text.toLowerCase().split(/\s+/);
        const scores = {};

        Object.entries(categories).forEach(([category, keywords]) => {
            scores[category] = keywords.reduce((score, keyword) => {
                return score + words.filter(word => word.includes(keyword)).length;
            }, 0);
        });

        const topCategory = Object.entries(scores).reduce((a, b) => 
            scores[a[0]] > scores[b[0]] ? a : b
        )[0];

        return {
            category: topCategory,
            scores,
            confidence: scores[topCategory] / words.length
        };
    }

    // Simple regression prediction
    predictValue(features) {
        // Simple linear regression for demo
        const weights = [0.5, -0.3, 0.8, 0.2];
        const bias = 0.1;
        
        const prediction = features.reduce((sum, feature, i) => {
            return sum + (feature * (weights[i] || 0));
        }, bias);

        return {
            prediction: Math.max(0, prediction),
            features,
            model: 'simple_linear_regression'
        };
    }

    // Train model on dataset
    trainModel(modelType, dataset) {
        try {
            const model = this.models.get(modelType);
            if (!model) {
                throw new Error(`Model ${modelType} not found`);
            }

            // For demo, just store dataset info
            const trainingInfo = {
                modelType,
                datasetSize: dataset.length || 0,
                timestamp: new Date().toISOString(),
                status: 'trained'
            };

            return {
                success: true,
                trainingInfo,
                message: `Model ${modelType} trained successfully`
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Get model predictions
    predict(modelType, data) {
        try {
            const model = this.models.get(modelType);
            if (!model) {
                throw new Error(`Model ${modelType} not found`);
            }

            const result = model.predict(data);
            
            return {
                success: true,
                modelType,
                result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Analyze dataset
    analyzeDataset(datasetPath) {
        try {
            if (!fs.existsSync(datasetPath)) {
                throw new Error(`Dataset not found: ${datasetPath}`);
            }

            const content = fs.readFileSync(datasetPath, 'utf8');
            const lines = content.split('\n').filter(line => line.trim());
            
            const analysis = {
                totalLines: lines.length,
                estimatedSamples: lines.length - 1, // Assuming header
                fileSize: content.length,
                format: path.extname(datasetPath),
                timestamp: new Date().toISOString()
            };

            return {
                success: true,
                analysis,
                message: 'Dataset analyzed successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Get available models
    getAvailableModels() {
        return Array.from(this.models.keys()).map(key => ({
            name: key,
            ...this.models.get(key)
        }));
    }
}

module.exports = MachineLearningTool;
