import { buildFilterCss, EditorState, FONT_META } from './editorTypes';

function getTargetDimensions(ratio: EditorState['aspectRatio']): { w: number; h: number } {
  switch (ratio) {
    case '1:1':
      return { w: 1080, h: 1080 };
    case '4:5':
      return { w: 1080, h: 1350 };
    case '9:16':
      return { w: 1080, h: 1920 };
    case '4:3':
    default:
      return { w: 1200, h: 900 };
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number,
  zoom: number,
  rotationDeg: number
) {
  ctx.save();
  ctx.translate(cw / 2, ch / 2);
  ctx.rotate((rotationDeg * Math.PI) / 180);

  const rotated = rotationDeg === 90 || rotationDeg === 270;
  const targetW = rotated ? ch : cw;
  const targetH = rotated ? cw : ch;
  const scale = Math.max(targetW / img.width, targetH / img.height) * zoom;
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

/**
 * Flattens photo adjustments, crop/rotate/ratio, background blur,
 * freehand brush strokes, text overlays, and stickers onto a crisp JPEG data URL.
 */
export async function renderEditedPhotoToDataUrl(
  srcUrl: string,
  state: EditorState
): Promise<string> {
  try {
    const img = await loadImage(srcUrl);
    const { w, h } = getTargetDimensions(state.aspectRatio);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return srcUrl;

    const filterCss = buildFilterCss(state);

    // 1. Optional blurred background frame
    if (state.bgBlur > 0) {
      ctx.save();
      ctx.filter = `blur(${Math.round(state.bgBlur * 2.2)}px) brightness(0.78)`;
      drawCover(ctx, img, w, h, 1.15, state.rotation);
      ctx.restore();

      // Draw crisp foreground inset photo
      const pad = Math.round(Math.min(w, h) * 0.06);
      const iw = w - pad * 2;
      const ih = h - pad * 2;
      ctx.save();
      ctx.filter = filterCss;
      ctx.beginPath();
      ctx.roundRect(pad, pad, iw, ih, 32);
      ctx.clip();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((state.rotation * Math.PI) / 180);
      const rotated = state.rotation === 90 || state.rotation === 270;
      const tw = rotated ? ih : iw;
      const th = rotated ? iw : ih;
      const sc = Math.max(tw / img.width, th / img.height) * state.cropZoom;
      ctx.drawImage(img, (-img.width * sc) / 2, (-img.height * sc) / 2, img.width * sc, img.height * sc);
      ctx.restore();
    } else {
      ctx.save();
      ctx.filter = filterCss;
      drawCover(ctx, img, w, h, state.cropZoom, state.rotation);
      ctx.restore();
    }

    // 2. Freehand drawing strokes (normalized 0..1 coordinates)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of state.drawStrokes) {
      if (stroke.points.length < 2) continue;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = (stroke.width / 360) * w;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * w, stroke.points[0].y * h);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * w, stroke.points[i].y * h);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 3. Stickers
    for (const sticker of state.stickers) {
      const fontSize = Math.round(76 * sticker.scale * (w / 1080));
      ctx.save();
      ctx.font = `${fontSize}px system-ui, "Apple Color Emoji", "Segoe UI Emoji"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sticker.emoji, (sticker.xPct / 100) * w, (sticker.yPct / 100) * h);
      ctx.restore();
    }

    // 4. Text overlays (Hindi + English)
    for (const overlay of state.textOverlays) {
      const meta = FONT_META[overlay.font];
      const fontSize = Math.round((overlay.size / 360) * w);
      const x = (overlay.xPct / 100) * w;
      const y = (overlay.yPct / 100) * h;

      ctx.save();
      ctx.font = `${meta.weight} ${fontSize}px ${meta.cssFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const metrics = ctx.measureText(overlay.text);
      if (overlay.bgPill) {
        const px = Math.round(fontSize * 0.48);
        const py = Math.round(fontSize * 0.28);
        const bw = metrics.width + px * 2;
        const bh = fontSize + py * 2;
        ctx.fillStyle = overlay.color === '#0f172a' ? 'rgba(255,255,255,0.88)' : 'rgba(0,0,0,0.62)';
        ctx.beginPath();
        ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, Math.round(fontSize * 0.35));
        ctx.fill();
      } else {
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 12;
      }

      ctx.fillStyle = overlay.color;
      ctx.fillText(overlay.text, x, y);
      ctx.restore();
    }

    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return srcUrl;
  }
}
