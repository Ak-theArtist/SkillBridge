const Skill = require("../models/Skill");
const User = require("../models/User");
const mongoose = require("mongoose");

const createSkill = async (req, res) => {
  try {
    const { title, description, level } = req.body;

    const skill = await Skill.create({
      title,
      description,
      level,
      owner: req.user._id,
    });

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { skillsOffered: skill._id },
    });

    res.status(201).json({
      message: "Skill created successfully",
      skill,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create skill",
      error: error.message,
    });
  }
};

const getSkills = async (req, res) => {
  try {
    const skills = await Skill.find().populate("owner", "name email");

    res.status(200).json({
      count: skills.length,
      skills,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch skills",
      error: error.message,
    });
  }
};

const getVerifiedSkills = async (req, res) => {
  try {
    const skills = await Skill.find({ isVerified: true })
      .populate("owner", "name email");

    res.status(200).json({
      count: skills.length,
      skills,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch verified skills",
      error: error.message,
    });
  }
};

const verifySkill = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid skill ID" });
    }

    const skill = await Skill.findById(req.params.id);

    if (!skill) {
      return res.status(404).json({
        message: "Skill not found",
      });
    }

    skill.isVerified = true;
    skill.verificationStatus = "verified";

    await skill.save();

    res.status(200).json({
      message: "Skill verified successfully",
      skill,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to verify skill",
      error: error.message,
    });
  }
};

const getSkillById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid skill ID" });
    }

    const skill = await Skill.findById(req.params.id).populate(
      "owner",
      "name email trustScore skillsOffered"
    );

    if (!skill) {
      return res.status(404).json({ message: "Skill not found" });
    }

    res.status(200).json({ skill });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch skill",
      error: error.message,
    });
  }
};

const searchSkills = async (req, res) => {
  try {
    const title = String(req.query.title || "").trim();

    if (!title) {
      return res.status(400).json({ message: "Title query is required" });
    }

    const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const skills = await Skill.find({
      title: { $regex: escapedTitle, $options: "i" },
      isVerified: true,
    }).populate("owner", "name email");

    res.status(200).json({ count: skills.length, skills });
  } catch (error) {
    res.status(500).json({
      message: "Failed to search skills",
      error: error.message,
    });
  }
};

const getMySkills = async (req, res) => {
  try {
    const skills = await Skill.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });

    res.status(200).json({ count: skills.length, skills });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch your skills",
      error: error.message,
    });
  }
};

const getProviderSkills = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const skills = await Skill.find({
      owner: req.params.userId,
      isVerified: true,
    }).populate("owner", "name email trustScore");

    res.status(200).json({ count: skills.length, skills });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch provider skills",
      error: error.message,
    });
  }
};

const getPendingSkills = async (req, res) => {
  try {
    const skills = await Skill.find({
      $or: [
        { isVerified: false, verificationStatus: "pending" },
        { isVerified: false, verificationStatus: { $exists: false } },
      ],
    }).populate("owner", "name email");

    res.status(200).json({ count: skills.length, skills });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch pending skills",
      error: error.message,
    });
  }
};

const rejectSkill = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid skill ID" });
    }

    const skill = await Skill.findById(req.params.id);

    if (!skill) {
      return res.status(404).json({ message: "Skill not found" });
    }

    skill.isVerified = false;
    skill.verificationStatus = "rejected";
    await skill.save();

    res.status(200).json({
      message: "Skill rejected",
      skill,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to reject skill",
      error: error.message,
    });
  }
};

const updateSkill = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid skill ID" });
    }

    const skill = await Skill.findById(req.params.id);

    if (!skill) {
      return res.status(404).json({ message: "Skill not found" });
    }

    if (skill.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only update your own skills" });
    }

    const allowedFields = ["title", "description", "level"];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        skill[field] = req.body[field];
      }
    });

    skill.isVerified = false;
    skill.verificationStatus = "pending";
    await skill.save();

    res.status(200).json({
      message: "Skill updated and submitted for verification",
      skill,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update skill",
      error: error.message,
    });
  }
};

const deleteSkill = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid skill ID" });
    }

    const skill = await Skill.findById(req.params.id);

    if (!skill) {
      return res.status(404).json({ message: "Skill not found" });
    }

    if (skill.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only delete your own skills" });
    }

    await skill.deleteOne();
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { skillsOffered: skill._id },
    });

    res.status(200).json({ message: "Skill deleted successfully" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete skill",
      error: error.message,
    });
  }
};

module.exports = {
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
};