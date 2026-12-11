// Vercel Function: every /api request is rewritten here (see vercel.json) and handled by the
// compiled NestJS application from backend/dist, with the same pipeline as the Docker stack.
//
// The Neon integration provides a pooled DATABASE_URL and a direct DATABASE_URL_UNPOOLED.
// The API's interactive transactions use the direct connection.
if (process.env.DATABASE_URL_UNPOOLED) process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;

module.exports = require('../backend/dist/serverless').default;
