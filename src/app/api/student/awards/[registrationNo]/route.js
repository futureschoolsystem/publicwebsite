import Competition from "@/models/competitionSchema";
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
    const student = await getStudentContext(registrationNo, "registrationNo");
    if (!student) {
      return NextResponse.json(
        { success: false, message: "Student not found! Login First" },
        { status: 404, headers: corsHeaders }
      );
    }

    const competitions = await Competition.find({
      "winners.registrationNo": student.registrationNo,
    })
      .select(
        "title category eventDate academicYear campusName status description winners createdAt"
      )
      .sort({ eventDate: -1, createdAt: -1 })
      .lean();

    const awards = [];
    for (const comp of competitions) {
      for (const w of comp.winners || []) {
        if (w.registrationNo === student.registrationNo) {
          awards.push({
            id: `${comp._id}_${w._id}`,
            competitionId: String(comp._id),
            competitionTitle: comp.title || "",
            category: comp.category || "Academic",
            eventDate: comp.eventDate || null,
            academicYear: comp.academicYear || "",
            campusName: comp.campusName || "",
            competitionStatus: comp.status || "Completed",
            description: comp.description || "",
            position: w.position || "Winner",
            awardStatus: w.awardStatus || "Award",
            remarks: w.remarks || "",
            addedAt: w.addedAt || comp.createdAt || null,
          });
        }
      }
    }

    return NextResponse.json(
      { success: true, awards },
      { status: 200, headers: corsHeaders }
    );
  } catch (error) {
    console.error("Error fetching student awards:", error);
    return NextResponse.json(
      { success: false, message: "Error fetching student awards" },
      { status: 500, headers: corsHeaders }
    );
  }
}
