'use strict';
const { up } = require('../migrations/schema');
const seed   = require('./seed');

(async () => {
  await up();
  await seed();
  process.exit(0);
})();
