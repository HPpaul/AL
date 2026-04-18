# API Documentation

## Base URL
```
http://localhost:3001/api
```

## Authentication
Currently no authentication is required. In production, consider adding API keys or JWT tokens.

## Rate Limiting
- **Chat endpoint**: 30 requests per 15 minutes
- **Tool execution**: 50 requests per 15 minutes  
- **General endpoints**: 100 requests per 15 minutes

## Endpoints

### Health Check
```http
GET /health
```

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

### Models
```http
GET /models
```

**Response:**
```json
{
  "available": ["gemma2:2b", "deepseek-v3.1:671b-cloud"],
  "installed": ["gemma2:2b"],
  "all": [
    {
      "name": "gemma2:2b",
      "size": "1.6GB",
      "modified_at": "2024-01-01T12:00:00.000Z"
    }
  ],
  "modelInfo": {
    "gemma2:2b": {
      "name": "Gemma 2",
      "size": "2B",
      "type": "local",
      "description": "Efficient model for general tasks"
    }
  }
}
```

### Tools
```http
GET /tools
```

**Response:**
```json
{
  "tools": [
    {
      "name": "websearch",
      "description": "Search the web for current information",
      "parameters": {
        "query": "string - The search query"
      }
    },
    {
      "name": "terminal",
      "description": "Execute terminal commands (read-only operations only)",
      "parameters": {
        "command": "string - The command to execute"
      }
    }
  ]
}
```

### Chat
```http
POST /chat
```

**Request Body:**
```json
{
  "message": "What's the latest news about AI?",
  "model": "gemma2:2b",
  "useMemory": true
}
```

**Response:**
```json
{
  "response": "Here's the latest AI news...",
  "model": "gemma2:2b",
  "toolsUsed": [
    {
      "tool": "websearch",
      "result": {
        "success": true,
        "query": "latest AI news",
        "results": [...],
        "timestamp": "2024-01-01T12:00:00.000Z"
      }
    }
  ],
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

### Memory Management

#### Get Conversation History
```http
GET /memory?count=10
```

**Response:**
```json
{
  "conversations": [
    {
      "id": 1234567890,
      "timestamp": "2024-01-01T12:00:00.000Z",
      "userMessage": "What's the weather like?",
      "aiResponse": "I'll check the current weather for you...",
      "toolsUsed": [
        {
          "tool": "websearch",
          "result": {...}
        }
      ]
    }
  ]
}
```

#### Clear Memory
```http
DELETE /memory
```

**Response:**
```json
{
  "message": "Memory cleared successfully"
}
```

#### Search Conversations
```http
GET /memory/search?q=weather
```

**Response:**
```json
{
  "results": [
    {
      "id": 1234567890,
      "timestamp": "2024-01-01T12:00:00.000Z",
      "userMessage": "What's the weather like?",
      "aiResponse": "I'll check the current weather for you...",
      "toolsUsed": [...]
    }
  ]
}
```

### Tool Execution

#### Execute Tool Directly
```http
POST /tools/websearch
```

**Request Body:**
```json
{
  "query": "latest technology news"
}
```

**Response:**
```json
{
  "success": true,
  "query": "latest technology news",
  "results": [
    {
      "title": "Tech News Article",
      "snippet": "Latest developments in technology...",
      "url": "https://example.com/article"
    }
  ],
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

## Error Responses

All endpoints may return error responses:

```json
{
  "error": "Error message",
  "status": 400,
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

### Common Error Codes
- `400` - Bad Request (missing/invalid parameters)
- `408` - Request Timeout
- `500` - Internal Server Error
- `503` - Service Unavailable (Ollama not running)

## Tool Calling Flow

1. Send a message to `/chat`
2. The AI analyzes if a tool is needed
3. If needed, AI responds with `TOOL_CALL: {...}`
4. Backend executes the tool automatically
5. AI provides final response based on tool results

## Memory System

- Automatically stores conversations
- Retrieves last 3 conversations for context
- Maintains up to 50 conversations total
- Supports keyword search
- Can be cleared via API

## Security Considerations

- Terminal commands are restricted to safe operations
- Input validation on all endpoints
- Rate limiting prevents abuse
- Error messages don't expose sensitive information
