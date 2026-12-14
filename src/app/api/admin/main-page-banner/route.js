import { NextResponse } from "next/server";
import { connect } from "@/lib/mongodb";
import { BannerPhoto } from "@/models/mainPageBannerSchema";
import cloudinary from "@/config/cloudinary";

export async function POST(request) {
  try {
    await connect();
    const formData = await request.formData();
    const banner = formData.get("banner");

    if (!banner) {
      return NextResponse.json(
        { error: "Banner image is required" },
        { status: 400 }
      );
    }

    // 1. Find existing banner
    const existingBanner = await BannerPhoto.findOne({});

    // 2. Delete old image from Cloudinary
    if (existingBanner?.publicId) {
      try {
        await cloudinary.uploader.destroy(existingBanner.publicId);
      } catch (e) {
        console.warn("Cloudinary cleanup warning:", e);
      }
    }

    // 3. Upload new image
    const bytes = await banner.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: "main_banner",
            resource_type: "image",
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        )
        .end(buffer);
    });

    // 4. Save new banner
    const newBanner = await BannerPhoto.findOneAndUpdate(
      {},
      {
        photoUrl: uploadResult.secure_url,
        publicId: uploadResult.public_id,
      },
      { new: true, upsert: true }
    );

    return NextResponse.json(newBanner, { status: 201 });
  } catch (error) {
    console.error("Error uploading banner:", error);
    return NextResponse.json(
      { error: "Failed to upload banner" },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    await connect();
    const { searchParams } = new URL(request.url);
    const bypassCache = searchParams.get("fresh") === "1";
    const bannerPhoto = await BannerPhoto.findOne({})
      .select("photoUrl publicId")
      .lean();
    return NextResponse.json(bannerPhoto || {}, {
      status: 200,
      headers: {
        "Cache-Control": bypassCache
          ? "no-store"
          : "public, max-age=0, s-maxage=300, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    console.error("Error fetching banner photo:", error);
    return NextResponse.json(
      { error: "Failed to fetch banner photo" },
      { status: 500 }
    );
  }
}
