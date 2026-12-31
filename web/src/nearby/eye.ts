import { decodeQR } from "qr/decode.js";
import { element } from "../dom.ts";

const GLANCE_MILLISECONDS = 160;
const SHARPEST_SIDE = 640;
const WANTED = { audio: false, video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } };

export class Eye {
  readonly view = element("video", "eye");
  private readonly stream: MediaStream;
  private readonly paper = new OffscreenCanvas(SHARPEST_SIDE, SHARPEST_SIDE);
  private readonly pen = this.paper.getContext("2d", { willReadFrequently: true });
  private glances = 0;

  private constructor(stream: MediaStream) {
    this.stream = stream;
    this.view.muted = true;
    this.view.playsInline = true;
    this.view.srcObject = stream;
  }

  static async open(): Promise<Eye> {
    const eye = new Eye(await navigator.mediaDevices.getUserMedia(WANTED));
    await eye.view.play();
    return eye;
  }

  watch(notice: (text: string) => void): void {
    this.glances = window.setInterval(() => {
      const text = this.read();
      if (text !== null) notice(text);
    }, GLANCE_MILLISECONDS);
  }

  close(): void {
    clearInterval(this.glances);
    for (const track of this.stream.getTracks()) track.stop();
    this.view.remove();
  }

  private read(): string | null {
    const { videoWidth, videoHeight } = this.view;
    const reach = Math.min(videoWidth, videoHeight);
    if (reach === 0 || !this.pen) return null;
    const side = Math.min(reach, SHARPEST_SIDE);
    const corner = [(videoWidth - reach) / 2, (videoHeight - reach) / 2] as const;
    this.pen.drawImage(this.view, ...corner, reach, reach, 0, 0, side, side);
    try {
      return decodeQR(this.pen.getImageData(0, 0, side, side));
    } catch {
      return null;
    }
  }
}
