"use strict";
module.exports = async () => {
    const { pg, redis } = global.__TESTCONTAINERS__ || {};
    await Promise.all([pg?.stop(), redis?.stop()]);
};
