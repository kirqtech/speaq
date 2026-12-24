import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getQuotaStatus } from "@/lib/ai/models";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const quota = await getQuotaStatus();
  return NextResponse.json(quota);
}
