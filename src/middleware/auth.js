function requireAuth(req, res, next) {
  if (req.session.user) return next();
  req.flash('error', 'Faça login para continuar.');
  res.redirect('/login');
}

function requireAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === 'admin') return next();
  res.redirect('/login');
}

module.exports = { requireAuth, requireAdmin };
