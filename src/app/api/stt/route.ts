import { NextRequest, NextResponse } from 'next/server';
import { transcribe } from '@/lib/stt';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get('audio') as File | null;

    if (!audioFile) {
      return NextResponse.json({ error: 'Audio file required' }, { status: 400 });
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);

    const text = await transcribe(audioBuffer);

    return NextResponse.json({ text });
  } catch (error) {
    console.error('STT error:', error);
    return NextResponse.json({ error: 'Transcription failed' }, { status: 500 });
  }
}
