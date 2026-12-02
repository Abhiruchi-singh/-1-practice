/** Fixed, parameterized lookups for the signed Business's marketing account. */
const pool = require('../../config/db');

const CAMPAIGNS = {
  WHATSAPP: { table: 'aks_user_campaign', id: 'pk_campaign_id', owner: 'fk_user_id', label: 'campaign_name', template: 'template_id' },
  SMS: { table: 'sms_campaign', id: 'id', owner: 'userid', label: 'campaign_name' },
  EMAIL: { table: 'email_campaigns', id: 'id', owner: 'userid', label: 'campaign_name' }
};
const TEMPLATES = {
  WHATSAPP: { table: 'aks_user_campaign', id: 'template_id', owner: 'fk_user_id', label: 'template_id' },
  SMS: { table: 'sms_template', id: 'COALESCE(template_name, dlt_template_id)', owner: 'userid', label: 'COALESCE(template_name, dlt_template_id)' },
  EMAIL: { table: 'email_templates', id: 'template_name', owner: 'userid', label: 'template_name' }
};
const CONTACT = { table: 'aks_user_contacts', id: 'pk_contact_id', owner: 'fk_user_id', label: 'contact_name' };

const has = async (source, userId, id) => {
  const [rows] = await pool.query(
    `SELECT 1 FROM ${source.table} WHERE ${source.owner} = ? AND ${source.id} = ? LIMIT 1`, [userId, id]
  );
  return rows.length > 0;
};

const ownsFilters = async (userId, filters) => {
  if (filters.campaignId && !await has(CAMPAIGNS[filters.channel], userId, filters.campaignId)) return false;
  if (filters.templateId && !await has(TEMPLATES[filters.channel], userId, filters.templateId)) return false;
  if (filters.contactId && !await has(CONTACT, userId, filters.contactId)) return false;
  return true;
};

const filterOptions = async (userId, { kind, channel, search, page, limit }) => {
  const sources = kind === 'contact' ? [[null, CONTACT]] : Object.entries(kind === 'campaign' ? CAMPAIGNS : TEMPLATES)
    .filter(([key]) => !channel || channel === key);
  // '%' and '_' in a name are literals, not a way to expand the search.
  const pattern = `%${search.replace(/[=%_]/g, (char) => `=${char}`)}%`;
  const params = [];
  const queries = sources.map(([key, source]) => {
    params.push(userId, pattern);
    return `SELECT DISTINCT CAST(${source.id} AS CHAR) AS id, ${source.label} AS label,
      ${key ? `'${key}'` : 'NULL'} AS channel FROM ${source.table}
      WHERE ${source.owner} = ? AND ${source.label} IS NOT NULL AND ${source.label} <> ''
      AND ${source.label} LIKE ? ESCAPE '='`;
  });
  params.push(limit + 1, (page - 1) * limit);
  const [rows] = await pool.query(
    `SELECT id, label, channel FROM (${queries.join(' UNION ALL ')}) options
     ORDER BY label, channel, id LIMIT ? OFFSET ?`, params
  );
  return { results: rows.slice(0, limit), page, has_more: rows.length > limit };
};

module.exports = { ownsFilters, filterOptions };
