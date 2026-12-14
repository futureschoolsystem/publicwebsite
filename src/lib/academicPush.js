import Student from "@/models/studentSchema";
import { sendPushToTopics } from "@/lib/pushNotification";

function toStudentTopic(registrationNo) {
  return `student_${String(registrationNo).replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase()}`;
}

function summarizeSubjects(entries) {
  const subjects = (Array.isArray(entries) ? entries : [])
    .map((e) => String(e?.subject || "").trim())
    .filter(Boolean);

  if (subjects.length === 0) return "";
  const shown = subjects.slice(0, 4).join(", ");
  return subjects.length > 4 ? `${shown} +${subjects.length - 4} more` : shown;
}

/**
 * Sends FCM push notifications to all matching active students when a
 * Daily Diary or Syllabus item transitions to or is created as Published.
 */
export async function notifyAcademicMaterialPublished({ kind, item }) {
  if (!item || item.status !== "Published") {
    return { sent: false, successCount: 0, failureCount: 0 };
  }

  const studentQuery = { status: "Active" };
  if (item.className && item.className !== "All") {
    studentQuery.className = item.className;
  }
  if (item.campusName && item.campusName !== "All") {
    studentQuery.campusName = item.campusName;
  }
  if (kind === "diary" && item.section && item.section !== "All") {
    studentQuery.section = item.section;
  }

  const students = await Student.find(studentQuery).select("registrationNo").lean();
  const topics = students.map((s) => toStudentTopic(s.registrationNo));
  if (topics.length === 0) {
    return { sent: false, successCount: 0, failureCount: 0 };
  }

  const subjectSummary = summarizeSubjects(item.entries);

  if (kind === "syllabus") {
    const title = `${item.term} Syllabus`;
    const body = subjectSummary
      ? `${item.academicYear} • ${subjectSummary}`
      : `Syllabus published for ${item.className} (${item.term}).`;

    return sendPushToTopics({
      topics,
      title,
      body,
      data: {
        id: String(item._id),
        category: "syllabus",
        type: "Syllabus",
        term: String(item.term || ""),
        academicYear: String(item.academicYear || ""),
      },
    });
  }

  const title = `Daily Diary (${item.date})`;
  const body = subjectSummary
    ? `Homework: ${subjectSummary}`
    : `Homework updated for ${item.date}.`;

  return sendPushToTopics({
    topics,
    title,
    body,
    data: {
      id: String(item._id),
      category: "diary",
      type: "DailyDairy",
      date: String(item.date || ""),
    },
  });
}
