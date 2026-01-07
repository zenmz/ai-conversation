import { openRouterConfig, appConfig } from './config';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

/**
 * Generate AI response using OpenRouter API
 * Supports conversation history with system prompts
 */
export async function generateResponse(messages: ChatMessage[], systemPrompt?: string): Promise<string> {
  const allMessages: ChatMessage[] = [];

  if (systemPrompt) {
    allMessages.push({ role: 'system', content: systemPrompt });
  }
  allMessages.push(...messages);

  // Debug logging
  if (appConfig.isDevelopment) {
    console.log('[AI Service] Model:', openRouterConfig.model);
    console.log('[AI Service] API Key present:', !!openRouterConfig.apiKey && openRouterConfig.apiKey.length > 10);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

  try {
    const response = await fetch(`${openRouterConfig.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openRouterConfig.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': appConfig.url,
        'X-Title': 'AI Conversation Practice',
      },
      body: JSON.stringify({
        model: openRouterConfig.model,
        messages: allMessages,
        max_tokens: 500,
        temperature: 0.7,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.text();
      console.error('[AI Service] API error:', response.status, errorData);
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof Error && error.name === 'AbortError') {
      console.error('[AI Service] Request timeout');
      throw new Error('AI request timed out. Please try again.');
    }

    console.error('[AI Service] Error:', error);
    throw error;
  }
}

/**
 * Chat function that takes existing messages and generates a response
 */
export async function chat(messages: ChatMessage[], systemPrompt?: string): Promise<string> {
  return generateResponse(messages, systemPrompt);
}

/**
 * Check if AI service is available (API key configured)
 */
export function isAvailable(): boolean {
  return !!openRouterConfig.apiKey && openRouterConfig.apiKey.length > 0 && openRouterConfig.apiKey !== 'your-openrouter-api-key';
}
