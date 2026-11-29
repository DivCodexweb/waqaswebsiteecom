import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { desc, eq } from "drizzle-orm";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route"; // Apna exact path check kar lein
import { db } from "@/db";
import { hunttome } from "@/db/schema";

const LIMITS = {
  productName: 100,
  description: 500,
  name: 80,
  companyName: 100,
  phone: 20,
  whatsapp: 20,
  email: 100,
  country: 60,
  town: 60,
  address: 200,
  addressTwo: 200,
  notes: 300,
};

async function resolveUserId(req: NextRequest, formData?: FormData): Promise<string> {
  const session = await getServerSession(authOptions);
  const sessionUserId = (session?.user as any)?.id;
  if (sessionUserId && String(sessionUserId).trim()) {
    return String(sessionUserId).trim();
  }

  const queryUserId = new URL(req.url).searchParams.get("userId")?.trim();
  if (queryUserId) return queryUserId;

  const formUserId = (formData?.get("userId") as string | null)?.trim();
  if (formUserId) return formUserId;

  return "temp001";
}

export async function GET(req: NextRequest) {
  try {
    const userId = await resolveUserId(req);

    const rows = await db
      .select()
      .from(hunttome)
      .where(eq(hunttome.userId, userId))
      .orderBy(desc(hunttome.id));

    return NextResponse.json({ userId, requests: rows }, { status: 200 });
  } catch (error) {
    console.error("Hunttome GET Error:", error);
    return NextResponse.json(
      { error: "List load karne mein masla aaya." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const userId = await resolveUserId(req, formData);

    const productName = ((formData.get("productName") as string) || "").trim();
    const description = ((formData.get("description") as string) || "").trim() || null;
    const name = ((formData.get("name") as string) || "").trim();
    const companyName = ((formData.get("companyName") as string) || "").trim() || null;
    const country = ((formData.get("country") as string) || "Pakistan").trim();
    const address = ((formData.get("address") as string) || "").trim();
    const addressTwo = ((formData.get("addressTwo") as string) || "").trim() || null;
    const town = ((formData.get("town") as string) || "N/A").trim();
    const phone = ((formData.get("phone") as string) || "").trim();
    const whatsapp = ((formData.get("whatsapp") as string) || "").trim();
    const email = ((formData.get("email") as string) || "no-email@example.com").trim();
    const notes = ((formData.get("notes") as string) || "").trim() || null;
    const quantity = Number(formData.get("quantity")) || 1;
    const file = formData.get("image") as File | null;

    if (!productName || !name || !phone || !whatsapp || !address || !town || !country || !email) {
      return NextResponse.json(
        { error: "Tamam zaroori fields fill karein." },
        { status: 400 }
      );
    }

    if (
      productName.length > LIMITS.productName ||
      (description && description.length > LIMITS.description) ||
      name.length > LIMITS.name ||
      (companyName && companyName.length > LIMITS.companyName) ||
      phone.length > LIMITS.phone ||
      whatsapp.length > LIMITS.whatsapp ||
      email.length > LIMITS.email ||
      country.length > LIMITS.country ||
      town.length > LIMITS.town ||
      address.length > LIMITS.address ||
      (addressTwo && addressTwo.length > LIMITS.addressTwo) ||
      (notes && notes.length > LIMITS.notes)
    ) {
      return NextResponse.json(
        { error: "Ek ya zyada fields mein character limit cross ho gayi hai." },
        { status: 400 }
      );
    }

    if (quantity < 1 || quantity > 1000) {
      return NextResponse.json(
        { error: "Quantity 1 se 1000 ke darmiyan honi chahiye." },
        { status: 400 }
      );
    }

    let imageUrl: string | null = null;

    if (file && file.size > 0) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const uploadDir = path.join(process.cwd(), "public/uploads");
      await mkdir(uploadDir, { recursive: true });

      const uniqueName = `${Date.now()}-${file.name.replace(/\s+/g, "-")}`;
      const filePath = path.join(uploadDir, uniqueName);

      await writeFile(filePath, buffer);
      imageUrl = `/uploads/${uniqueName}`;
    }

    const inserted = await db
      .insert(hunttome)
      .values({
        userId,
        productName,
        description,
        name,
        companyName,
        country,
        address,
        addressTwo,
        town,
        phone,
        whatsapp,
        email,
        notes,
        quantity,
        image: imageUrl,
        status: "pending",
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(
      {
        message: "Request successfully save ho gayi!",
        data: inserted[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Hunttome API Error:", error);
    return NextResponse.json(
      { error: "Data save karne mein masla aaya." },
      { status: 500 }
    );
  }
}