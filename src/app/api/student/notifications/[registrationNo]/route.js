import Student from "@/models/studentSchema";
import StudentNotification from "@/models/studentNotificationSchema";
import { connect } from "@/lib/mongodb";
import { NextResponse } from "next/server";

export async function GET(request, context) {
  try {
    const { registrationNo } = await context.params;
    await connect();

    const student = await Student.findOne({ registrationNo });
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
