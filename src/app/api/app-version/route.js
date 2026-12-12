import { NextResponse } from "next/server";
//comment: This API route provides the current version information of the application, including version code, version name, minimum required version code, APK download URL, release notes, and whether a force update is required. It also handles CORS preflight requests with the OPTIONS method.
export async function GET() {
  return NextResponse.json(
    {
      success: true,
      versionCode: 12,
      versionName: "1.0.11",
      minVersionCode: 1,
      apkUrl: "https://futureschoolsystem.pk/releases/FutureSchoolSystem.apk",
      releaseNotes:
        "Real-time heads-up pop-up alerts for Fee Receipts, Attendance (Absent), Birthdays, and Custom Messages with full message popup support.",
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
