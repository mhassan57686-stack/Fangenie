const AirtableError = require('./AirtableError');

// Only Name and Address are required fields
const REQUIRED_FIELDS = ['Name', 'Address'];

function validateAirtableData(records) {
  if (!Array.isArray(records)) {
    throw new AirtableError('Records must be an array', 'INVALID_DATA');
  }

  records.forEach((record, index) => {
    if (!record.fields) {
      throw new AirtableError(`Record at index ${index} is missing fields`, 'INVALID_DATA');
    }

    // Check required fields
    REQUIRED_FIELDS.forEach(field => {
      if (!record.fields[field]) {
        throw new AirtableError(`Record at index ${index} is missing required field: ${field}`, 'INVALID_DATA');
      }
    });

    // Validate field types if they exist
    if (record.fields.Website && typeof record.fields.Website !== 'string') {
      throw new AirtableError(`Record at index ${index} has invalid Website field type`, 'INVALID_DATA');
    }
    if (record.fields.Phone && typeof record.fields.Phone !== 'string') {
      throw new AirtableError(`Record at index ${index} has invalid Phone field type`, 'INVALID_DATA');
    }
    if (record.fields.City && typeof record.fields.City !== 'string') {
      throw new AirtableError(`Record at index ${index} has invalid City field type`, 'INVALID_DATA');
    }
    if (record.fields.State && typeof record.fields.State !== 'string') {
      throw new AirtableError(`Record at index ${index} has invalid State field type`, 'INVALID_DATA');
    }
  });
}

module.exports = validateAirtableData; 