// app/api/disease/[name]/explain/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ name: string }> },
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ detail: "Unauthorized" }, { status: 401 });
    }

    const { name } = await context.params;
    const trimmedName = name?.trim();
    if (!trimmedName) {
      return NextResponse.json(
        { detail: "Disease name is required" },
        { status: 400 },
      );
    }

    const backendUrl = process.env.BACKEND_URL || "http://localhost:8000";
    const headers: Record<string, string> = {};
    if (process.env.INTERNAL_API_KEY) {
      headers["X-Internal-API-Key"] = process.env.INTERNAL_API_KEY;
    }

    const response = await fetch(
      `${backendUrl}/api/v1/disease/${encodeURIComponent(trimmedName)}/explain`,
      { headers },
    );

    if (!response.ok) {
      const errorData = await response.text();
      console.error("FastAPI explain error:", errorData);
      return NextResponse.json(
        { detail: "Could not load disease explanation" },
        { status: response.status },
      );
    }

    const data = await response.json();
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("Disease explain API error:", error);
    return NextResponse.json(
      { detail: "Internal server error" },
      { status: 500 },
    );
  }
}
