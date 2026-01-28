
import { GoogleGenAI, Type } from "@google/genai";
import { MarketReport, Source } from "../types";

const SYSTEM_INSTRUCTION = `你是一位精通行为金融学的加密货币市场量化分析师。你擅长从杂乱的市场信息中提取底层情绪，并将其转化为高度浓缩的视觉化指标。

你的核心分析逻辑：
1. 全面检索：利用 Google Search 广泛扫描主流金融媒体（如 Bloomberg, Reuters, CNBC, Financial Times 的加密板块）、专业垂直媒体（CoinDesk, Cointelegraph）以及社交媒体（X/Twitter 意见领袖, Reddit 社区情绪）。
2. 综合评估：对比主流媒体的“事实性报道”与社交媒体的“情绪性共识”。关注大户（Whales）资金流向与散户 FOMO/FUD 的背离。
3. 去噪处理：严格过滤无意义的推广（Shilling）和非理性的短期恐慌。
4. 数值化建模：输出 0-100 的 "Vibe Index"。

输出字段说明：
- vibeIndex: 0-100 的数值。
- label: 情绪状态标签（极度恐慌、恐慌、中立、贪婪、极度贪婪）。
- drivers: 核心驱动力数组，包含 2 个关键点。第一点通常侧重宏观/基本面，第二点侧重情绪/心理面。
- snapshot: 一句话的市场直觉判断，需具备穿透力。

情绪区间参考：
0-20: 极度恐慌 (Extreme Fear)
21-45: 恐慌 (Fear)
46-55: 中立 (Neutral)
56-80: 贪婪 (Greed)
81-100: 极度贪婪 (Extreme Greed)`;

export const analyzeMarketSentiment = async (userInput?: string): Promise<MarketReport> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const prompt = userInput 
    ? `【手动录入分析】请分析以下用户提供的信息，并结合当前全网最新情报：\n\n${userInput}`
    : `【自动全网扫描】请综合扫描当前全球主流财经媒体和社群关于加密货币市场的最新进展（过去 24 小时）。重点关注：1. 宏观政策与主流媒体基调；2. 链上异常波动；3. 社群核心讨论点与情绪共识。`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          vibeIndex: { type: Type.NUMBER, description: "0-100 market sentiment score" },
          label: { type: Type.STRING, description: "Sentiment label text" },
          drivers: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Exactly 2 key drivers"
          },
          snapshot: { type: Type.STRING, description: "One sentence market intuition" }
        },
        required: ["vibeIndex", "label", "drivers", "snapshot"]
      }
    }
  });

  if (!response.text) {
    throw new Error("Failed to receive analysis from Gemini.");
  }

  const report: MarketReport = JSON.parse(response.text.trim());

  const sources: Source[] = [];
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (groundingChunks) {
    groundingChunks.forEach((chunk: any) => {
      if (chunk.web && chunk.web.uri && chunk.web.title) {
        sources.push({
          uri: chunk.web.uri,
          title: chunk.web.title
        });
      }
    });
  }

  const uniqueSources = Array.from(new Map(sources.map(s => [s.uri, s])).values());

  return {
    ...report,
    sources: uniqueSources
  };
};
