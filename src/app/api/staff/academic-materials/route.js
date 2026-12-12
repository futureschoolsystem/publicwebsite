import { NextResponse } from "next/server";
import { connect } from "@/lib/mongodb";
import { authenticateStaffRequest } from "@/lib/staffAuth";
import DailyDiary from "@/models/dailyDiarySchema";
import Syllabus, { SYLLABUS_TERMS } from "@/models/syllabusSchema";
import Student from "@/models/studentSchema";
import { sendPushNotification } from "@/lib/pushNotification";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

function getTodayPkt() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function GET(request) {
  try {
    const user = await authenticateStaffRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized staff access" },
        { status: 401, headers: corsHeaders }
      );
    }

    await connect();
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind") || "diary";
    const status = searchParams.get("status") || "";
    const className = searchParams.get("className") || "";
    const campusName = searchParams.get("campusName") || "";
    const term = searchParams.get("term") || "";
    const date = searchParams.get("date") || "";

    const query = {};
    if (status && status !== "All") query.status = status;

    if (user.role === "teacher") {
      if (user.assignedClasses.length > 0) {
        query.className = { $in: user.assignedClasses };
      } else {
        query.createdBy = user.userName;
      }
      if (user.assignedCampus && user.assignedCampus !== "All") {
        query.campusName = { $in: [user.assignedCampus, "All"] };
      }
    } else {
      if (className && className !== "All") query.className = className;
      if (campusName && campusName !== "All") query.campusName = campusName;
    }

    if (kind === "syllabus") {
      if (term && term !== "All") query.term = term;
      const items = await Syllabus.find(query)
        .sort({ academicYear: -1, createdAt: -1 })
        .limit(100)
        .lean();
      return NextResponse.json(
        { success: true, items, user },
        { status: 200, headers: corsHeaders }
      );
    }

    if (date) query.date = date;
    const items = await DailyDiary.find(query)
      .sort({ date: -1, createdAt: -1 })
      .limit(100)
      .lean();
    return NextResponse.json(
      { success: true, items, user },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error("GET /api/staff/academic-materials error:", err);
    return NextResponse.json(
      { success: false, message: "Server error loading academic materials" },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function POST(request) {
  try {
    const user = await authenticateStaffRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized staff access" },
        { status: 401, headers: corsHeaders }
      );
    }

    await connect();
    const body = await request.json();
    const kind = body.kind || "diary";
    const isAdmin = user.role === "admin";
    // Teachers ALWAYS save as Draft (never published directly)
    const resolvedStatus =
      isAdmin && body.status === "Published" ? "Published" : "Draft";

    const className = String(body.className || "").trim();
    if (!className) {
      return NextResponse.json(
        { success: false, message: "Class is required." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!isAdmin && user.assignedClasses.length > 0 && !user.assignedClasses.includes(className)) {
      return NextResponse.json(
        { success: false, message: `You are only assigned to: ${user.assignedClasses.join(", ")}` },
        { status: 403, headers: corsHeaders }
      );
    }

    const resolvedCampus =
      !isAdmin && user.assignedCampus && user.assignedCampus !== "All"
        ? user.assignedCampus
        : String(body.campusName || "All").trim();

    if (kind === "syllabus") {
      const term = String(body.term || "").trim();
      const academicYear = String(body.academicYear || "").trim();
      if (!SYLLABUS_TERMS.includes(term)) {
        return NextResponse.json(
          { success: false, message: "Invalid Term / Assessment." },
          { status: 400, headers: corsHeaders }
        );
      }
      if (!academicYear) {
        return NextResponse.json(
          { success: false, message: "Academic year is required." },
          { status: 400, headers: corsHeaders }
        );
      }

      const entries = (Array.isArray(body.entries) ? body.entries : [])
        .map((e) => ({
          subject: String(e?.subject || "").trim(),
          content: String(e?.content || "").trim(),
        }))
        .filter((e) => e.subject && e.content);

      if (entries.length === 0) {
        return NextResponse.json(
          { success: false, message: "Add at least one Subject and Syllabus content." },
          { status: 400, headers: corsHeaders }
        );
      }

      const created = await Syllabus.create({
        term,
        academicYear,
        campusName: resolvedCampus,
        className,
        entries,
        status: resolvedStatus,
        createdBy: user.userName,
        createdByRole: user.role,
        publishedBy: resolvedStatus === "Published" ? user.userName : "",
        publishedAt: resolvedStatus === "Published" ? new Date() : null,
      });

      return NextResponse.json(
        {
          success: true,
          item: created,
          message:
            resolvedStatus === "Published"
              ? "Syllabus published."
              : "Syllabus saved! Waiting for Admin approval to publish.",
        },
        { status: 201, headers: corsHeaders }
      );
    }

    // Daily Diary
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || "").trim())
      ? String(body.date).trim()
      : getTodayPkt();

    const entries = (Array.isArray(body.entries) ? body.entries : [])
      .map((e) => ({
        subject: String(e?.subject || "").trim(),
        homework: String(e?.homework || "").trim(),
      }))
      .filter((e) => e.subject && e.homework);

    if (entries.length === 0) {
      return NextResponse.json(
        { success: false, message: "Add at least one Subject and Home Work." },
        { status: 400, headers: corsHeaders }
      );
    }

    const created = await DailyDiary.create({
      campusName: resolvedCampus,
      className,
      section: String(body.section || "All").trim(),
      date,
      entries,
      status: resolvedStatus,
      createdBy: user.userName,
      createdByRole: user.role,
      publishedBy: resolvedStatus === "Published" ? user.userName : "",
      publishedAt: resolvedStatus === "Published" ? new Date() : null,
    });

    if (resolvedStatus === "Published") {
      try {
        const students = await Student.find({
          status: "Active",
          className,
          ...(resolvedCampus !== "All" ? { campusName: resolvedCampus } : {}),
        })
          .select("registrationNo")
          .lean();

        await Promise.all(
          students.map((s) =>
            sendPushNotification({
              title: `Daily Diary (${date})`,
              body: `${className} homework updated for ${date}.`,
              topic: `student_${String(s.registrationNo).replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase()}`,
              data: { id: String(created._id), category: "diary", type: "DailyDairy" },
            })
          )
        );
      } catch {}
    }

    return NextResponse.json(
      {
        success: true,
        item: created,
        message:
          resolvedStatus === "Published"
            ? "Daily diary published."
            : "Daily diary saved! Waiting for Admin approval to publish.",
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (err) {
    console.error("POST /api/staff/academic-materials error:", err);
    return NextResponse.json(
      { success: false, message: "Server error saving record" },
      { status: 500, headers: corsHeaders }
    );
  }
}
