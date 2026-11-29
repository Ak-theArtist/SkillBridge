const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
  createSession,
  getIncomingSessions,
  getOutgoingSessions,
  acceptSession,
  rejectSession,
  cancelSession,
  confirmLearnerSession,
  confirmTeacherSession,
} = require("../controllers/sessionController");

const router = express.Router();

router.post("/", protect, createSession);
router.get("/incoming", protect, getIncomingSessions);
router.get("/outgoing", protect, getOutgoingSessions);
router.patch("/:id/accept", protect, acceptSession);
router.patch("/:id/reject", protect, rejectSession);
router.patch("/:id/cancel", protect, cancelSession);
router.patch("/:id/confirm/learner", protect, confirmLearnerSession);
router.patch("/:id/confirm/teacher", protect, confirmTeacherSession);

module.exports = router;
