import { join } from 'path';
import { mkdir } from 'fs/promises';

const UPLOAD_DIR = join(import.meta.dir, '../../uploads');

export async function saveUploadedFile(
  file: File,
  folder: string
): Promise<{
  url: string;
  filename: string;
  size: number;
  mimeType: string;
}> {
  const dir = join(UPLOAD_DIR, folder);
  await mkdir(dir, { recursive: true });

  const ext = file.name.split('.').pop() || 'jpg';
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const filepath = join(dir, filename);

  const buffer = await file.arrayBuffer();
  await Bun.write(filepath, buffer);

  return {
    url: `/uploads/${folder}/${filename}`,
    filename: file.name,
    size: file.size,
    mimeType: file.type,
  };
}
