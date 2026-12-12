import Student from "@/models/studentSchema";
import NoticeDownloadDairy from "@/models/noticeDownloadsDairySchema";
import StudentNotification from "@/models/studentNotificationSchema";
import { connect } from "@/lib/mongodb";
import { NextResponse } from "next/server";

export async function GET(request, context) {
  const { registrationNo } = await context.params;
  const { searchParams } = new URL(request.url);
  const excludePersonal = searchParams.get("excludePersonal") === "true";

  await connect();

  const student = await Student.findOne({ registrationNo });
  if (!student) {
    return NextResponse.json({
      success: false,
      message: "Student not found! Login First",
    });
  }

  const classNotices = await NoticeDownloadDairy.find({
    className: { $in: [student.className, "All"] },
    campusName: { $in: [student.campusName, "All"] },
    section: { $in: [student.section, "All"] },
    type: "Notices",
  })
    .sort({ createdAt: -1 })
    .lean();

  if (excludePersonal) {
    return NextResponse.json({ success: true, notices: classNotices });
  }

  const personalNotifications = await StudentNotification.find({
    registrationNo: student.registrationNo,
  })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  const mappedPersonal = personalNotifications.map((n) => ({
    _id: n._id,
    type: "Notices",
    category: n.category || "birthday",
    isPersonalNotification: true,
    title: n.title,
    message: n.message,
    heading: n.title && n.title !== n.message ? `${n.title}\n\n${n.message}` : n.message,
    link: "",
    date:
      n.targetDate ||
      (n.createdAt ? new Date(n.createdAt).toISOString().slice(0, 10) : ""),
    campusName: student.campusName,
    className: student.className,
    section: student.section,
    createdAt: n.createdAt,
  }));

  const combined = [...mappedPersonal, ...classNotices].sort(
    (a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0)
  );

  return NextResponse.json({ success: true, notices: combined });
}
