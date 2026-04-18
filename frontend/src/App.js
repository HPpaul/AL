import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Settings, Search, Clock, Trash2, Cpu, Mic, MicOff } from 'lucide-react';
import axios from 'axios';
import './App.css';

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gemma2:2b');
  const [models, setModels] = useState([]);
  const [tools, setTools] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [conversationHistory, setConversationHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:3001/api';

  useEffect(() => {
    fetchModels();
    fetchTools();
    fetchHistory();
    
    // Initialize speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';
      
      recognitionRef.current.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0])
          .map(result => result.transcript)
          .join('');
        setInput(transcript);
      };
      
      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };
      
      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };
      
      setVoiceSupported(true);
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleVoiceRecording = () => {
    if (!recognitionRef.current) return;
    
    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      setInput('');
      recognitionRef.current.start();
      setIsRecording(true);
    }
  };

  const fetchModels = async () => {
    try {
      const response = await axios.get(`${API_BASE}/models`);
      setModels(response.data.available || []);
    } catch (error) {
      console.error('Failed to fetch models:', error);
    }
  };

  const fetchTools = async () => {
    try {
      const response = await axios.get(`${API_BASE}/tools`);
      setTools(response.data.tools || []);
    } catch (error) {
      console.error('Failed to fetch tools:', error);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE}/memory`);
      setConversationHistory(response.data.conversations || []);
    } catch (error) {
      console.error('Failed to fetch history:', error);
    }
  };

  const clearHistory = async () => {
    try {
      await axios.delete(`${API_BASE}/memory`);
      setConversationHistory([]);
      setShowHistory(false);
    } catch (error) {
      console.error('Failed to clear history:', error);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', content: input, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/chat`, {
        message: input,
        model: selectedModel,
        useMemory: true
      });

      const aiMessage = {
        role: 'assistant',
        content: response.data.response,
        timestamp: response.data.timestamp,
        model: response.data.model,
        toolsUsed: response.data.toolsUsed || []
      };

      setMessages(prev => [...prev, aiMessage]);
      fetchHistory(); // Refresh history
    } catch (error) {
      const errorMessage = {
        role: 'assistant',
        content: `Error: ${error.response?.data?.error || error.message}`,
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <Bot className="bot-icon" />
          <h1>AI Tool Call Assistant</h1>
        </div>
        <div className="header-right">
          <button
            className="icon-btn"
            onClick={() => setShowHistory(!showHistory)}
            title="Conversation History"
          >
            <Clock size={20} />
          </button>
          <button
            className="icon-btn"
            onClick={() => setShowSettings(!showSettings)}
            title="Settings"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      <div className="main-content">
        {/* Settings Panel */}
        {showSettings && (
          <div className="settings-panel">
            <h3>Settings</h3>
            <div className="setting-group">
              <label>Model:</label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="model-select"
              >
                <option value="auto">🤖 Auto (Best Model)</option>
                <optgroup label="Local Models">
                  {models.filter(m => !m.includes('cloud')).map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </optgroup>
                <optgroup label="Cloud Models">
                  {models.filter(m => m.includes('cloud')).map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="setting-group">
              <h4>Available Tools:</h4>
              <div className="tools-list">
                {tools.map(tool => (
                  <div key={tool.name} className="tool-item" onClick={() => console.log('Tool clicked:', tool.name)}>
                    <Cpu size={16} />
                    <span>{tool.name}: {tool.description}</span>
                    <button className="tool-action" onClick={(e) => {
                      e.stopPropagation();
                      console.log('Use tool:', tool.name);
                    }}>
                      Use
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* History Panel */}
        {showHistory && (
          <div className="history-panel">
            <div className="history-header">
              <h3>Conversation History</h3>
              <button
                className="icon-btn"
                onClick={clearHistory}
                title="Clear History"
              >
                <Trash2 size={16} />
              </button>
            </div>
            <div className="history-list">
              {conversationHistory.length === 0 ? (
                <p>No history yet</p>
              ) : (
                conversationHistory.map((conv, index) => (
                  <div key={conv.id || index} className="history-item">
                    <div className="history-user">
                      <User size={14} />
                      <span>{conv.userMessage?.substring(0, 50)}...</span>
                    </div>
                    <div className="history-ai">
                      <Bot size={14} />
                      <span>{conv.aiResponse?.substring(0, 50)}...</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Chat Area */}
        <div className="chat-container">
          <div className="messages">
            {messages.length === 0 && (
              <div className="welcome-message">
                <Bot size={48} />
                <h2>Welcome to AI Tool Call Assistant</h2>
                <p>I can help you with real-time information using various tools. Try asking me about current events, weather, or to execute commands!</p>
              </div>
            )}
            
            {messages.map((message, index) => (
              <div key={index} className={`message ${message.role} ${message.isError ? 'error' : ''}`}>
                <div className="message-icon">
                  {message.role === 'user' ? <User size={20} /> : <Bot size={20} />}
                </div>
                <div className="message-content">
                  <div className="message-text">{message.content}</div>
                  {message.toolsUsed && message.toolsUsed.length > 0 && (
                    <div className="tools-used">
                      <span className="tools-label">Tools used:</span>
                      {message.toolsUsed.map((tool, toolIndex) => (
                        <span key={toolIndex} className="tool-badge">
                          {tool.tool}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="message-time">
                    {new Date(message.timestamp).toLocaleTimeString()}
                    {message.model && <span className="model-badge">{message.model}</span>}
                  </div>
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="message assistant">
                <div className="message-icon">
                  <Bot size={20} />
                </div>
                <div className="message-content">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="input-container">
            <div className="input-group">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me anything... I can use tools to get current information!"
                className="message-input"
                disabled={isLoading}
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
                className="send-btn"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
