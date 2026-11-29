const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Skill",
      required: true,
    },

    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    scheduledTime: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "cancelled", "completed"],
      default: "pending",
    },

    cost: {
      type: Number,
      default: 10,
    },

    learnerConfirmed: {
      type: Boolean,
      default: false,
    },

    teacherConfirmed: {
      type: Boolean,
      default: false,
    },

    creditTransferred: {
      type: Boolean,
      default: false,
    },

    activeKey: {
      type: String,
      default: undefined,
      index: { unique: true, sparse: true },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Session", sessionSchema);
