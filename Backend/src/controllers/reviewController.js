const mongoose = require("mongoose");
const Review = require("../models/Review");
const Session = require("../models/Session");
const { calculateTrustScore } = require("../utils/trustScore");

const createReview = async (req, res) => {
  try {
    const { sessionId, rating, comment } = req.body;

    if (!mongoose.isValidObjectId(sessionId)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be a whole number from 1 to 5" });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (session.status !== "completed") {
      return res.status(400).json({
        message: "Only completed sessions can be reviewed",
      });
    }

    if (session.learner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Only the learner can review the teacher",
      });
    }

    const existing = await Review.findOne({ session: session._id });
    if (existing) {
      return res.status(409).json({
        message: "This session has already been reviewed",
      });
    }

    const review = await Review.create({
      session: session._id,
      reviewer: req.user._id,
      reviewedUser: session.teacher,
      rating,
      comment: comment || "",
    });

    const trust = await calculateTrustScore(session.teacher);

    res.status(201).json({
      message: "Review submitted successfully",
      review,
      trust,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This session has already been reviewed",
      });
    }

    res.status(500).json({
      message: "Failed to submit review",
      error: error.message,
    });
  }
};

const getUserReviews = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const reviews = await Review.find({ reviewedUser: req.params.userId })
      .populate("reviewer", "name")
      .populate("session", "skill scheduledTime")
      .sort({ createdAt: -1 });

    const trust = await calculateTrustScore(req.params.userId);

    res.status(200).json({
      count: reviews.length,
      reviews,
      trust,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch reviews",
      error: error.message,
    });
  }
};

module.exports = {
  createReview,
  getUserReviews,
};
