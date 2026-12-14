import { NextResponse } from "next/server";
import { connect } from "@/lib/mongodb";
import Student from "@/models/studentSchema";
import StudentMarks from "@/models/testschema";
import ResultPublishPermission from "@/models/resultPublishPermessionSchema";
import Fee from "@/models/feeSchema";
import OtherFeePayment from "@/models/otherFeeSchema";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const registrationNo = searchParams.get("registrationNo");
    const testType = searchParams.get("testType");
    const yearParam = searchParams.get("year");

    if (!registrationNo || !testType) {
      return NextResponse.json({
        success: false,
        message: "Registration number and test type are required.",
      });
    }

    await connect();

    // Default to current year if year is not provided
    const year = yearParam ? yearParam.trim() : new Date().getFullYear().toString();
    const yearNum = Number(year);

    // Check publish permission and fetch student in parallel
    const [permission, student] = await Promise.all([
      ResultPublishPermission.findOne({
        year: String(year),
        testType: testType,
      })
        .select("stopFeeDefaultersResult")
        .lean(),
      Student.findOne({ registrationNo })
        .select(
          "name registrationNo fatherName className section campusName photo feeRecords otherFeeChargesRecords"
        )
        .lean(),
    ]);

    if (!permission) {
      return NextResponse.json({
        success: false,
        message: `Results for ${testType} (${year}) are not published yet.`,
      });
    }

    if (!student) {
      return NextResponse.json({
        success: false,
        message: "Student not found! Please login again.",
      });
    }

    // If stopFeeDefaultersResult is active, verify unpaid status without loading full fee docs
    if (permission.stopFeeDefaultersResult) {
      const feeIds = student.feeRecords || [];
      const otherFeeIds = student.otherFeeChargesRecords || [];

      const [hasUnpaidFee, hasUnpaidOtherFee] = await Promise.all([
        feeIds.length > 0
          ? Fee.exists({ _id: { $in: feeIds }, status: "Unpaid" })
          : null,
        otherFeeIds.length > 0
          ? OtherFeePayment.exists({ _id: { $in: otherFeeIds }, status: "Unpaid" })
          : null,
      ]);

      if (hasUnpaidFee || hasUnpaidOtherFee) {
        return NextResponse.json({
          success: false,
          message:
            "Results are not available due to unpaid fees. Please clear your dues to access the results.",
        });
      }
    }

    const studentIdStr = student._id.toString();
    let record = null;
    let firstTermRecord = null;

    if (testType === "Second Term") {
      const marks = await StudentMarks.find({
        student_id: studentIdStr,
        $or: [
          { testType: "Second Term", year: yearNum },
          { testType: "First Term", year: { $in: [yearNum, yearNum - 1] } },
        ],
      }).lean();

      record =
        marks.find((m) => m.testType === "Second Term" && m.year === yearNum) ||
        null;
      firstTermRecord =
        marks.find((m) => m.testType === "First Term" && m.year === yearNum) ||
        marks.find((m) => m.testType === "First Term" && m.year === yearNum - 1) ||
        null;
    } else {
      record = await StudentMarks.findOne({
        student_id: studentIdStr,
        testType,
        year: yearNum,
      }).lean();
    }

    if (!record) {
      return NextResponse.json({
        success: false,
        message: `No academic records found for ${testType} in year ${year}.`,
      });
    }

    const result = [
      {
        student: {
          id: student._id,
          name: student.name,
          registrationNo: student.registrationNo,
          fatherName: student.fatherName,
          className: student.className,
          section: student.section,
          campusName: student.campusName,
          photo: student.photo,
        },
        record,
        firstTermRecord,
      },
    ];

    return NextResponse.json({ success: true, result });
  } catch (error) {
    console.error("Error in academics API:", error);
    return NextResponse.json(
      { success: false, message: "An error occurred while fetching academic records." },
      { status: 500 }
    );
  }
}
