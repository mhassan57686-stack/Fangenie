const Joi = require('joi');

const settingsSchema = {
  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required()
      .not(Joi.ref('currentPassword')).messages({
        'any.invalid': 'New password must be different from current password'
      })
  }),

  updateProfilePhoto: Joi.object({
    // File validation will be handled by multer middleware
  })
};

module.exports = { settingsSchema }; 