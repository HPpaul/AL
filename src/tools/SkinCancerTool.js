const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

class SkinCancerTool {
    constructor() {
        this.detectorPath = path.join(__dirname, '..', 'skin_cancer', 'detector.py');
    }

    async detect(imagePath) {
        try {
            if (!fs.existsSync(imagePath)) {
                return {
                    success: false,
                    error: `Image not found: ${imagePath}`
                };
            }

            // Run Python detector
            const result = await this.runPythonDetector(imagePath);
            
            return {
                success: true,
                image: imagePath,
                result: result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                image: imagePath
            };
        }
    }

    async analyzeDataset(datasetPath) {
        try {
            if (!fs.existsSync(datasetPath)) {
                return {
                    success: false,
                    error: `Dataset not found: ${datasetPath}`
                };
            }

            const result = await this.runPythonAnalyzer(datasetPath);
            
            return {
                success: true,
                dataset: datasetPath,
                analysis: result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                dataset: datasetPath
            };
        }
    }

    runPythonDetector(imagePath) {
        return new Promise((resolve, reject) => {
            const python = spawn('python', [this.detectorPath, 'predict', imagePath]);
            
            let output = '';
            let error = '';

            python.stdout.on('data', (data) => {
                output += data.toString();
            });

            python.stderr.on('data', (data) => {
                error += data.toString();
            });

            python.on('close', (code) => {
                if (code !== 0) {
                    reject(new Error(error || 'Python script failed'));
                } else {
                    try {
                        resolve(JSON.parse(output));
                    } catch {
                        resolve({ raw_output: output });
                    }
                }
            });
        });
    }

    runPythonAnalyzer(datasetPath) {
        return new Promise((resolve, reject) => {
            const python = spawn('python', [this.detectorPath, 'analyze', datasetPath]);
            
            let output = '';
            let error = '';

            python.stdout.on('data', (data) => {
                output += data.toString();
            });

            python.stderr.on('data', (data) => {
                error += data.toString();
            });

            python.on('close', (code) => {
                if (code !== 0) {
                    reject(new Error(error || 'Python script failed'));
                } else {
                    resolve(output);
                }
            });
        });
    }

    getToolDefinition() {
        return {
            name: 'skin_cancer_detect',
            description: 'Detect skin cancer from images using AI-powered CNN model. Can identify melanoma, basal cell carcinoma, squamous cell carcinoma, and other skin conditions.',
            parameters: {
                image_path: 'string - Path to the skin image file (jpg, png, jpeg)',
                generate_report: 'boolean - Whether to generate detailed report with visualization (default: true)'
            }
        };
    }
}

module.exports = SkinCancerTool;
