import { NextResponse } from "next/server";
import { buildReadingPromptLocalized } from "@/lib/ai/prompt";
import { hasEntitlement } from "@/lib/store/entitlements";
import { getReading, setReading } from "@/lib/store/readings";

type BodyShape = {
  question: string;
  cards: string[];
  locale?: string;
  rid?: string;
};

export async function POST(req: Request) {
  try {
    // 1) 解析与校验请求体
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return NextResponse.json({ error: "Unsupported Content-Type" }, { status: 415 });
    }

    const body: Partial<BodyShape> = await req.json();
    const question = typeof body?.question === "string" ? body.question.trim() : "";
    const cards = Array.isArray(body?.cards) ? body!.cards : [];
    const rid = typeof body?.rid === "string" ? body.rid.trim() : "";

    if (!question || !Array.isArray(cards) || cards.length !== 3 || !cards.every((c) => typeof c === "string" && c.trim().length > 0)) {
      return NextResponse.json({ error: "Invalid body: expect { question: string, cards: string[3] }" }, { status: 400 });
    }

    // 0) Entitlement & cache
    const entitled = rid ? hasEntitlement(rid) : false;
    if (rid) {
      const cached = getReading(rid);
      if (cached) {
        if (entitled) {
          return NextResponse.json(cached);
        }
        // return preview only
        const preview = (s: string) => {
          const t = s.trim();
          const slice = t.slice(0, 220);
          const end = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("."), slice.lastIndexOf("\n\n"));
          return (end > 60 ? slice.slice(0, end) : slice) + "\n\n…";
        };
        return NextResponse.json({
          overall: preview(cached.overall),
          pastPresentFuture: preview(cached.pastPresentFuture),
          energy: "",
          advice: "",
        });
      }
    }

    const [card1, card2, card3] = [cards[0].trim(), cards[1].trim(), cards[2].trim()];
    const locale = 'en';

    // 2) 构造 System Prompt（使用你的“提示词第二部分”模板，填充问题与牌名）
    const systemPrompt = buildReadingPromptLocalized(locale, { question, card1, card2, card3 });

    // 3) 调用豆包/兼容 OpenAI 的 Chat Completion 接口
    // 兼容多种命名：ARK_API_KEY / DOU_BAO_API_KEY / VOLCENGINE_API_KEY / DOUBAN_API_KEY
    const apiKey =
      process.env.ARK_API_KEY ||
      process.env.DOU_BAO_API_KEY ||
      process.env.VOLCENGINE_API_KEY ||
      process.env.DOUBAN_API_KEY ||
      "";
    const model =
      process.env.ARK_MODEL ||
      process.env.DOU_BAO_MODEL ||
      process.env.VOLCENGINE_MODEL ||
      process.env.DOUBAN_MODEL ||
      "doubao-1-5-pro-32k-250115";
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing API key (set ARK_API_KEY / DOU_BAO_API_KEY / VOLCENGINE_API_KEY)" },
        { status: 500 }
      );
    }

    const aiRes = await fetch("https://ark.cn-beijing.volces.com/api/v3/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: "Strictly follow the template, separate four sections with '---'. Output plain text only in English, no Markdown, no ** or ##." },
        ],
      }),
    });

    if (!aiRes.ok) {
      const text = await aiRes.text().catch(() => "");
      return NextResponse.json(
        { error: `Upstream error ${aiRes.status}`, detail: text?.slice(0, 2000) },
        { status: 502 }
      );
    }

    type ChatCompletionJSON = {
      choices?: Array<{ message?: { content?: string } }>;
    } | null;
    const aiJson: ChatCompletionJSON = await aiRes.json().catch(() => null);
    let content: string = aiJson?.choices?.[0]?.message?.content || "";
    // 清理 Markdown 粗体符号
    content = content.replace(/\*\*/g, "");
    if (!content) {
      return NextResponse.json({ error: "Empty AI response" }, { status: 502 });
    }

    // 4) 解析文本：按“---”切成四块
    const parts = content.split(/\n\s*---\s*\n/);
    const [p0, p1, p2, p3] = [parts[0] || "", parts[1] || "", parts[2] || "", parts[3] || ""];

    const normalize = (s: string) => s.replace(/^\s+|\s+$/g, "");

    const payload = {
      overall: normalize(p0),
      pastPresentFuture: normalize(p1),
      energy: normalize(p2),
      advice: normalize(p3),
    } as const;

    // Cache server-side by rid if provided
    if (rid) {
      setReading(rid, payload);
    }

    if (entitled) {
      return NextResponse.json(payload);
    }

    // If not entitled, truncate for preview
    const preview = (s: string) => {
      const t = s.trim();
      const slice = t.slice(0, 220);
      const end = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("."), slice.lastIndexOf("\n\n"));
      return (end > 60 ? slice.slice(0, end) : slice) + "\n\n…";
    };
    return NextResponse.json({
      overall: preview(payload.overall),
      pastPresentFuture: preview(payload.pastPresentFuture),
      energy: "",
      advice: "",
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: "Bad Request", detail: message }, { status: 400 });
  }
}



