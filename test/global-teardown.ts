module.exports = async () => {
  const { pg, redis } = (global as any).__TESTCONTAINERS__ || {};
  await Promise.all([pg?.stop(), redis?.stop()]);
};
