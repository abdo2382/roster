// middleware/security.js - protections from the OWASP Top 10 (Topic 8: Web security)
//
//   securityHeaders -> safe HTTP headers (helmet), for example "do not run scripts from other sites"
//   corsPolicy      -> which OTHER websites may call our API from a browser
//   apiLimiter      -> at most 1000 API requests per user (IP address) every 15 minutes
//   loginLimiter    -> at most 10 WRONG sign-in tries every 15 minutes (stops password guessing)

const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// helmet adds about 10 security headers in one line.
// The Content Security Policy only allows our own scripts, so an injected <script> cannot run.
const securityHeaders = helmet();

// Our pages and our API are on the same address, so the browser does not need CORS for them.
// Only the websites written in CORS_ORIGINS (in .env, separated by commas) get permission.
// Every other website gets no permission header, so the browser blocks its requests.
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsPolicy = cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

// The answer sent when someone goes over the limit: 429 Too Many Requests
function tooMany(message) {
  return { message };
}

const apiLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: Number(process.env.API_RATE_LIMIT) || 1000,
  standardHeaders: 'draft-8', // tells the browser the limit in a "RateLimit" header
  legacyHeaders: false,
  message: tooMany('Too many requests. Wait a few minutes and try again.'),
});

const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: Number(process.env.LOGIN_RATE_LIMIT) || 10,
  skipSuccessfulRequests: true, // only wrong passwords count, so normal users are never blocked
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: tooMany('Too many wrong sign-in tries. Wait 15 minutes and try again.'),
});

module.exports = { securityHeaders, corsPolicy, apiLimiter, loginLimiter };
