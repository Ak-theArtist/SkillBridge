const Session = require("../models/Session");
const Review = require("../models/Review");
const User = require("../models/User");

const calculateTrustScore = async (userId) => {
  const reviews = await Review.find({ reviewedUser: userId }).select("rating");
  const completedSessions = await Session.countDocuments({
    teacher: userId,
    status: "completed",
  });

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : 0;

  const disputes = 0;
  const trustScore = Number(
    (averageRating * completedSessions - disputes).toFixed(2)
  );

  await User.findByIdAndUpdate(userId, { trustScore });

  return {
    averageRating: Number(averageRating.toFixed(2)),
    completedSessions,
    disputes,
    trustScore,
  };
};

module.exports = { calculateTrustScore };
