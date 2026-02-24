declare module 'gif-encoder-2' {
  class GIFEncoder {
    constructor(width: number, height: number);
    createReadStream(): NodeJS.ReadableStream;
    start(): void;
    finish(): void;
    setRepeat(repeat: number): void;
    setDelay(delayMs: number): void;
    setQuality(quality: number): void;
    addFrame(frame: Uint8ClampedArray | Buffer): void;
  }

  export = GIFEncoder;
}
