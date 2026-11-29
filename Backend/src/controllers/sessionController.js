const mongoose = require("mongoose");
const Session = require("../models/Session");
const Skill = require("../models/Skill");
const User = require("../models/User");

const createSession = async (req, res) => {
  try {
    const { skillId, scheduledTime } = req.body;

    if (!mongoose.isValidObjectId(skillId)) {
      return res.status(400).json({ message: "Invalid skill ID" });
    }

    if (!scheduledTime || Number.isNaN(new Date(scheduledTime).getTime())) {
      return res.status(400).json({ message: "A valid scheduled time is required" });
    }

    const scheduledDate = new Date(scheduledTime);
    if (scheduledDate <= new Date()) {
      return res.status(400).json({ message: "Scheduled time must be in the future" });
    }

    const skill = await Skill.findById(skillId);
    if (!skill) {
      return res.status(404).json({ message: "Skill not found" });
    }

    if (!skill.isVerified) {
      return res.status(400).json({ message: "Only verified skills can be booked" });
    }

    if (skill.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot book your own skill" });
    }

    if (req.user.credits < 10) {
      return res.status(400).json({ message: "Insufficient credits" });
    }

    const duplicate = await Session.findOne({
      skill: skill._id,
      learner: req.user._id,
      status: { $in: ["pending", "accepted"] },
    });

    if (duplicate) {
      return res.status(409).json({
        message: "You already have an active request for this skill",
      });
    }

    const session = await Session.create({
      skill: skill._id,
      teacher: skill.owner,
      learner: req.user._id,
      scheduledTime: scheduledDate,
      cost: 10,
      activeKey: `${skill._id}:${req.user._id}`,
    });

    await session.populate([
      { path: "skill", select: "title description level" },
      { path: "teacher", select: "name email" },
      { path: "learner", select: "name email" },
    ]);

    res.status(201).json({
      message: "Session request created",
      session,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You already have an active request for this skill",
      });
    }
    res.status(500).json({
      message: "Failed to create session",
      error: error.message,
    });
  }
};

const getIncomingSessions = async (req, res) => {
  try {
    const sessions = await Session.find({ teacher: req.user._id })
      .populate("skill", "title description level")
      .populate("learner", "name email")
      .populate("teacher", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: sessions.length, sessions });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch incoming sessions",
      error: error.message,
    });
  }
};

const getOutgoingSessions = async (req, res) => {
  try {
    const sessions = await Session.find({ learner: req.user._id })
      .populate("skill", "title description level")
      .populate("learner", "name email")
      .populate("teacher", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: sessions.length, sessions });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch outgoing sessions",
      error: error.message,
    });
  }
};

const acceptSession = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    const session = await Session.findOneAndUpdate(
      {
        _id: req.params.id,
        teacher: req.user._id,
        status: "pending",
      },
      {
        $set: { status: "accepted" },
      },
      { new: true }
    );
    if (!session) {
      const existing = await Session.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: "Session not found" });
      if (existing.teacher.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Only the teacher can accept" });
      }
      return res.status(400).json({ message: "Only pending sessions can be accepted" });
    }

    res.status(200).json({ message: "Session accepted", session });
  } catch (error) {
    res.status(500).json({
      message: "Failed to accept session",
      error: error.message,
    });
  }
};

const rejectSession = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    const session = await Session.findOneAndUpdate(
      {
        _id: req.params.id,
        teacher: req.user._id,
        status: "pending",
      },
      {
        $set: { status: "rejected" },
        $unset: { activeKey: "" },
      },
      { new: true }
    );
    if (!session) {
      const existing = await Session.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: "Session not found" });
      if (existing.teacher.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Only the teacher can reject" });
      }
      return res.status(400).json({ message: "Only pending sessions can be rejected" });
    }

    res.status(200).json({ message: "Session rejected", session });
  } catch (error) {
    res.status(500).json({
      message: "Failed to reject session",
      error: error.message,
    });
  }
};

const completeSessionTransaction = async (sessionId) => {
  const dbSession = await mongoose.startSession();

  try {
    let completion;

    await dbSession.withTransaction(async () => {
      const session = await Session.findById(sessionId).session(dbSession);

      if (!session) {
        const error = new Error("Session not found");
        error.statusCode = 404;
        throw error;
      }

      if (session.status !== "accepted") {
        const error = new Error("Only accepted sessions can be completed");
        error.statusCode = 400;
        throw error;
      }

      if (session.creditTransferred) {
        const error = new Error("Credits have already been transferred");
        error.statusCode = 409;
        throw error;
      }

      if (!session.learnerConfirmed || !session.teacherConfirmed) {
        return;
      }

      const learner = await User.findById(session.learner).session(dbSession);
      const teacher = await User.findById(session.teacher).session(dbSession);

      if (!learner || !teacher) {
        const error = new Error("Session participant not found");
        error.statusCode = 404;
        throw error;
      }

      if (learner.credits < session.cost) {
        const error = new Error("Insufficient learner credits");
        error.statusCode = 400;
        throw error;
      }

      const learnerUpdate = await User.updateOne(
        { _id: learner._id, credits: { $gte: session.cost } },
        { $inc: { credits: -session.cost } },
        { session: dbSession }
      );

      if (learnerUpdate.modifiedCount !== 1) {
        const error = new Error("Insufficient learner credits");
        error.statusCode = 400;
        throw error;
      }

      await User.updateOne(
        { _id: teacher._id },
        { $inc: { credits: session.cost } },
        { session: dbSession }
      );

      session.status = "completed";
      session.creditTransferred = true;
      session.activeKey = undefined;
      await session.save({ session: dbSession });

      completion = {
        learnerCredits: learner.credits - session.cost,
        teacherCredits: teacher.credits + session.cost,
      };
    });

    return completion;
  } finally {
    await dbSession.endSession();
  }
};

const confirmLearnerSession = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (session.learner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the learner can confirm" });
    }

    if (session.status !== "accepted") {
      return res.status(400).json({ message: "Only accepted sessions can be confirmed" });
    }

    if (session.creditTransferred) {
      return res.status(409).json({ message: "Credits have already been transferred" });
    }

    if (session.learnerConfirmed) {
      return res.status(409).json({ message: "Learner has already confirmed" });
    }

    session.learnerConfirmed = true;
    await session.save();

    let completion = null;
    if (session.teacherConfirmed) {
      completion = await completeSessionTransaction(session._id);
    }

    const updated = await Session.findById(session._id)
      .populate("skill", "title")
      .populate("teacher", "name email")
      .populate("learner", "name email");

    res.status(200).json({
      message: completion ? "Session completed and credits transferred" : "Learner confirmation recorded",
      session: updated,
      completion,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({
      message: status === 500 ? "Failed to confirm session" : error.message,
      error: status === 500 ? error.message : undefined,
    });
  }
};

const confirmTeacherSession = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (session.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the teacher can confirm" });
    }

    if (session.status !== "accepted") {
      return res.status(400).json({ message: "Only accepted sessions can be confirmed" });
    }

    if (session.creditTransferred) {
      return res.status(409).json({ message: "Credits have already been transferred" });
    }

    if (session.teacherConfirmed) {
      return res.status(409).json({ message: "Teacher has already confirmed" });
    }

    session.teacherConfirmed = true;
    await session.save();

    let completion = null;
    if (session.learnerConfirmed) {
      completion = await completeSessionTransaction(session._id);
    }

    const updated = await Session.findById(session._id)
      .populate("skill", "title")
      .populate("teacher", "name email")
      .populate("learner", "name email");

    res.status(200).json({
      message: completion ? "Session completed and credits transferred" : "Teacher confirmation recorded",
      session: updated,
      completion,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({
      message: status === 500 ? "Failed to confirm session" : error.message,
      error: status === 500 ? error.message : undefined,
    });
  }
};

const cancelSession = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    const session = await Session.findOneAndUpdate(
      {
        _id: req.params.id,
        status: { $in: ["pending", "accepted"] },
        $or: [
          { teacher: req.user._id },
          { learner: req.user._id },
        ],
      },
      {
        $set: { status: "cancelled" },
        $unset: { activeKey: "" },
      },
      { new: true }
    );
    if (!session) {
      const existing = await Session.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: "Session not found" });
      const isParticipant =
        existing.teacher.toString() === req.user._id.toString() ||
        existing.learner.toString() === req.user._id.toString();
      if (!isParticipant) {
        return res.status(403).json({ message: "Only participants can cancel" });
      }
      return res.status(400).json({ message: "This session cannot be cancelled" });
    }

    res.status(200).json({ message: "Session cancelled", session });
  } catch (error) {
    res.status(500).json({
      message: "Failed to cancel session",
      error: error.message,
    });
  }
};

module.exports = {
  createSession,
  getIncomingSessions,
  getOutgoingSessions,
  acceptSession,
  rejectSession,
  confirmLearnerSession,
  confirmTeacherSession,
  cancelSession,
};
