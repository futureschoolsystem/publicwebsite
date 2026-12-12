import { NextResponse } from "next/server";
//comment: This API route provides the current version information of the application, including version code, version name, minimum required version code, APK download URL, release notes, and whether a force update is required. It also handles CORS preflight requests with the OPTIONS method.
export async function GET() {
  return NextResponse.json(
    {
      success: true,
      versionCode: 15,
      versionName: "1.0.14",
      minVersionCode: 1,
      apkUrl: "https://github.com/futureschoolsystem/publicwebsite/releases/download/v1.0.14/FutureSchoolSystem-v1.0.14.apk",
      releaseNotes:
        "Added structured Daily Diary & Class Syllabus, Teacher & Admin login with approval workflow, and fixed Achievements badge clearing.",
      forceUpdate: false,
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
