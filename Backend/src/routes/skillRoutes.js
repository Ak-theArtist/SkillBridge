const express = require("express");

const {
  createSkill,
  getSkills,
  getVerifiedSkills,
  getSkillById,
  searchSkills,
  getMySkills,
  getProviderSkills,
  getPendingSkills,
  verifySkill,
  rejectSkill,
  updateSkill,
  deleteSkill,
} = require("../controllers/skillController");

const { protect } = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", protect, createSkill);

router.get("/", getSkills);

router.get("/verified", getVerifiedSkills);

router.get("/search", searchSkills);

router.get("/my", protect, getMySkills);

router.get("/provider/:userId", getProviderSkills);

router.get("/pending", protect, roleMiddleware("faculty"), getPendingSkills);

router.get("/:id", getSkillById);

router.patch("/:id", protect, updateSkill);

router.delete("/:id", protect, deleteSkill);

router.patch(
  "/:id/verify",
  protect,
  roleMiddleware("faculty"),
  verifySkill
);

router.patch(
  "/:id/reject",
  protect,
  roleMiddleware("faculty"),
  rejectSkill
);

module.exports = router;