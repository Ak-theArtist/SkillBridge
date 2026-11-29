const mongoose = require("mongoose");
const User = require("../models/User");
const Skill = require("../models/Skill");
const Session = require("../models/Session");
const Review = require("../models/Review");

const getProfileData = async (userId) => {
  const user = await User.findById(userId)
    .select("-password")
    .populate("skillsOffered", "title description level isVerified verificationStatus")
    .populate("skillsWanted", "title description level isVerified verificationStatus");

  if (!user) return null;

  const [completedSessions, reviews] = await Promise.all([
    Session.countDocuments({ teacher: userId, status: "completed" }),
    Review.find({ reviewedUser: userId }).select("rating"),
  ]);

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : 0;

  const trustScore = Number((averageRating * completedSessions).toFixed(2));

  await User.findByIdAndUpdate(userId, { trustScore });

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    credits: user.credits,
    isVerified: user.isVerified,
    skillsOffered: user.skillsOffered,
    skillsWanted: user.skillsWanted,
    averageRating: Number(averageRating.toFixed(2)),
    completedSessions,
    trustScore,
  };
};

const getMyProfile = async (req, res) => {
  try {
    const profile = await getProfileData(req.user._id);
    if (!profile) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ profile });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch profile",
      error: error.message,
    });
  }
};

const getUserProfile = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const profile = await getProfileData(req.params.userId);
    if (!profile) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ profile });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch profile",
      error: error.message,
    });
  }
};

const updateMyProfile = async (req, res) => {
  try {
    const updates = {};

    if (req.body.name !== undefined) {
      updates.name = String(req.body.name).trim();
      if (!updates.name) {
        return res.status(400).json({ message: "Name cannot be empty" });
      }
    }

    if (req.body.skillsWanted !== undefined) {
      if (!Array.isArray(req.body.skillsWanted)) {
        return res.status(400).json({ message: "skillsWanted must be an array" });
      }

      if (req.body.skillsWanted.some((id) => !mongoose.isValidObjectId(id))) {
        return res.status(400).json({ message: "Invalid skill ID in skillsWanted" });
      }

      const validSkills = await Skill.find({
        _id: { $in: req.body.skillsWanted },
      }).select("_id");
      const validIds = validSkills.map((skill) => skill._id.toString());
      updates.skillsWanted = req.body.skillsWanted.filter((id) =>
        validIds.includes(id.toString())
      );
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const profile = await getProfileData(user._id);
    res.status(200).json({
      message: "Profile updated",
      profile,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update profile",
      error: error.message,
    });
  }
};

module.exports = {
  getMyProfile,
  getUserProfile,
  updateMyProfile,
};
