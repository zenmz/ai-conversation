import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { generateResponse } from '@/lib/ai';
import { generateAudio } from '@/lib/tts';

// GET - List all conversations
export async function GET() {
  const conversations = await prisma.conversation.findMany({
    orderBy: { updatedAt: 'desc' },
    include: { messages: { take: 1, orderBy: { createdAt: 'desc' } } },
  });
  return NextResponse.json(conversations);
}

// POST - Create new conversation
export async function POST() {
  const systemPrompt = `You are a friendly English conversation partner. Help the user practice speaking English naturally. Keep responses concise (2-3 sentences). Be encouraging and correct mistakes gently.`;
  
  // Generate initial greeting
  const greeting = await generateResponse(
    [{ role: 'user', content: 'Start a friendly conversation with me to help me practice English.' }],
    systemPrompt
  );

  // Generate audio
  const audioPath = await generateAudio(greeting);

  // Create conversation with initial message
  const conversation = await prisma.conversation.create({
    data: {
      title: 'New Conversation',
      messages: {
        create: {
          role: 'assistant',
          content: greeting,
          audioPath,
        },
      },
    },
    include: { messages: true },
  });

  return NextResponse.json(conversation, { status: 201 });
}
