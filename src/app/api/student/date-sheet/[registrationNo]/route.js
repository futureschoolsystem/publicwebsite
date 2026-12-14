import DateSheetPublishPermission from "@/models/dateSheetPublishPermissionSchema";
import DateSheet from "@/models/dateSheetSchema";
import { getStudentContext, getStudentNoticeResources } from "@/lib/studentData";
import { NextResponse } from "next/server";

export async function GET(request, context) {
  const { registrationNo } = await context.params;
  const student = await getStudentContext(registrationNo);

  if (!student) {
    return NextResponse.json({
      success: false,
      message: "Student not found! Login First",
    });
  }

  const [uploadedDateSheets, permissions] = await Promise.all([
    getStudentNoticeResources(student, "DateSheet"),
    DateSheetPublishPermission.find()
      .select("year testType dateSheetType")
      .lean(),
  ]);

  // 2. Fetch structured table DateSheets if permission granted
  let filteredDateSheets = [];
  try {
    if (permissions.length > 0) {
      const specificQueries = permissions
        .filter((p) => p.year && p.testType)
        .map((p) => {
          const query = { year: p.year, testType: p.testType };
          if (p.dateSheetType) query.dateSheetType = p.dateSheetType;
          return query;
        });
      const hasWildcard = permissions.some((p) => !p.year || !p.testType);

      const validDateSheets = hasWildcard
        ? await DateSheet.find().lean()
        : specificQueries.length > 0
          ? await DateSheet.find({ $or: specificQueries }).lean()
          : [];

      filteredDateSheets = validDateSheets.map((ds) => ({
        ...ds,
        schedule: (ds.schedule || []).map((day) => ({
          ...day,
          papers: (day.papers || []).filter(
            (paper) => paper.className === student.className
          ),
        })),
      }));
    }
  } catch (err) {
    console.error("Error fetching structured date sheets:", err);
  }

  if (filteredDateSheets.length === 0 && uploadedDateSheets.length === 0) {
    return NextResponse.json({
      success: false,
      message: "No DateSheet Available",
      DateSheets: [],
      uploadedDateSheets: [],
    });
  }

  return NextResponse.json({
    success: true,
    DateSheets: filteredDateSheets,
    uploadedDateSheets,
  });
}
