function ensureLoggedIn(req, res, next) {
  if (!req.session.user) {
    return res.status(401).render("general/error", {
      statusCode: 401,
      errorMessage: "You are not authorized to view this page"
    });
  }
  next();
}

function ensureCustomer(req, res, next) {
  if (!req.session.user || req.session.user.role !== "customer") {
    return res.status(401).render("general/error", {
      statusCode: 401,
      errorMessage: "You are not authorized to view this page"
    });
  }
  next();
}

function ensureClerk(req, res, next) {
  if (!req.session.user || req.session.user.role !== "clerk") {
    return res.status(401).render("general/error", {
      statusCode: 401,
      errorMessage: "You are not authorized to view this page"
    });
  }
  next();
}

module.exports = {
  ensureLoggedIn,
  ensureCustomer,
  ensureClerk
};