import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';
import { whisperConfig, appConfig } from './config';

const execAsync = promisify(exec);

/**
 * Transcribe audio buffer to text using Whisper
 * Supports webm, wav, and other audio formats
 */
export async function transcribe(audioBuffer: Buffer): Promise<string> {
  const tempDir = os.tmpdir();
  const tempId = uuidv4();
  const tempFile = path.join(tempDir, `${tempId}.webm`);

  try {
    // Write audio buffer to temp file
    fs.writeFileSync(tempFile, audioBuffer);

    if (appConfig.isDevelopment) {
      console.log('[STT] Processing audio file:', tempFile);
      console.log('[STT] Using model:', whisperConfig.model);
      console.log('[STT] Language:', whisperConfig.language);
    }

    // Run whisper command
    const command = `whisper "${tempFile}" --model ${whisperConfig.model} --language ${whisperConfig.language} --output_format txt --output_dir "${tempDir}"`;
    await execAsync(command, { timeout: 120000 }); // 2 minute timeout

    // Read transcription result
    const txtPath = path.join(tempDir, `${tempId}.txt`);
    if (fs.existsSync(txtPath)) {
      const text = fs.readFileSync(txtPath, 'utf-8').trim();

      if (appConfig.isDevelopment) {
        console.log('[STT] Transcription result:', text.substring(0, 100));
      }

      return text;
    }

    console.warn('[STT] No transcription file found');
    return '';
  } catch (error) {
    console.error('[STT] Transcription error:', error);
    throw new Error('Failed to transcribe audio');
  } finally {
    // Cleanup all temporary files
    cleanupTempFiles(tempDir, tempId);
  }
}

/**
 * Clean up temporary files created during transcription
 */
function cleanupTempFiles(tempDir: string, tempId: string): void {
  const extensions = ['.webm', '.txt', '.json', '.srt', '.vtt', '.tsv'];

  for (const ext of extensions) {
    const filePath = path.join(tempDir, `${tempId}${ext}`);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

/**
 * Check if Whisper is available on the system
 */
export async function isWhisperAvailable(): Promise<boolean> {
  try {
    await execAsync('which whisper');
    return true;
  } catch {
    return false;
  }
}
