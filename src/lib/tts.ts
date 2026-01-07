import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { ttsConfig, appConfig } from './config';

const execAsync = promisify(exec);

// Ensure audio directory exists at startup
const AUDIO_DIR = path.resolve(ttsConfig.cacheDir);
if (!fs.existsSync(AUDIO_DIR)) {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
}

/**
 * Generate hash for caching audio files
 */
function generateHash(text: string): string {
  return crypto.createHash('md5').update(text).digest('hex');
}

/**
 * Generate audio using macOS 'say' command
 */
async function generateWithSay(text: string, outputPath: string): Promise<void> {
  const escapedText = text.replace(/"/g, '\\"').replace(/\n/g, ' ');
  const aiffPath = outputPath.replace('.wav', '.aiff');

  // Generate AIFF using macOS say
  await execAsync(`say -o "${aiffPath}" "${escapedText}"`);

  // Convert to WAV
  try {
    await execAsync(`ffmpeg -i "${aiffPath}" "${outputPath}" -y 2>/dev/null`);
  } catch {
    // Fallback to afconvert (macOS built-in)
    await execAsync(`afconvert -f WAVE -d LEI16 "${aiffPath}" "${outputPath}"`);
  }

  // Clean up AIFF file
  if (fs.existsSync(aiffPath)) {
    fs.unlinkSync(aiffPath);
  }
}

/**
 * Generate audio using Piper TTS (Linux)
 */
async function generateWithPiper(text: string, outputPath: string): Promise<void> {
  const escapedText = text.replace(/"/g, '\\"').replace(/\n/g, ' ');
  const command = `echo "${escapedText}" | piper --model ${ttsConfig.modelPath} --output_file ${outputPath}`;
  await execAsync(command);
}

/**
 * Generate audio file from text
 * Returns URL path to the audio file, or null if generation fails
 */
export async function generateAudio(text: string): Promise<string | null> {
  const hash = generateHash(text);
  const audioPath = path.join(AUDIO_DIR, `${hash}.wav`);

  // Check cache first
  if (fs.existsSync(audioPath)) {
    if (appConfig.isDevelopment) {
      console.log('[TTS] Using cached audio:', hash);
    }
    return `/audio/${hash}.wav`;
  }

  try {
    const engine = ttsConfig.engine;

    if (engine === 'piper' && ttsConfig.modelPath) {
      // Try piper first (for Linux production)
      try {
        await generateWithPiper(text, audioPath);
      } catch (piperError) {
        console.warn('[TTS] Piper failed, falling back to say:', piperError);
        await generateWithSay(text, audioPath);
      }
    } else {
      // Default: use macOS say command
      await generateWithSay(text, audioPath);
    }

    if (appConfig.isDevelopment) {
      console.log('[TTS] Generated audio:', hash);
    }

    return `/audio/${hash}.wav`;
  } catch (error) {
    console.error('[TTS] Generation error:', error);
    // Return null instead of throwing - TTS is optional
    return null;
  }
}

/**
 * Get cached audio buffer by hash
 */
export function getCachedAudio(hash: string): Buffer | null {
  const audioPath = path.join(AUDIO_DIR, `${hash}.wav`);
  if (fs.existsSync(audioPath)) {
    return fs.readFileSync(audioPath);
  }
  return null;
}

/**
 * Get hash from text (useful for cache lookup)
 */
export function getHashFromText(text: string): string {
  return generateHash(text);
}

/**
 * Delete audio file by URL path
 */
export function deleteAudio(audioUrl: string): boolean {
  try {
    // Extract filename from URL (e.g., "/audio/abc123.wav" -> "abc123.wav")
    const filename = audioUrl.split('/').pop();
    if (!filename) return false;

    const audioPath = path.join(AUDIO_DIR, filename);
    if (fs.existsSync(audioPath)) {
      fs.unlinkSync(audioPath);
      if (appConfig.isDevelopment) {
        console.log('[TTS] Deleted audio:', filename);
      }
      return true;
    }
    return false;
  } catch (error) {
    console.error('[TTS] Delete error:', error);
    return false;
  }
}

/**
 * Cleanup all audio files for a conversation
 */
export function cleanupConversationAudio(audioPaths: (string | null)[]): number {
  let deletedCount = 0;
  for (const audioUrl of audioPaths) {
    if (audioUrl && deleteAudio(audioUrl)) {
      deletedCount++;
    }
  }
  if (appConfig.isDevelopment) {
    console.log(`[TTS] Cleaned up ${deletedCount} audio files`);
  }
  return deletedCount;
}

