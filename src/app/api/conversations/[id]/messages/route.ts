import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { generateResponse } from '@/lib/ai';
import { generateAudio } from '@/lib/tts';

const SYSTEM_PROMPT = `You are a friendly English conversation partner. Help the user practice speaking English naturally. Keep responses concise (2-3 sentences). Be encouraging and correct mistakes gently.`;

// POST - Send message and get AI response
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { message } = await request.json();

  if (!message?.trim()) {
    return NextResponse.json({ error: 'Message required' }, { status: 400 });
  }

  // Get conversation with history
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  });

  if (!conversation) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Save user message
  await prisma.message.create({
    data: { conversationId: id, role: 'user', content: message },
  });

  // Build chat history
  const history = conversation.messages.map((m: { role: string; content: string }) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));
  history.push({ role: 'user', content: message });

  // Generate AI response
  const aiResponse = await generateResponse(history, SYSTEM_PROMPT);
  const audioPath = await generateAudio(aiResponse);

  // Save AI message
  const aiMessage = await prisma.message.create({
    data: { conversationId: id, role: 'assistant', content: aiResponse, audioPath },
  });

  // Update conversation title if first exchange
  if (conversation.messages.length <= 1) {
    const title = message.slice(0, 50) + (message.length > 50 ? '...' : '');
    await prisma.conversation.update({ where: { id }, data: { title } });
  }

  return NextResponse.json({
    message: aiResponse,
    audioUrl: audioPath,
    id: aiMessage.id,
  });
}
