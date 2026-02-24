declare module 'gifencoder' {
  class GIFEncoder {
    constructor(width: number, height: number);
    createReadStream(): NodeJS.ReadableStream;
    start(): void;
    finish(): void;
    setRepeat(repeat: number): void;
    setDelay(delayMs: number): void;
    setQuality(quality: number): void;
    addFrame(context: CanvasRenderingContext2D): void;
  }

  export = GIFEncoder;
}
