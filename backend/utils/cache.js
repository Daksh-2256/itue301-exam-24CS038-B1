const NodeCache = require('node-cache');

// Shared in-memory cache with 60-second default TTL
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

module.exports = cache;
