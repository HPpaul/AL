const rateLimit = require('express-rate-limit');

// Create rate limiter for API endpoints
const createRateLimiter = (windowMs, max, message) => {
    return rateLimit({
        windowMs,
        max,
        message: {
            error: message || 'Too many requests, please try again later.',
            retryAfter: Math.ceil(windowMs / 1000)
        },
        standardHeaders: true,
        legacyHeaders: false,
    });
};

// Different limits for different endpoints
const limits = {
    // Chat endpoint - stricter limit
    chat: createRateLimiter(
        15 * 60 * 1000, // 15 minutes
        30, // 30 requests per 15 minutes
        'Too many chat requests. Please wait before sending another message.'
    ),
    
    // Tool execution - moderate limit
    tools: createRateLimiter(
        15 * 60 * 1000, // 15 minutes
        50, // 50 tool executions per 15 minutes
        'Too many tool executions. Please wait before using tools again.'
    ),
    
    // General API - lenient limit
    general: createRateLimiter(
        15 * 60 * 1000, // 15 minutes
        100, // 100 requests per 15 minutes
        'Too many API requests. Please slow down.'
    )
};

module.exports = {
    chat: limits.chat,
    tools: limits.tools,
    general: limits.general
};
