import { NextResponse } from "next/server";
import { connect } from "@/lib/mongodb";
import Student from "@/models/studentSchema";
import NoticeDownloadDairy from "@/models/noticeDownloadsDairySchema";

/**
 * Fetches a lean student record with only the fields needed by a route.
 */
export async function getStudentContext(
  registrationNo,
  projection = "registrationNo className campusName section"
) {
  await connect();
  return Student.findOne({ registrationNo }).select(projection).lean();
}

/**
 * Queries published NoticeDownloadDairy entries matching a student's class, campus, and section.
 */
export async function getStudentNoticeResources(student, type) {
  return NoticeDownloadDairy.find({
    className: { $in: [student.className, "All"] },
    campusName: { $in: [student.campusName, "All"] },
    section: { $in: [student.section, "All"] },
    type,
  })
    .sort({ createdAt: -1 })
    .lean();
}

/**
 * Creates a GET handler for student-scoped NoticeDownloadDairy resources.
 */
export function createStudentResourceGet(type, responseKey) {
  return async function GET(request, context) {
    const { registrationNo } = await context.params;
    const student = await getStudentContext(registrationNo);
    if (!student) {
      return NextResponse.json({
        success: false,
        message: "Student not found! Login First",
      });
    }

    const items = await getStudentNoticeResources(student, type);
    return NextResponse.json({ success: true, [responseKey]: items });
  };
}
