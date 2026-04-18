const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting AI Tool Call Application...\n');

// Start backend server
console.log('📡 Starting backend server...');
const backend = spawn('npm', ['start'], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: true
});

backend.on('error', (error) => {
  console.error('❌ Failed to start backend:', error);
});

backend.on('close', (code) => {
  console.log(`Backend process exited with code ${code}`);
});

// Start frontend development server
setTimeout(() => {
  console.log('\n🎨 Starting frontend development server...');
  const frontend = spawn('npm', ['start'], {
    cwd: path.join(__dirname, 'frontend'),
    stdio: 'inherit',
    shell: true
  });

  frontend.on('error', (error) => {
    console.error('❌ Failed to start frontend:', error);
  });

  frontend.on('close', (code) => {
    console.log(`Frontend process exited with code ${code}`);
  });

  console.log('\n✅ Application started successfully!');
  console.log('📱 Frontend: http://localhost:3000');
  console.log('🔗 Backend API: http://localhost:3001');
  console.log('🤖 Ollama: http://localhost:11434');
  console.log('\n💡 Make sure Ollama is running on port 11434');
}, 3000);

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down application...');
  backend.kill();
  process.exit(0);
});
