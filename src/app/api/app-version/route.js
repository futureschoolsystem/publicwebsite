import { NextResponse } from "next/server";
//comment: This API route provides the current version information of the application, including version code, version name, minimum required version code, APK download URL, release notes, and whether a force update is required. It also handles CORS preflight requests with the OPTIONS method.
export async function GET() {
  return NextResponse.json(
    {
      success: true,
      versionCode: 16,
      versionName: "1.0.15",
      minVersionCode: 1,
      apkUrl: "https://github.com/futureschoolsystem/publicwebsite/releases/download/v1.0.15/FutureSchoolSystem-v1.0.15.apk",
      releaseNotes:
        "Added real-time Daily Diary & Syllabus push notifications, Syllabus unread badge & bell category, and structured diary titles.",
      forceUpdate: false,
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
        "CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "Cloudflare-CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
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
