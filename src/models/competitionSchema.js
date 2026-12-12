import mongoose from "mongoose";

const winnerEntrySchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
    },
    registrationNo: {
      type: String,
      required: true,
      trim: true,
    },
    studentName: {
      type: String,
      required: true,
      trim: true,
    },
    fatherName: {
      type: String,
      default: "",
      trim: true,
    },
    campusName: {
      type: String,
      default: "",
      trim: true,
    },
    className: {
      type: String,
      default: "",
      trim: true,
    },
    section: {
      type: String,
      default: "",
      trim: true,
    },
    position: {
      type: String,
      default: "1st Position",
      trim: true,
    },
    awardStatus: {
      type: String,
      default: "Gold Medal",
      trim: true,
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const competitionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: "Academic",
      trim: true,
    },
    eventDate: {
      type: Date,
      default: Date.now,
    },
    academicYear: {
      type: String,
      default: "",
      trim: true,
    },
    campusName: {
      type: String,
      default: "All",
      trim: true,
    },
    status: {
      type: String,
      enum: ["Upcoming", "Ongoing", "Completed"],
      default: "Completed",
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    createdBy: {
      type: String,
      default: "Admin",
      trim: true,
    },
    winners: {
      type: [winnerEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

competitionSchema.index({ "winners.registrationNo": 1 });

export default mongoose.models.Competition ||
  mongoose.model("Competition", competitionSchema);
