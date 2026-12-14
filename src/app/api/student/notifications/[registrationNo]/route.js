import StudentNotification from "@/models/studentNotificationSchema";
import { getStudentContext } from "@/lib/studentData";
import { NextResponse } from "next/server";

export async function GET(request, context) {
  try {
    const { registrationNo } = await context.params;
    const student = await getStudentContext(registrationNo, "registrationNo");
    if (!student) {
      return NextResponse.json(
        { success: false, message: "Student not found! Login First" },
        { status: 404 }
      );
    }

    const notifications = await StudentNotification.find({
      registrationNo: student.registrationNo,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json({
      success: true,
      notifications,
    });
  } catch (error) {
    console.error("Error fetching personal student notifications:", error);
    return NextResponse.json(
      { success: false, message: "Error fetching notifications" },
      { status: 500 }
    );
  }
}
