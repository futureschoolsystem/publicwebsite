import { connect } from "@/lib/mongodb";
import { NextResponse } from "next/server";
import Fee from "@/models/feeSchema";
import Student from "@/models/studentSchema";
import OtherFeePayment from "@/models/otherFeeSchema";

export async function GET(request, context) {
  await connect();
  const { registrationNo } = await context.params;
  try {
    const student = await Student.findOne({ registrationNo }).lean();
    if (!student) {
      return NextResponse.json({ message: "Student not found" }, { status: 404 });
    }
    const feeRecordIds = student.feeRecords || [];
    const otherChargesIds = student.otherFeeChargesRecords || [];

    const [feeRecords, otherCharges] = await Promise.all([
      feeRecordIds.length > 0 ? Fee.find({ _id: { $in: feeRecordIds } }).lean() : [],
      otherChargesIds.length > 0
        ? OtherFeePayment.find({ _id: { $in: otherChargesIds } }).lean()
        : [],
    ]);

    return NextResponse.json({ student, feeRecords, otherCharges });
  } catch (error) {
    console.error("Error fetching fee records:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}