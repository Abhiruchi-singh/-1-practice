const AppError = require('../../common/errors/app-error');

const validateCategory = (req, res, next) => {
  if (!req.body.title || !req.body.slug) {
    return next(new AppError('title and slug are required.', 400, '01'));
  }
  next();
};

const validatePost = (req, res, next) => {
  const { title, slug, contentHtml } = req.body;
  if (!title || !slug || !contentHtml) {
    return next(new AppError('title, slug and contentHtml are required.', 400, '01'));
  }
  next();
};

module.exports = {
  validateCategory,
  validatePost
};