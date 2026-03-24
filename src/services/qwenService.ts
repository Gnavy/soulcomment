import OpenAI from 'openai';

const DASHSCOPE_BASE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1';
/** Qwen3.5 多模态（视觉/视频理解），百炼模型名 */
export const QWEN_MULTIMODAL_MODEL = 'qwen3-vl-plus';

function getClient(): OpenAI {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  if (!apiKey) {
    throw new Error('未配置 DASHSCOPE_API_KEY，请在 .env.local 中设置百炼 API Key');
  }
  return new OpenAI({
    apiKey,
    baseURL: DASHSCOPE_BASE_URL,
    dangerouslyAllowBrowser: true,
  });
}

export interface MediaFile {
  mimeType: string;
  data: string;
  name: string;
}

export interface CommentResult {
  article_summary: string;
  global_bias: string;
  comments: CommentItem[];
}

export interface CommentItem {
  id: number;
  persona: {
    name: string;
    background: string;
    location: string;
    device: string;
  };
  comment_body: string;
  strategy: string;
  soul_match: string;
}

const COMMENT_RESULT_JSON_SCHEMA = {
  name: 'soul_comment_result',
  strict: true as const,
  schema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      article_summary: { type: 'string', description: '一句话摘要' },
      global_bias: { type: 'string', description: '本次引导的核心立场' },
      comments: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            id: { type: 'integer' },
            persona: {
              type: 'object',
              additionalProperties: false,
              properties: {
                name: { type: 'string', description: '昵称' },
                background: { type: 'string', description: '职业+性格+地域' },
                location: { type: 'string', description: 'IP属地' },
                device: { type: 'string', description: '设备后缀' },
              },
              required: ['name', 'background', 'location', 'device'],
            },
            comment_body: { type: 'string', description: '真实评论正文' },
            strategy: { type: 'string', description: '采用的策略' },
            soul_match: { type: 'string', description: '高/中/极高' },
          },
          required: ['id', 'persona', 'comment_body', 'strategy', 'soul_match'],
        },
      },
    },
    required: ['article_summary', 'global_bias', 'comments'],
  },
};

/** 百炼多模态扩展了 OpenAI 的 video_url，官方 SDK 类型未收录 */
type BailianUserContentPart =
  | OpenAI.Chat.ChatCompletionContentPart
  | { type: 'video_url'; video_url: { url: string } };

function buildUserContent(mediaFiles: MediaFile[], promptText: string): BailianUserContentPart[] {
  const parts: BailianUserContentPart[] = [];
  for (const file of mediaFiles) {
    const dataUrl = `data:${file.mimeType};base64,${file.data}`;
    if (file.mimeType.startsWith('image/')) {
      parts.push({ type: 'image_url', image_url: { url: dataUrl } });
    } else if (file.mimeType.startsWith('video/')) {
      parts.push({ type: 'video_url', video_url: { url: dataUrl } });
    } else {
      parts.push({ type: 'image_url', image_url: { url: dataUrl } });
    }
  }
  parts.push({ type: 'text', text: promptText });
  return parts;
}

export async function* generateCommentsStream(
  article: string,
  direction: string,
  soulLevel: number,
  count: number,
  includeTypos: boolean = false,
  dialectMode: boolean = false,
  commentLength: 'short' | 'medium' | 'long' | 'random' = 'random',
  mediaFiles: MediaFile[] = []
): AsyncGenerator<CommentResult, void, unknown> {
  const lengthPrompt =
    commentLength === 'short'
      ? '短（约10-30字）'
      : commentLength === 'medium'
        ? '中等（约30-80字）'
        : commentLength === 'long'
          ? '长（80字以上，甚至小作文）'
          : '随机（长短不一）';

  const promptText = `
文章内容：${article}
引导方向：${direction}
灵魂浓度（1-100，越高越情绪化/键盘侠）：${soulLevel}
生成数量：${count}
评论长度：${lengthPrompt}

请生成极度真实、完全去AI化的社交媒体评论。
要求：
1. 极度自然，像真人随手打的，消除AI味。
2. 严格遵循「灵魂模拟铁律」：口语化、语气词、省略号、情绪化、符合设定的长度、背景锚点化、有明显偏见。
3. 表现形式多样（吐槽、现身说法、阴阳怪气、怀旧、劝退、安逸式劝说等）。
4. 昵称接地气，IP属地匹配地域（如四川成都，广东深圳等），设备后缀多样化（如iPhone 16 Pro, 华为 Mate 70, 16-inch MBP, 网页端, 小米14等）。
5. 允许出现1-2条回复式评论（格式：回复 @某某：xxxx）。
6. 若提供了图片或视频，请结合画面/视频内容理解后再生成评论。
${includeTypos ? '7. 【重要】必须偶尔生成一些常见的拼音输入法错别字、漏字。特别是标点符号，真实人类通常不会准确使用标点（例如：全用空格代替标点、连续的逗号、句末不加句号、中英文标点混用、连续的叹号问号等），请务必模拟这种极度不规范的标点使用习惯。' : ''}
${dialectMode ? '8. 【重要】开启方言模式：必须根据分配的IP属地，在评论中自然地夹杂该地域的特色方言词汇或口音表达（例如四川IP用“瓜娃子”、“巴适”，广东IP用“猴赛雷”、“靓仔”，东北IP用“老铁”、“嘎嘎”等）。' : ''}
`.trim();

  const openai = getClient();

  const stream = await openai.chat.completions.create({
    model: QWEN_MULTIMODAL_MODEL,
    stream: true,
    messages: [
      {
        role: 'system',
        content:
          '你是一个专业的去AI化社交媒体评论生成系统「灵魂评论机」。你必须严格按照约定的 JSON Schema 输出，不要包含任何其他文本。请仅根据用户提供的文字与（若有）图片/视频多模态内容生成评论。',
      },
      {
        role: 'user',
        content: buildUserContent(mediaFiles, promptText) as OpenAI.Chat.ChatCompletionUserMessageParam['content'],
      },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: COMMENT_RESULT_JSON_SCHEMA,
    },
  });

  let accumulatedText = '';
  for await (const chunk of stream) {
    const piece = chunk.choices[0]?.delta?.content;
    if (piece) {
      accumulatedText += piece;
      const partial = parsePartialJson(accumulatedText);
      if (partial) {
        yield partial as CommentResult;
      }
    }
  }

  try {
    yield JSON.parse(accumulatedText) as CommentResult;
  } catch {
    // 流式末尾已尽量 yield，忽略重复解析失败
  }
}

function parsePartialJson(jsonString: string): unknown | null {
  if (!jsonString) return null;

  let inString = false;
  let escape = false;
  const stack: string[] = [];

  for (let i = 0; i < jsonString.length; i++) {
    const char = jsonString[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (char === '\\') {
      escape = true;
      continue;
    }
    if (char === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (char === '{') stack.push('}');
      else if (char === '[') stack.push(']');
      else if ((char === '}' || char === ']') && stack.length) stack.pop();
    }
  }

  let repaired = jsonString;
  if (inString) repaired += '"';

  repaired = repaired.replace(/,\s*$/, '');
  if (repaired.match(/:\s*$/)) {
    repaired += 'null';
  }

  while (stack.length > 0) {
    repaired += stack.pop();
  }

  try {
    return JSON.parse(repaired);
  } catch {
    return null;
  }
}
