const fs = require('fs');
const path = require('path');

class VectorDatabase {
    constructor() {
        this.vectors = new Map();
        this.metadata = new Map();
        this.dimensions = 384; // Default embedding size
    }

    // Simple text vectorization (in production, use proper embeddings)
    vectorize(text) {
        // Simple character-based vectorization for demo
        const vector = new Array(this.dimensions).fill(0);
        const chars = text.toLowerCase().split('');
        
        chars.forEach((char, i) => {
            const charCode = char.charCodeAt(0);
            const index = charCode % this.dimensions;
            vector[index] += 1;
        });
        
        // Normalize vector
        const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
        return vector.map(val => magnitude > 0 ? val / magnitude : 0);
    }

    // Add document to vector database
    addDocument(id, text, metadata = {}) {
        const vector = this.vectorize(text);
        this.vectors.set(id, vector);
        this.metadata.set(id, { text, ...metadata, timestamp: new Date().toISOString() });
        return { id, dimensions: vector.length };
    }

    // Search similar documents
    search(query, topK = 5) {
        const queryVector = this.vectorize(query);
        const similarities = [];

        for (const [id, vector] of this.vectors) {
            const similarity = this.cosineSimilarity(queryVector, vector);
            similarities.push({ id, similarity, metadata: this.metadata.get(id) });
        }

        return similarities
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, topK);
    }

    // Calculate cosine similarity
    cosineSimilarity(vec1, vec2) {
        let dotProduct = 0;
        let norm1 = 0;
        let norm2 = 0;

        for (let i = 0; i < vec1.length; i++) {
            dotProduct += vec1[i] * vec2[i];
            norm1 += vec1[i] * vec1[i];
            norm2 += vec2[i] * vec2[i];
        }

        return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
    }

    // Get document by ID
    getDocument(id) {
        return {
            vector: this.vectors.get(id),
            metadata: this.metadata.get(id)
        };
    }

    // Delete document
    deleteDocument(id) {
        this.vectors.delete(id);
        this.metadata.delete(id);
        return true;
    }

    // Get database stats
    getStats() {
        return {
            totalDocuments: this.vectors.size,
            dimensions: this.dimensions,
            lastUpdated: new Date().toISOString()
        };
    }

    // Load dataset from CSV
    loadDataset(csvPath) {
        try {
            if (!fs.existsSync(csvPath)) {
                throw new Error(`Dataset not found: ${csvPath}`);
            }

            const content = fs.readFileSync(csvPath, 'utf8');
            const lines = content.split('\n').filter(line => line.trim());
            
            let loaded = 0;
            lines.forEach((line, index) => {
                if (index === 0) return; // Skip header if exists
                
                const parts = line.split(',');
                if (parts.length >= 2) {
                    const id = `doc_${index}`;
                    const text = parts.slice(1).join(',').trim();
                    if (text) {
                        this.addDocument(id, text, { 
                            source: 'skin_cancer_dataset',
                            row: index,
                            category: parts[0]?.trim() || 'unknown'
                        });
                        loaded++;
                    }
                }
            });

            return {
                success: true,
                loaded,
                total: this.vectors.size
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }
}

module.exports = VectorDatabase;
