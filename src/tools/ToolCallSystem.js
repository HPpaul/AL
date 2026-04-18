const axios = require('axios');
const cheerio = require('cheerio');
const VectorDatabase = require('./VectorDatabase');
const MachineLearningTool = require('./MachineLearningTool');
const FaceRecognitionTool = require('./FaceRecognitionTool');
const VoiceTool = require('./VoiceTool');
const CodeAssistantTool = require('./CodeAssistantTool');

class ToolCallSystem {
    constructor() {
        this.vectorDB = new VectorDatabase();
        this.mlTool = new MachineLearningTool();
        this.faceTool = new FaceRecognitionTool();
        this.voiceTool = new VoiceTool();
        this.codeAssistant = new CodeAssistantTool();
        
        this.tools = {
            websearch: {
                name: 'websearch',
                description: 'Search the web for current information',
                parameters: {
                    query: 'string - The search query'
                }
            },
            terminal: {
                name: 'terminal',
                description: 'Execute terminal commands (read-only operations only)',
                parameters: {
                    command: 'string - The command to execute'
                }
            },
            get_current_time: {
                name: 'get_current_time',
                description: 'Get the current date and time',
                parameters: {}
            },
            fetch_url: {
                name: 'fetch_url',
                description: 'Fetch and extract content from a specific URL',
                parameters: {
                    url: 'string - The URL to fetch'
                }
            },
            skin_cancer_detect: {
                name: 'skin_cancer_detect',
                description: 'Detect skin cancer from images using AI CNN model. Can identify melanoma, basal cell carcinoma, squamous cell carcinoma, and other skin conditions',
                parameters: {
                    image_path: 'string - Path to skin image file (jpg, png, jpeg)'
                }
            },
            vector_database: {
                name: 'vector_database',
                description: 'Vector database for semantic search and similarity matching. Store and search documents using embeddings',
                parameters: {
                    action: 'string - Action: add, search, load_dataset, stats',
                    query: 'string - Search query (for search action)',
                    text: 'string - Text to add (for add action)',
                    dataset_path: 'string - Path to CSV dataset (for load_dataset action)'
                }
            },
            machine_learning: {
                name: 'machine_learning',
                description: 'Machine learning tools for sentiment analysis, text classification, and regression predictions',
                parameters: {
                    action: 'string - Action: predict, train, analyze, list_models',
                    model_type: 'string - Model type: sentiment, classification, regression',
                    data: 'string - Input data for prediction',
                    dataset_path: 'string - Path to dataset (for train/analyze)'
                }
            },
            face_recognition: {
                name: 'face_recognition',
                description: 'Face detection and recognition system. Register faces, recognize identities, and compare facial features',
                parameters: {
                    action: 'string - Action: detect, register, recognize, compare, stats, list',
                    image_path: 'string - Path to image file',
                    identity: 'string - Person identity (for register action)',
                    image_path2: 'string - Second image path (for compare action)'
                }
            },
            voice: {
                name: 'voice',
                description: 'Voice recognition and text-to-speech. Convert speech to text, text to speech, and recognize voice commands',
                parameters: {
                    action: 'string - Action: speech_to_text, text_to_speech, start_recording, stop_recording, recognize_command, get_voices',
                    audio_path: 'string - Path to audio file (for speech_to_text)',
                    text: 'string - Text to convert to speech (for text_to_speech)',
                    voice: 'string - Voice type (optional, for text_to_speech)',
                    language: 'string - Language code (optional)'
                }
            },
            code_read: {
                name: 'code_read',
                description: 'Read a file from the codebase',
                parameters: {
                    file_path: 'string - Path to the file to read'
                }
            },
            code_write: {
                name: 'code_write',
                description: 'Write content to a file (creates backup if file exists)',
                parameters: {
                    file_path: 'string - Path to the file to write',
                    content: 'string - Content to write to the file',
                    create_backup: 'boolean - Whether to create backup (default: true)'
                }
            },
            code_search: {
                name: 'code_search',
                description: 'Search for files by name pattern in codebase',
                parameters: {
                    search_path: 'string - Directory to search in',
                    pattern: 'string - File name pattern to search for',
                    extensions: 'string - Optional: Comma-separated file extensions to filter'
                }
            },
            code_search_content: {
                name: 'code_search_content',
                description: 'Search for code content within files',
                parameters: {
                    search_path: 'string - Directory to search in',
                    search_term: 'string - Content to search for',
                    extensions: 'string - Optional: Comma-separated file extensions (default: .js,.ts,.jsx,.tsx,.py)'
                }
            },
            code_analyze: {
                name: 'code_analyze',
                description: 'Analyze code for errors, warnings, and suggestions',
                parameters: {
                    code: 'string - Code to analyze',
                    language: 'string - Programming language (js, ts, py, etc.)'
                }
            },
            code_execute: {
                name: 'code_execute',
                description: 'Execute code (supports JavaScript and Python)',
                parameters: {
                    code: 'string - Code to execute',
                    language: 'string - Programming language (javascript or python)'
                }
            },
            code_structure: {
                name: 'code_structure',
                description: 'Get file structure of a directory',
                parameters: {
                    root_path: 'string - Directory path to analyze',
                    max_depth: 'number - Maximum depth to traverse (default: 3)'
                }
            }
        };
    }

    // Execute web search
    async websearch(query) {
        try {
            // Using a free search API (you might want to replace with a paid one)
            const searchUrl = `https://duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
            const response = await axios.get(searchUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });

            const $ = cheerio.load(response.data);
            const results = [];
            
            $('.result').each((i, element) => {
                if (i < 5) { // Limit to top 5 results
                    const title = $(element).find('.result__title a').text().trim();
                    const snippet = $(element).find('.result__snippet').text().trim();
                    const url = $(element).find('.result__title a').attr('href');
                    
                    if (title && snippet) {
                        results.push({
                            title,
                            snippet,
                            url: url ? url.replace('/l/?uddg=', '') : ''
                        });
                    }
                }
            });

            return {
                success: true,
                query,
                results,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                query
            };
        }
    }

    // Execute terminal command (safe commands only)
    async terminal(command) {
        const { exec } = require('child_process');
        const util = require('util');
        const execPromise = util.promisify(exec);

        // List of allowed safe commands
        const safeCommands = [
            'ls', 'dir', 'pwd', 'date', 'whoami', 'uname', 'hostname',
            'ps', 'df', 'free', 'uptime', 'which', 'whereis', 'echo',
            'cat', 'head', 'tail', 'wc', 'grep', 'find'
        ];

        const baseCommand = command.split(' ')[0];
        
        if (!safeCommands.includes(baseCommand)) {
            return {
                success: false,
                error: `Command '${baseCommand}' is not allowed for security reasons`,
                command
            };
        }

        try {
            const { stdout, stderr } = await execPromise(command, { timeout: 10000 });
            return {
                success: true,
                stdout: stdout.trim(),
                stderr: stderr.trim(),
                command,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                command
            };
        }
    }

    // Get current time
    async get_current_time() {
        return {
            success: true,
            current_time: new Date().toISOString(),
            formatted: new Date().toLocaleString(),
            timestamp: new Date().toISOString()
        };
    }

    // Fetch URL content
    async fetch_url(url) {
        try {
            const response = await axios.get(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                },
                timeout: 10000
            });

            const $ = cheerio.load(response.data);
            
            // Extract main content
            const title = $('title').text().trim();
            const description = $('meta[name="description"]').attr('content') || '';
            
            // Remove script and style elements
            $('script, style').remove();
            
            // Extract text content
            const textContent = $('body').text().replace(/\s+/g, ' ').trim().substring(0, 2000);

            return {
                success: true,
                url,
                title,
                description,
                content: textContent,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                url
            };
        }
    }

    // Execute skin cancer detection
    async skin_cancer_detect(image_path) {
        try {
            const fs = require('fs');
            const path = require('path');
            
            if (!fs.existsSync(image_path)) {
                return {
                    success: false,
                    error: `Image not found: ${image_path}`,
                    image_path
                };
            }

            // For now, return info about the detected file
            const stats = fs.statSync(image_path);
            const ext = path.extname(image_path).toLowerCase();
            
            const validExtensions = ['.jpg', '.jpeg', '.png', '.bmp', '.gif'];
            
            if (!validExtensions.includes(ext)) {
                return {
                    success: false,
                    error: `Invalid image format: ${ext}. Supported: ${validExtensions.join(', ')}`,
                    image_path
                };
            }

            return {
                success: true,
                image_path,
                file_size: stats.size,
                file_extension: ext,
                message: 'Skin cancer detection model ready. This is a CNN-based system that can detect melanoma and other skin cancers.',
                supported_classes: [
                    'actinic keratosis',
                    'basal cell carcinoma', 
                    'dermatofibroma',
                    'melanoma',
                    'nevus',
                    'pigmented benign keratosis',
                    'seborrheic keratosis',
                    'squamous cell carcinoma',
                    'vascular lesion'
                ],
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                image_path
            };
        }
    }

    // Parse tool call from AI response
    parseToolCall(response) {
        const toolCallRegex = /TOOL_CALL:\s*({.*})/s;
        const match = response.match(toolCallRegex);
        
        if (match) {
            try {
                return JSON.parse(match[1]);
            } catch (error) {
                return null;
            }
        }
        
        return null;
    }

    // Execute tool call
    async executeTool(toolCall) {
        const { tool, parameters } = toolCall;
        
        if (!this.tools[tool]) {
            return {
                success: false,
                error: `Unknown tool: ${tool}`
            };
        }

        switch (tool) {
            case 'websearch':
                return await this.websearch(parameters.query);
            case 'terminal':
                return await this.terminal(parameters.command);
            case 'get_current_time':
                return await this.get_current_time();
            case 'fetch_url':
                return await this.fetch_url(parameters.url);
            case 'skin_cancer_detect':
                return await this.skin_cancer_detect(parameters.image_path);
            case 'vector_database':
                return await this.vectorDatabaseAction(parameters);
            case 'machine_learning':
                return await this.machineLearningAction(parameters);
            case 'face_recognition':
                return await this.faceRecognitionAction(parameters);
            case 'voice':
                return await this.voiceAction(parameters);
            case 'code_read':
                return this.codeAssistant.readFile(parameters.file_path);
            case 'code_write':
                return this.codeAssistant.writeFile(parameters.file_path, parameters.content, parameters.create_backup);
            case 'code_search':
                return this.codeAssistant.searchFiles(parameters.search_path, parameters.pattern, parameters.extensions?.split(','));
            case 'code_search_content':
                return this.codeAssistant.searchCode(parameters.search_path, parameters.search_term, parameters.extensions?.split(','));
            case 'code_analyze':
                return this.codeAssistant.analyzeCode(parameters.code, parameters.language);
            case 'code_execute':
                return await this.codeAssistant.executeCode(parameters.code, parameters.language);
            case 'code_structure':
                return this.codeAssistant.getFileStructure(parameters.root_path, parameters.max_depth);
            default:
                return {
                    success: false,
                    error: `Tool '${tool}' not implemented`
                };
        }
    }

    // Vector Database actions
    async vectorDatabaseAction(params) {
        const { action, query, text, dataset_path } = params;
        
        switch (action) {
            case 'add':
                const id = `doc_${Date.now()}`;
                this.vectorDB.addDocument(id, text);
                return { success: true, id, message: 'Document added' };
            case 'search':
                const results = this.vectorDB.search(query);
                return { success: true, results };
            case 'load_dataset':
                return this.vectorDB.loadDataset(dataset_path);
            case 'stats':
                return { success: true, stats: this.vectorDB.getStats() };
            default:
                return { success: false, error: 'Invalid action' };
        }
    }

    // Machine Learning actions
    async machineLearningAction(params) {
        const { action, model_type, data, dataset_path } = params;
        
        switch (action) {
            case 'predict':
                return this.mlTool.predict(model_type, data);
            case 'train':
                return this.mlTool.trainModel(model_type, []);
            case 'analyze':
                return this.mlTool.analyzeDataset(dataset_path);
            case 'list_models':
                return { success: true, models: this.mlTool.getAvailableModels() };
            default:
                return { success: false, error: 'Invalid action' };
        }
    }

    // Face Recognition actions
    async faceRecognitionAction(params) {
        const { action, image_path, identity, image_path2 } = params;
        
        switch (action) {
            case 'detect':
                return this.faceTool.detectFaces(image_path);
            case 'register':
                return this.faceTool.registerFace(image_path, identity);
            case 'recognize':
                return this.faceTool.recognizeFaces(image_path);
            case 'compare':
                return this.faceTool.compareFaces(image_path, image_path2);
            case 'stats':
                return { success: true, stats: this.faceTool.getStats() };
            case 'list':
                return { success: true, faces: this.faceTool.listFaces() };
            default:
                return { success: false, error: 'Invalid action' };
        }
    }

    // Voice actions
    async voiceAction(params) {
        const { action, audio_path, text, voice, language } = params;
        
        switch (action) {
            case 'speech_to_text':
                return this.voiceTool.speechToText(audio_path);
            case 'text_to_speech':
                return this.voiceTool.textToSpeech(text, { voice, language });
            case 'start_recording':
                return this.voiceTool.startRecording();
            case 'stop_recording':
                return this.voiceTool.stopRecording();
            case 'recognize_command':
                return this.voiceTool.recognizeCommand(audio_path);
            case 'get_voices':
                return { success: true, voices: this.voiceTool.getAvailableVoices() };
            default:
                return { success: false, error: 'Invalid action' };
        }
    }

    // Get available tools
    getAvailableTools() {
        return Object.values(this.tools);
    }
}

module.exports = ToolCallSystem;
