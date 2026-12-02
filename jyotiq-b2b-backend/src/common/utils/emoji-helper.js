
// =============================================
// Node.js Helper: Decode currency symbols
// =============================================

/**
 * Decodes the base64 encoded currency symbol from the DB
 * @param {string} b64Symbol - Base64 string from currency_symbol_b64 column
 * @returns {string} - Decoded UTF-8 currency symbol
 */
function decodeCurrencySymbol(b64Symbol) {
  return Buffer.from(b64Symbol, 'base64').toString('utf8');
}

// Example usage after fetching from DB:
// const rows = await db.query('CALL GetAllCountries()');
// const countries = rows[0].map(row => ({
//   ...row,
//   currency_symbol: decodeCurrencySymbol(row.currency_symbol_b64)
// }));

module.exports = { decodeCurrencySymbol };
