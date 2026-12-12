import { NextResponse } from "next/server";
//comment: This API route provides the current version information of the application, including version code, version name, minimum required version code, APK download URL, release notes, and whether a force update is required. It also handles CORS preflight requests with the OPTIONS method.
export async function GET() {
  return NextResponse.json(
    {
      success: true,
      versionCode: 14,
      versionName: "1.0.13",
      minVersionCode: 1,
      apkUrl: "https://github.com/futureschoolsystem/publicwebsite/releases/download/v1.0.13/FutureSchoolSystem-v1.0.13.apk",
      releaseNotes:
        "Added Achievements quick-action tile on Dashboard, Awards & Achievements in Academics and Student Profile, and fixed update download caching.",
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
