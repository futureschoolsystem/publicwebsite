import mongoose from "mongoose";

const diaryEntrySchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true },
    homework: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const dailyDiarySchema = new mongoose.Schema(
  {
    campusName: { type: String, default: "All", trim: true },
    className: { type: String, required: true, trim: true },
    section: { type: String, default: "All", trim: true },
    date: { type: String, required: true, trim: true },
    entries: { type: [diaryEntrySchema], default: [] },
    status: { type: String, enum: ["Draft", "Published"], default: "Published" },
    createdBy: { type: String, default: "Admin", trim: true },
    createdByRole: { type: String, default: "admin", trim: true },
    publishedBy: { type: String, default: "", trim: true },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

dailyDiarySchema.index({ date: -1, className: 1, campusName: 1, status: 1 });

export default mongoose.models.DailyDiary ||
  mongoose.model("DailyDiary", dailyDiarySchema);
