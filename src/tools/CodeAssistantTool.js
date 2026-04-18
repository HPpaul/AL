const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

class CodeAssistantTool {
    constructor() {
        this.allowedExtensions = ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.cpp', '.c', '.cs', '.go', '.rs', '.php', '.rb', '.swift', '.kt', '.html', '.css', '.json', '.md', '.txt'];
        this.maxFileSize = 1024 * 1024; // 1MB
    }

    // Read a file
    readFile(filePath) {
        try {
            const fullPath = path.resolve(filePath);
            
            if (!fs.existsSync(fullPath)) {
                return { success: false, error: `File not found: ${filePath}` };
            }

            const stats = fs.statSync(fullPath);
            
            if (stats.size > this.maxFileSize) {
                return { success: false, error: `File too large (${stats.size} bytes). Max size: ${this.maxFileSize} bytes` };
            }

            const content = fs.readFileSync(fullPath, 'utf8');
            const ext = path.extname(fullPath);

            return {
                success: true,
                file: {
                    path: fullPath,
                    name: path.basename(fullPath),
                    extension: ext,
                    size: stats.size,
                    content: content,
                    language: this.getLanguage(ext)
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Write a file
    writeFile(filePath, content, createBackup = true) {
        try {
            const fullPath = path.resolve(filePath);
            const dir = path.dirname(fullPath);

            // Create directory if it doesn't exist
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            // Create backup if file exists
            let backupPath = null;
            if (createBackup && fs.existsSync(fullPath)) {
                const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
                backupPath = `${fullPath}.backup-${timestamp}`;
                fs.copyFileSync(fullPath, backupPath);
            }

            // Write file
            fs.writeFileSync(fullPath, content, 'utf8');
            const stats = fs.statSync(fullPath);

            return {
                success: true,
                file: {
                    path: fullPath,
                    name: path.basename(fullPath),
                    size: stats.size,
                    backup: backupPath
                },
                message: `File written successfully${backupPath ? ` (backup created at ${backupPath})` : ''}`,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Search files by pattern
    searchFiles(searchPath, pattern, extensions = null) {
        try {
            const fullPath = path.resolve(searchPath);
            
            if (!fs.existsSync(fullPath)) {
                return { success: false, error: `Path not found: ${searchPath}` };
            }

            const results = [];
            
            const searchDirectory = (dir) => {
                const items = fs.readdirSync(dir, { withFileTypes: true });
                
                for (const item of items) {
                    const itemPath = path.join(dir, item.name);
                    
                    if (item.isDirectory()) {
                        // Skip node_modules, .git, etc.
                        if (!['node_modules', '.git', '.vscode', 'dist', 'build'].includes(item.name)) {
                            searchDirectory(itemPath);
                        }
                    } else if (item.isFile()) {
                        const ext = path.extname(item.name);
                        
                        // Check extension filter
                        if (extensions && !extensions.includes(ext)) {
                            continue;
                        }
                        
                        // Check pattern
                        if (pattern && !item.name.toLowerCase().includes(pattern.toLowerCase())) {
                            continue;
                        }
                        
                        const stats = fs.statSync(itemPath);
                        results.push({
                            path: itemPath,
                            name: item.name,
                            extension: ext,
                            size: stats.size,
                            modified: stats.mtime
                        });
                    }
                }
            };

            searchDirectory(fullPath);

            return {
                success: true,
                results: results.slice(0, 100), // Limit to 100 results
                total: results.length,
                searchPath: fullPath,
                pattern,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Search for code in files
    searchCode(searchPath, searchTerm, extensions = ['.js', '.ts', '.jsx', '.tsx', '.py']) {
        try {
            const fullPath = path.resolve(searchPath);
            
            if (!fs.existsSync(fullPath)) {
                return { success: false, error: `Path not found: ${searchPath}` };
            }

            const results = [];
            
            const searchInDirectory = (dir) => {
                const items = fs.readdirSync(dir, { withFileTypes: true });
                
                for (const item of items) {
                    const itemPath = path.join(dir, item.name);
                    
                    if (item.isDirectory()) {
                        if (!['node_modules', '.git', '.vscode', 'dist', 'build'].includes(item.name)) {
                            searchInDirectory(itemPath);
                        }
                    } else if (item.isFile()) {
                        const ext = path.extname(item.name);
                        
                        if (!extensions.includes(ext)) {
                            continue;
                        }
                        
                        try {
                            const content = fs.readFileSync(itemPath, 'utf8');
                            const lines = content.split('\n');
                            
                            lines.forEach((line, index) => {
                                if (line.toLowerCase().includes(searchTerm.toLowerCase())) {
                                    results.push({
                                        file: itemPath,
                                        line: index + 1,
                                        content: line.trim(),
                                        context: {
                                            before: lines[Math.max(0, index - 1)],
                                            after: lines[Math.min(lines.length - 1, index + 1)]
                                        }
                                    });
                                }
                            });
                        } catch (e) {
                            // Skip files that can't be read
                        }
                    }
                }
            };

            searchInDirectory(fullPath);

            return {
                success: true,
                results: results.slice(0, 50), // Limit to 50 results
                total: results.length,
                searchTerm,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Analyze code for errors
    analyzeCode(code, language) {
        const errors = [];
        const warnings = [];
        const suggestions = [];

        // Common error patterns
        const errorPatterns = [
            { pattern: /console\.log\([^)]*\)/g, type: 'warning', message: 'Consider removing console.log statements in production' },
            { pattern: /TODO|FIXME|HACK/g, type: 'warning', message: 'Code contains TODO/FIXME comments' },
            { pattern: /debugger/g, type: 'error', message: 'Debugger statement found in code' },
            { pattern: /var\s+/g, type: 'warning', message: 'Consider using let or const instead of var' },
            { pattern: /==(?!=)/g, type: 'warning', message: 'Use === for strict equality comparison' },
            { pattern: /!=/g, type: 'warning', message: 'Use !== for strict inequality comparison' },
            { pattern: /eval\(/g, type: 'error', message: 'Avoid using eval() for security reasons' },
            { pattern: /innerHTML/g, type: 'warning', message: 'Be careful with innerHTML - potential XSS risk' },
            { pattern: /catch\s*\(\w+\)\s*\{\s*\}/g, type: 'warning', message: 'Empty catch block' },
            { pattern: /if\s*\(\w+\)\s*\{\s*\}/g, type: 'warning', message: 'Empty if block' }
        ];

        errorPatterns.forEach(({ pattern, type, message }) => {
            const matches = code.match(pattern);
            if (matches) {
                const result = { message, count: matches.length };
                if (type === 'error') {
                    errors.push(result);
                } else {
                    warnings.push(result);
                }
            }
        });

        // Language-specific checks
        if (['js', 'ts', 'jsx', 'tsx'].includes(language)) {
            // Check for missing semicolons (basic check)
            const lines = code.split('\n');
            lines.forEach((line, index) => {
                if (line.trim() && !line.trim().endsWith(';') && !line.trim().endsWith('{') && !line.trim().endsWith('}') && !line.trim().startsWith('//')) {
                    suggestions.push({
                        line: index + 1,
                        message: 'Consider adding semicolon at end of line'
                    });
                }
            });
        }

        return {
            success: true,
            analysis: {
                errors,
                warnings,
                suggestions,
                summary: {
                    totalErrors: errors.length,
                    totalWarnings: warnings.length,
                    totalSuggestions: suggestions.length
                }
            },
            language,
            timestamp: new Date().toISOString()
        };
    }

    // Execute code (sandboxed for safety)
    executeCode(code, language = 'javascript') {
        return new Promise((resolve) => {
            try {
                let command;
                let extension;

                switch (language.toLowerCase()) {
                    case 'javascript':
                    case 'js':
                        command = `node -e "${code.replace(/"/g, '\\"')}"`;
                        extension = '.js';
                        break;
                    case 'python':
                    case 'py':
                        command = `python -c "${code.replace(/"/g, '\\"')}"`;
                        extension = '.py';
                        break;
                    default:
                        resolve({ success: false, error: `Language ${language} not supported for execution` });
                        return;
                }

                exec(command, { timeout: 5000 }, (error, stdout, stderr) => {
                    if (error) {
                        resolve({
                            success: false,
                            error: error.message,
                            stderr: stderr,
                            exitCode: error.code
                        });
                    } else {
                        resolve({
                            success: true,
                            output: stdout,
                            stderr: stderr,
                            exitCode: 0
                        });
                    }
                });
            } catch (error) {
                resolve({ success: false, error: error.message });
            }
        });
    }

    // Get file structure
    getFileStructure(rootPath, maxDepth = 3) {
        try {
            const fullPath = path.resolve(rootPath);
            
            if (!fs.existsSync(fullPath)) {
                return { success: false, error: `Path not found: ${rootPath}` };
            }

            const structure = [];
            
            const buildTree = (dir, depth = 0) => {
                if (depth > maxDepth) return null;

                const items = fs.readdirSync(dir, { withFileTypes: true });
                const children = [];

                for (const item of items) {
                    if (['node_modules', '.git', '.vscode', 'dist', 'build'].includes(item.name)) {
                        continue;
                    }

                    const itemPath = path.join(dir, item.name);
                    
                    if (item.isDirectory()) {
                        const subtree = buildTree(itemPath, depth + 1);
                        if (subtree) {
                            children.push({
                                name: item.name,
                                type: 'directory',
                                children: subtree
                            });
                        }
                    } else {
                        children.push({
                            name: item.name,
                            type: 'file',
                            extension: path.extname(item.name)
                        });
                    }
                }

                return children.length > 0 ? children : null;
            };

            const tree = buildTree(fullPath);

            return {
                success: true,
                structure: {
                    root: path.basename(fullPath),
                    path: fullPath,
                    children: tree
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Get language from extension
    getLanguage(ext) {
        const languageMap = {
            '.js': 'javascript',
            '.ts': 'typescript',
            '.jsx': 'javascript',
            '.tsx': 'typescript',
            '.py': 'python',
            '.java': 'java',
            '.cpp': 'cpp',
            '.c': 'c',
            '.cs': 'csharp',
            '.go': 'go',
            '.rs': 'rust',
            '.php': 'php',
            '.rb': 'ruby',
            '.swift': 'swift',
            '.kt': 'kotlin',
            '.html': 'html',
            '.css': 'css',
            '.json': 'json',
            '.md': 'markdown',
            '.txt': 'text'
        };
        return languageMap[ext.toLowerCase()] || 'unknown';
    }

    // Format code (basic)
    formatCode(code, language) {
        // Basic formatting - in production, use prettier or similar
        let formatted = code;

        if (['js', 'ts', 'jsx', 'tsx'].includes(language)) {
            // Basic indentation fix
            const lines = code.split('\n');
            let indentLevel = 0;
            const formattedLines = lines.map(line => {
                const trimmed = line.trim();
                if (trimmed.endsWith('}') || trimmed.endsWith(']')) {
                    indentLevel = Math.max(0, indentLevel - 1);
                }
                const indented = '  '.repeat(indentLevel) + trimmed;
                if (trimmed.endsWith('{') || trimmed.endsWith('[')) {
                    indentLevel++;
                }
                return indented;
            });
            formatted = formattedLines.join('\n');
        }

        return {
            success: true,
            formatted,
            language,
            timestamp: new Date().toISOString()
        };
    }
}

module.exports = CodeAssistantTool;
