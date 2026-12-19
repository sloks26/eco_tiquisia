import fs from 'fs';

const readFileHeader = (filePath: string, length = 12): Buffer => {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(length);
    const bytesRead = fs.readSync(fd, buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    fs.closeSync(fd);
  }
};

export type DetectedImageFormat = 'jpeg' | 'png' | 'gif' | 'webp';

export const detectImageFormat = (filePath: string): DetectedImageFormat | null => {
  try {
    const header = readFileHeader(filePath, 12);
    if (header.length < 4) return null;

    // JPEG: FF D8 FF
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
      return 'jpeg';
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      header.length >= 8 &&
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47 &&
      header[4] === 0x0d &&
      header[5] === 0x0a &&
      header[6] === 0x1a &&
      header[7] === 0x0a
    ) {
      return 'png';
    }

    // GIF: GIF87a / GIF89a
    if (header.length >= 6) {
      const ascii6 = header.subarray(0, 6).toString('ascii');
      if (ascii6 === 'GIF87a' || ascii6 === 'GIF89a') {
        return 'gif';
      }
    }

    // WebP: RIFF....WEBP
    if (
      header.length >= 12 &&
      header.subarray(0, 4).toString('ascii') === 'RIFF' &&
      header.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'webp';
    }

    return null;
  } catch {
    return null;
  }
};

export const safeUnlink = (filePath?: string): void => {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore cleanup errors
  }
};

export const validateUploadedImageFiles = (files: Express.Multer.File[]): boolean => {
  for (const file of files) {
    if (!detectImageFormat(file.path)) {
      files.forEach((f) => safeUnlink(f.path));
      return false;
    }
  }
  return true;
};
