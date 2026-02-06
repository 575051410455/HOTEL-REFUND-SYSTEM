import app from './app.js';

const port = parseInt(process.env.PORT || '3001');

console.log(`Backend server running on http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};
