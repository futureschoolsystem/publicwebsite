import { NextResponse } from "next/server";
import { connect } from "@/lib/mongodb";
import { authenticateStaffRequest } from "@/lib/staffAuth";
import DailyDiary from "@/models/dailyDiarySchema";
import Syllabus from "@/models/syllabusSchema";
import { notifyAcademicMaterialPublished } from "@/lib/academicPush";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

export async function PATCH(request, context) {
  try {
    const user = await authenticateStaffRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const kind = body.kind || "diary";
    const Model = kind === "syllabus" ? Syllabus : DailyDiary;

    await connect();
    const doc = await Model.findById(id);
    if (!doc) {
      return NextResponse.json(
        { success: false, message: "Record not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    if (user.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Only Admin can publish or approve entries." },
        { status: 403, headers: corsHeaders }
      );
    }

    const wasPublished = doc.status === "Published";
    const nextStatus = body.status === "Draft" ? "Draft" : "Published";
    doc.status = nextStatus;
    if (nextStatus === "Published") {
      doc.publishedBy = user.userName;
      doc.publishedAt = new Date();
    }
    await doc.save();

    let pushSent = false;
    if (!wasPublished && nextStatus === "Published") {
      try {
        const pushResult = await notifyAcademicMaterialPublished({
          kind,
          item: doc,
        });
        pushSent = pushResult?.sent === true;
      } catch (pushErr) {
        console.error(`Failed to send ${kind} approval push:`, pushErr);
      }
    }

    return NextResponse.json(
      { success: true, item: doc, pushSent, message: `Status updated to ${nextStatus}` },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error("PATCH /api/staff/academic-materials/[id] error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to update status" },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function DELETE(request, context) {
  try {
    const user = await authenticateStaffRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind") || "diary";
    const Model = kind === "syllabus" ? Syllabus : DailyDiary;

    await connect();
    const doc = await Model.findById(id);
    if (!doc) {
      return NextResponse.json(
        { success: false, message: "Record not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    if (
      user.role !== "admin" &&
      (doc.createdBy !== user.userName || doc.status === "Published")
    ) {
      return NextResponse.json(
        { success: false, message: "Cannot delete published or other user's entries." },
        { status: 403, headers: corsHeaders }
      );
    }

    await doc.deleteOne();
    return NextResponse.json(
      { success: true, message: "Deleted successfully" },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error("DELETE /api/staff/academic-materials/[id] error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to delete" },
      { status: 500, headers: corsHeaders }
    );
  }
}
