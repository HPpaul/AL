# AI Tool Call Backend

A Node.js backend service with AI tool calling capabilities and memory management, designed to work with Ollama models for real-time information retrieval.

## Features

- **Tool Calling System**: Web search, terminal commands, URL fetching, and time utilities
- **Memory Management**: Stores conversation history with configurable retention
- **Ollama Integration**: Supports multiple models including deepseek, gemma, and more
- **Real-time Information**: Fetches live data from the internet
- **RESTful API**: Clean endpoints for frontend integration

## Supported Models

- deepseek-v3.1:671b-cloud
- gemma2:2b
- ALmodle:latest
- gpt-oss:120b-cloud
- gemma:2b
- kimi-k2.5:cloud
- al:latest
- gemma3:270m

## Available Tools

1. **websearch** - Search the web for current information
2. **terminal** - Execute safe terminal commands
3. **get_current_time** - Get current date and time
4. **fetch_url** - Extract content from web pages

## Installation

1. Install backend dependencies:
```bash
npm install
```

2. Install frontend dependencies:
```bash
npm run install:frontend
```

3. Copy environment variables:
```bash
cp .env.example .env
```

4. Make sure Ollama is running on port 11434

5. Start the application:
```bash
# Start both backend and frontend (recommended for development)
npm run dev:full

# Or start separately:
# Backend only
npm run dev

# Frontend only (in another terminal)
cd frontend && npm start
```

For production:
```bash
# Build frontend
npm run build:frontend

# Start backend
npm start
```

## API Endpoints

### Chat & Conversation
- `POST /api/chat` - Chat with AI (supports tool calling)
- `GET /api/memory` - Get conversation history
- `DELETE /api/memory` - Clear conversation history
- `GET /api/memory/search?q=query` - Search conversations

### Models & Tools
- `GET /api/models` - List available models
- `GET /api/tools` - List available tools
- `POST /api/tools/:toolName` - Execute tool directly

### System
- `GET /api/health` - Health check

## Chat API Usage

```javascript
const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        message: "What's the latest news about AI?",
        model: "gemma2:2b",
        useMemory: true
    })
});

const data = await response.json();
console.log(data.response); // AI response
console.log(data.toolsUsed); // Tools that were executed
```

## Memory System

The memory system automatically:
- Stores conversation history
- Retrieves last 3 conversations for context
- Maintains up to 50 conversations
- Provides search functionality

## Frontend Integration

The backend is ready to work with a React frontend. The frontend should be built and placed in the `frontend/build` directory, or you can run the frontend separately and configure CORS accordingly.

## Security Notes

- Terminal commands are restricted to safe operations only
- Web requests include proper user agents
- Input validation is implemented
- Tool execution is sandboxed

## Development

The project structure:
```
src/
├── memory/
│   └── MemorySystem.js    # Conversation memory management
├── ollama/
│   └── OllamaClient.js    # Ollama API client
├── tools/
│   └── ToolCallSystem.js  # Tool execution system
└── server.js              # Main Express server
```

## License

MIT
