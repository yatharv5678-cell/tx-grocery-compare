import { NextResponse } from "next/server";
import { normalizeListWithOpenAI } from "../../../lib/openai_normalize";

export async function POST(req: Request) {
  try {
    const { raw } = await req.json();
    if (typeof raw !== "string" || !raw.trim()) {
      return NextResponse.json({ items: [] });
    }
    const ai = await normalizeListWithOpenAI(raw);
    const items = ai ?? raw.split(/\n|,/g).map((x: string)=>x.trim()).filter(Boolean);
    return NextResponse.json({ items });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "normalize failed" }, { status: 400 });
  }
}
