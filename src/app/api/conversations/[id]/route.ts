import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { cleanupConversationAudio } from '@/lib/tts';

// GET - Get conversation with messages
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  });

  if (!conversation) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json(conversation);
}

// DELETE - Delete conversation and cleanup audio files
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Get conversation with messages to find audio files
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: { messages: { select: { audioPath: true } } },
  });

  if (!conversation) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Cleanup audio files before deleting conversation
  const audioPaths = conversation.messages.map(m => m.audioPath);
  cleanupConversationAudio(audioPaths);

  // Delete conversation (messages will cascade)
  await prisma.conversation.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
