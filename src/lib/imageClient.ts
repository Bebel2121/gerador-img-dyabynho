'use client';

// Redimensiona/comprime uma imagem no browser (canvas) até que o PNG resultante
// como data URI fique dentro do limite de bytes, evitando payloads grandes
// para o backend/gateway de edição de imagem.

export async function fileToCompressedPngDataUri(file: File, maxBytes = 1_000_000): Promise<string> {
  const bitmap = await createImageBitmap(file);

  let { width, height } = bitmap;
  const maxDimension = 1536;
  if (width > maxDimension || height > maxDimension) {
    const scale = maxDimension / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  let dataUri = drawToDataUri(bitmap, width, height);

  // Reduz progressivamente a resolução até caber no limite de bytes.
  let attempts = 0;
  while (dataUri.length > maxBytes * 1.37 && attempts < 6) {
    width = Math.round(width * 0.8);
    height = Math.round(height * 0.8);
    dataUri = drawToDataUri(bitmap, width, height);
    attempts++;
  }

  return dataUri;
}

function drawToDataUri(bitmap: ImageBitmap, width: number, height: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível processar a imagem neste navegador.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  return canvas.toDataURL('image/png');
}
