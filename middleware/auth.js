function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) return res.redirect('/');
  return next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) return res.redirect('/');
    if (req.session.user.role !== role) return res.status(403).send('Forbidden');
    return next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
};

