import { connect } from "@/lib/mongodb";
import bcrypt from "bcrypt";
import Student from "@/models/studentSchema";
import User from "@/models/userSchema";
import { NextResponse } from "next/server";
import DailyLoginCount from "@/models/dailyLoginCountsSchema";
import { signStaffToken } from "@/lib/staffAuth";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With, Accept",
      "Access-Control-Max-Age": "86400",
    },
  });
}

export async function POST(request) {
  try {
    await connect();

    const body = await request.json();
    if (
      (body.userName == undefined && body.registrationNo == undefined) ||
      (body.password == undefined && body.contact == undefined) ||
      body.role == undefined
    ) {
      return NextResponse.json(
        { status: 400, errors: "Please fill all fields" },
        { status: 400 },
      );
    }
    if (body.role === "student") {
      const student = await Student.findOne({
        registrationNo: body.registrationNo,
      })
        .select("registrationNo name contact1")
        .lean();
      if (!student) {
        return NextResponse.json(
          { status: 400, errors: "Please enter Correct registrationNo" },
          { status: 400 },
        );
      }
      if (student.contact1 === body.contact) {
        // Get Pakistan time
        const pakistanTime = new Date(
          new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" }),
        );

        const today = new Date(
          pakistanTime.toLocaleDateString("en-US", {
            timeZone: "Asia/Karachi",
          }),
        );

        await DailyLoginCount.findOneAndUpdate(
          { date: today },
          {
            $addToSet: {
              loginStudents: {
                registrationNo: student.registrationNo,
                name: student.name,
                loginTime: pakistanTime,
              },
            },
          },
          {
            upsert: true,
            new: true,
          },
        );

        const url = "student";

        return NextResponse.json(
          { status: 200, url, message: "Student Logged in Successfully" },
          { status: 200 },
        );
      } else {
        return NextResponse.json(
          { status: 400, errors: "Please enter Correct contact" },
          { status: 400 },
        );
      }
    }
    const requestedRole = String(body.role || "").trim().toLowerCase();
    if (requestedRole === "admin" || requestedRole === "teacher") {
      const user = await User.findOne({ userName: body.userName })
        .select("_id userName password role assignedClasses assignedCampus allowedPages")
        .lean();
      if (!user || String(user.role || "").trim().toLowerCase() !== requestedRole) {
        return NextResponse.json(
          { status: 400, errors: "Please enter Correct userName and Role" },
          { status: 400 },
        );
      }
      const isMatch = await bcrypt.compare(body.password, user.password);
      if (!isMatch) {
        return NextResponse.json(
          { status: 400, errors: "Please enter Correct password" },
          { status: 400 },
        );
      }
      const normalizedRole = String(user.role || requestedRole).toLowerCase();
      const userPayload = {
        id: String(user._id),
        userName: user.userName,
        role: normalizedRole,
        assignedClasses: Array.isArray(user.assignedClasses) ? user.assignedClasses : [],
        assignedCampus: user.assignedCampus || "All",
        allowedPages: Array.isArray(user.allowedPages) ? user.allowedPages : [],
      };
      const token = signStaffToken(userPayload);

      return NextResponse.json(
        {
          status: 200,
          url: normalizedRole,
          message:
            normalizedRole === "teacher"
              ? "Teacher Logged in Successfully"
              : "Admin Logged in Successfully",
          token,
          user: userPayload,
        },
        { status: 200 },
      );
    }
  } catch (error) {
    console.error("Login API error:", error);
    return NextResponse.json(
      { status: 500, message: "Internal Server Error", error: error.message },
      { status: 500 },
    );
  }
}
