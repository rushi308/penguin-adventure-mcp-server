import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import GIFEncoder from 'gif-encoder-2';

export type GenerateScoreGifInput = {
  sessionId: string;
  playerName: string;
  score: number;
};

export type GenerateScoreGifResult = {
  filePath: string;
  publicUrl: string;
};

export class ScoreGifService {
  async generate(input: GenerateScoreGifInput): Promise<GenerateScoreGifResult> {
    const width = 480;
    const height = 270;
    const encoder = new GIFEncoder(width, height);

    const outputDir = path.join(process.cwd(), 'public', 'gifs');
    await fs.mkdir(outputDir, { recursive: true });

    const safeName = sanitizeFilePart(input.playerName);
    const fileName = `${safeName}score.gif`;
    const filePath = path.join(outputDir, fileName);

    const writeStream = createWriteStream(filePath);
    const stream = encoder.createReadStream();
    stream.pipe(writeStream);

    encoder.start();
    encoder.setRepeat(0);
    encoder.setDelay(900);
    encoder.setQuality(8);

    const colors = {
      background: [15, 23, 42, 255] as const,
      text: [226, 232, 240, 255] as const,
      accentBlue: [125, 211, 252, 255] as const,
      accentPink: [249, 168, 212, 255] as const,
      accentGreen: [167, 243, 208, 255] as const,
      penguinBody: [30, 41, 59, 255] as const,
      penguinBelly: [148, 163, 184, 255] as const,
      penguinBeak: [251, 146, 60, 255] as const,
    };

    const frames = [
      { accent: colors.accentBlue, message: 'PENGUIN ADVENTURE' },
      { accent: colors.accentPink, message: `SCORE ${input.score}` },
      { accent: colors.accentGreen, message: `GREAT JOB ${input.playerName.toUpperCase()}` },
    ];

    frames.forEach((frame) => {
      const pixels = new Uint8ClampedArray(width * height * 4);
      fillRect(pixels, width, height, 0, 0, width, height, colors.background);
      fillRect(pixels, width, height, 0, 0, width, 18, frame.accent);

      drawText(pixels, width, height, frame.message, 24, 48, 3, colors.text);
      drawText(pixels, width, height, 'YOUR ICY RUN IS COMPLETE!', 24, 98, 2, colors.text);

      drawCircle(pixels, width, height, 375, 170, 52, colors.penguinBelly);
      drawCircle(pixels, width, height, 375, 170, 46, colors.penguinBody);
      drawCircle(pixels, width, height, 357, 160, 10, colors.text);
      drawCircle(pixels, width, height, 393, 160, 10, colors.text);
      drawTriangle(pixels, width, height, 375, 176, 360, 192, 390, 192, colors.penguinBeak);

      encoder.addFrame(pixels);
    });

    encoder.finish();

    await new Promise<void>((resolve, reject) => {
      writeStream.on('finish', () => resolve());
      writeStream.on('error', (error) => reject(error));
    });

    return {
      filePath,
      publicUrl: `/gifs/${fileName}`,
    };
  }
}

const sanitizeFilePart = (value: string): string => {
  const trimmed = value.trim().toLowerCase();
  const normalized = trimmed.replace(/[^a-z0-9]+/g, '');
  return normalized.length > 0 ? normalized : 'player';
};

const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '11110', '10001', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '11110', '10000', '10000', '10000', '11111'],
  F: ['11111', '10000', '11110', '10000', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '10001', '11001', '10101', '10011', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const fillRect = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number,
  rectWidth: number,
  rectHeight: number,
  color: readonly [number, number, number, number],
): void => {
  const [r, g, b, a] = color;
  for (let py = Math.max(0, y); py < Math.min(height, y + rectHeight); py += 1) {
    for (let px = Math.max(0, x); px < Math.min(width, x + rectWidth); px += 1) {
      const index = (py * width + px) * 4;
      pixels[index] = r;
      pixels[index + 1] = g;
      pixels[index + 2] = b;
      pixels[index + 3] = a;
    }
  }
};

const drawCircle = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  color: readonly [number, number, number, number],
): void => {
  const [r, g, b, a] = color;
  for (let y = -radius; y <= radius; y += 1) {
    for (let x = -radius; x <= radius; x += 1) {
      if (x * x + y * y <= radius * radius) {
        const px = cx + x;
        const py = cy + y;
        if (px >= 0 && px < width && py >= 0 && py < height) {
          const index = (py * width + px) * 4;
          pixels[index] = r;
          pixels[index + 1] = g;
          pixels[index + 2] = b;
          pixels[index + 3] = a;
        }
      }
    }
  }
};

const drawTriangle = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  color: readonly [number, number, number, number],
): void => {
  const minX = Math.max(0, Math.min(x1, x2, x3));
  const maxX = Math.min(width, Math.max(x1, x2, x3));
  const minY = Math.max(0, Math.min(y1, y2, y3));
  const maxY = Math.min(height, Math.max(y1, y2, y3));

  const area = (x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1);
  if (area === 0) return;

  for (let y = minY; y < maxY; y += 1) {
    for (let x = minX; x < maxX; x += 1) {
      const w1 = (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1);
      const w2 = (x3 - x2) * (y - y2) - (x - x2) * (y3 - y2);
      const w3 = (x1 - x3) * (y - y3) - (x - x3) * (y1 - y3);
      if ((w1 >= 0 && w2 >= 0 && w3 >= 0) || (w1 <= 0 && w2 <= 0 && w3 <= 0)) {
        const index = (y * width + x) * 4;
        pixels[index] = color[0];
        pixels[index + 1] = color[1];
        pixels[index + 2] = color[2];
        pixels[index + 3] = color[3];
      }
    }
  }
};

const drawText = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  text: string,
  x: number,
  y: number,
  scale: number,
  color: readonly [number, number, number, number],
): void => {
  const chars = text.split('');
  const glyphWidth = 5 * scale;
  const glyphHeight = 7 * scale;
  let offsetX = x;

  chars.forEach((char) => {
    const glyph = FONT[char] ?? FONT[' '];
    glyph.forEach((row, rowIndex) => {
      row.split('').forEach((pixel, colIndex) => {
        if (pixel === '1') {
          fillRect(
            pixels,
            width,
            height,
            offsetX + colIndex * scale,
            y + rowIndex * scale,
            scale,
            scale,
            color,
          );
        }
      });
    });
    offsetX += glyphWidth + scale;
    if (offsetX + glyphWidth > width) {
      offsetX = x;
      y += glyphHeight + scale;
    }
  });
};
