import Student from "@/models/studentSchema";
import DailyDiary from "@/models/dailyDiarySchema";
import { connect } from "@/lib/mongodb";
import { NextResponse } from "next/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

export async function GET(request, context) {
  try {
    const { registrationNo } = await context.params;
    await connect();

    const student = await Student.findOne({ registrationNo });
    if (!student) {
      return NextResponse.json(
        { success: false, message: "Student not found! Login First" },
        { status: 404, headers: corsHeaders }
      );
    }

    const diaries = await DailyDiary.find({
      status: "Published",
      className: { $in: [student.className, "All"] },
      campusName: { $in: [student.campusName, "All"] },
      section: { $in: [student.section, "All"] },
    })
      .sort({ date: -1, createdAt: -1 })
      .limit(60)
      .lean();

    return NextResponse.json(
      { success: true, diaries },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error("Error fetching daily diaries:", err);
    return NextResponse.json(
      { success: false, message: "Failed to fetch daily diary" },
      { status: 500, headers: corsHeaders }
    );
  }
}
