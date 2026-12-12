import mongoose from "mongoose";

const studentNotificationSchema = new mongoose.Schema(
  {
    registrationNo: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
    },
    studentName: {
      type: String,
      default: "",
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
    category: {
      type: String,
      enum: ["birthday", "notice", "fee", "attendance", "custom"],
      default: "birthday",
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
    },
    targetDate: {
      type: String,
      default: "",
      index: true,
    },
    sentBy: {
      type: String,
      default: "Admin",
    },
    pushSent: {
      type: Boolean,
      default: false,
    },
    pushMessageId: {
      type: String,
      default: "",
    },
    pushError: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

studentNotificationSchema.index({ registrationNo: 1, createdAt: -1 });

export default mongoose.models.StudentNotification ||
  mongoose.model("StudentNotification", studentNotificationSchema);
