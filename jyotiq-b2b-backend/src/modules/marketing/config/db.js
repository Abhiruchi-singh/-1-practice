/**
 * Marketing module DB pool — reuse grovit-api single pool (DB_NAME / grovit_uat_db).
 * Controllers/services keep requiring ../config/db with no logic changes.
 */
module.exports = require('../../../config/db');
