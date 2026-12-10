const NodeCache = require("node-cache");

// data is remembered for 5 minutes (300 seconds)
const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

module.exports = cache;