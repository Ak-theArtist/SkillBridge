const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
  getMyProfile,
  getUserProfile,
  updateMyProfile,
} = require("../controllers/profileController");

const router = express.Router();

router.get("/me", protect, getMyProfile);
router.patch("/me", protect, updateMyProfile);
router.get("/:userId", getUserProfile);

module.exports = router;
