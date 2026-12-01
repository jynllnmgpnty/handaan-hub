const env = require('./config/env');
const app = require('./app');

const server = app.listen(env.port, () => {
  console.log(`Handaan Hub server running on port ${env.port} (${env.nodeEnv})`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received. Closing HTTP server...');
  server.close(() => {
    process.exit(0);
  });
});
