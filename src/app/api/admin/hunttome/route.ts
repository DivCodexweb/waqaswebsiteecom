import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { hunttome } from "@/db/schema";

const ALLOWED_STATUSES = new Set(["pending", "processing", "completed"]);

export async function GET() {
  try {
    const rows = await db.select().from(hunttome).orderBy(desc(hunttome.id));
    return NextResponse.json({ requests: rows }, { status: 200 });
  } catch (error) {
    console.error("Admin Hunttome GET Error:", error);
    return NextResponse.json(
      { error: "Hunt-to-me requests load karne mein masla aaya." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = Number(body?.id);
    const status = String(body?.status || "").trim().toLowerCase();

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid request ID." }, { status: 400 });
    }

    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "Status sirf pending, processing ya completed ho sakta hai." },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(hunttome)
      .set({ status })
      .where(eq(hunttome.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Request nahi mili." }, { status: 404 });
    }

    return NextResponse.json(
      { message: "Status successfully update ho gaya!", data: updated },
      { status: 200 }
    );
  } catch (error) {
    console.error("Admin Hunttome PATCH Error:", error);
    return NextResponse.json(
      { error: "Status update karne mein masla aaya." },
      { status: 500 }
    );
  }
}