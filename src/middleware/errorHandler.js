const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Default error
    let error = {
        message: err.message || 'Internal Server Error',
        status: err.status || 500,
        timestamp: new Date().toISOString()
    };

    // Handle specific error types
    if (err.name === 'ValidationError') {
        error.status = 400;
        error.message = 'Validation Error: ' + err.message;
    } else if (err.name === 'TimeoutError') {
        error.status = 408;
        error.message = 'Request timeout. Please try again.';
    } else if (err.code === 'ECONNREFUSED') {
        error.status = 503;
        error.message = 'Service unavailable. Please check if Ollama is running.';
    } else if (err.code === 'ENOTFOUND') {
        error.status = 503;
        error.message = 'Network error. Please check your connection.';
    }

    // Don't expose stack trace in production
    if (process.env.NODE_ENV !== 'production') {
        error.stack = err.stack;
    }

    res.status(error.status).json({
        error: error.message,
        status: error.status,
        timestamp: error.timestamp,
        ...(process.env.NODE_ENV !== 'production' && { stack: error.stack })
    });
};

module.exports = errorHandler;
