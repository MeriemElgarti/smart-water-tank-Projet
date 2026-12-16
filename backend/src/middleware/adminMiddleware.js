const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Acces reserve a l'administrateur."
    });
  }

  next();
};

module.exports = adminMiddleware;