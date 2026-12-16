const express = require("express");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const bcrypt = require("bcryptjs");
const AuditLog = require("../models/AuditLog");
const router = express.Router();

// GET ALL USERS
router.get("/users", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const users = await User.find().select("-password");

    res.json({
      message: "Liste des utilisateurs.",
      users
    });
  } catch (error) {
    res.status(500).json({
      message: "Erreur serveur."
    });
  }
});
// UPDATE USER
router.put("/users/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, email, role } = req.body;

    if (role && !["admin", "user"].includes(role)) {
      return res.status(400).json({
        message: "Role invalide."
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "Utilisateur introuvable."
      });
    }

    res.json({
      message: "Utilisateur modifie avec succes.",
      user
    });
  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de la modification."
    });
  }
});
// DELETE USER
router.delete("/users/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        message: "Vous ne pouvez pas supprimer votre propre compte."
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "Utilisateur introuvable."
      });
    }

    res.json({
      message: "Utilisateur supprime avec succes."
    });

  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de la suppression."
    });
  }
});
// CREATE USER
router.post("/users", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Tous les champs sont obligatoires."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Mot de passe trop court."
      });
    }

    if (role && !["admin", "user"].includes(role)) {
      return res.status(400).json({
        message: "Role invalide."
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase()
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Cet email existe deja."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || "user"
    });
await AuditLog.create({
  admin: req.user.id,
  action: "CREATE_USER",
  targetUser: user._id,
  details: `Creation du compte ${user.email}`
});
    res.status(201).json({
      message: "Utilisateur cree avec succes.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de la creation."
    });
  }
});

module.exports = router;