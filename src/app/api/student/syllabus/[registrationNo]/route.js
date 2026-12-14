import Syllabus from "@/models/syllabusSchema";
import { getStudentContext } from "@/lib/studentData";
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
    const student = await getStudentContext(
      registrationNo,
      "registrationNo className campusName"
    );
    if (!student) {
      return NextResponse.json(
        { success: false, message: "Student not found! Login First" },
        { status: 404, headers: corsHeaders }
      );
    }

    const syllabuses = await Syllabus.find({
      status: "Published",
      className: { $in: [student.className, "All"] },
      campusName: { $in: [student.campusName, "All"] },
    })
      .sort({ academicYear: -1, createdAt: -1 })
      .limit(60)
      .lean();

    return NextResponse.json(
      { success: true, Syllabus: syllabuses, syllabuses },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error("Error fetching student syllabus:", err);
    return NextResponse.json(
      { success: false, message: "Failed to fetch syllabus" },
      { status: 500, headers: corsHeaders }
    );
  }
}
