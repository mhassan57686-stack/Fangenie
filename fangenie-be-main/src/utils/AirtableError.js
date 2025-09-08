class AirtableError extends Error {
  constructor(message, code = 'AIRTABLE_ERROR') {
    super(message);
    this.name = 'AirtableError';
    this.code = code;
  }
}

module.exports = AirtableError; 