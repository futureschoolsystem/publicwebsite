import mongoose from "mongoose";

export const SYLLABUS_TERMS = [
  "First Term",
  "Second Term",
  "First Assessment",
  "Second Assessment",
  "Third Assessment",
  "Fourth Assessment",
];

const syllabusEntrySchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const syllabusSchema = new mongoose.Schema(
  {
    term: { type: String, required: true, enum: SYLLABUS_TERMS, trim: true },
    academicYear: { type: String, required: true, trim: true },
    campusName: { type: String, default: "All", trim: true },
    className: { type: String, required: true, trim: true },
    entries: { type: [syllabusEntrySchema], default: [] },
    status: { type: String, enum: ["Draft", "Published"], default: "Published" },
    createdBy: { type: String, default: "Admin", trim: true },
    createdByRole: { type: String, default: "admin", trim: true },
    publishedBy: { type: String, default: "", trim: true },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

syllabusSchema.index({ academicYear: -1, term: 1, className: 1, campusName: 1, status: 1 });

export default mongoose.models.Syllabus ||
  mongoose.model("Syllabus", syllabusSchema);
