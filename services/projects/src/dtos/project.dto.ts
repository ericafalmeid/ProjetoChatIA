import Joi from 'joi';

export const createProjectSchema = Joi.object({
  name: Joi.string().min(1).max(255).required().messages({
    'string.empty': 'Project name cannot be empty',
    'any.required': 'Project name is required',
  }),
  category: Joi.string().max(100).optional().allow(null, ''),
});

export const updateProjectSchema = Joi.object({
  name: Joi.string().min(1).max(255).required().messages({
    'string.empty': 'Project name cannot be empty',
    'any.required': 'Project name is required',
  }),
  category: Joi.string().max(100).optional().allow(null, ''),
});

export const listProjectsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});
