// NOTE: redis-client lives in the main branch. Stubbed out here until merge.
const redisClient = {
  get: async () => null,
  sMembers: async () => [],
  sRem: async () => {}
};
const { query } = require('../../../infrastructure/database/mysql-client');

const getOnlineAgents = async (tenantId) => {
  const setKey = `tenant:agents:online:${tenantId}`;
  
  // 1. Retrieve all registered agents from the Redis set
  let agentIds = [];
  try {
    agentIds = await redisClient.sMembers(setKey);
  } catch (err) {
    console.error(`Failed to fetch SMEMBERS for tenant ${tenantId}:`, err);
  }

  if (!agentIds || agentIds.length === 0) {
    return [];
  }

  const activeAgents = [];

  // 2. Validate TTL existence for each agent
  for (const agentId of agentIds) {
    try {
      const status = await redisClient.get(`agent:status:${agentId}`);
      if (status) {
        activeAgents.push({ id: Number(agentId), status });
      } else {
        // Expired status key in Redis - remove from set dynamically
        await redisClient.sRem(setKey, agentId);
      }
    } catch (err) {
      console.error(`Failed to get status key for agent ${agentId}:`, err);
    }
  }

  if (activeAgents.length === 0) {
    return [];
  }

  // 3. Fetch user details from database
  const activeIds = activeAgents.map(a => a.id);
  const sql = `
    SELECT id, full_name AS name, email, chat_status, chat_last_seen_at 
    FROM users 
    WHERE id IN (${activeIds.map(() => '?').join(',')})
  `;
  
  const dbUsers = await query(sql, activeIds);

  // 4. Merge Redis real-time status with DB fields
  return dbUsers.map(user => {
    const redisAgent = activeAgents.find(a => a.id === user.id);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      status: redisAgent ? redisAgent.status : 'offline',
      chatLastSeenAt: user.chat_last_seen_at
    };
  });
};

module.exports = {
  getOnlineAgents
};
