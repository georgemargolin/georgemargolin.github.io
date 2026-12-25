// Keeps a small copy of every photo: photos/<path> -> thumbs/<path>.
// Only triggered for photos/, so writing to thumbs/ cannot loop.
import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';

const s3 = new S3Client();

export const handler = async (event) => {
  for (const record of event.Records) {
    const Bucket = record.s3.bucket.name;
    const Key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
    if (!Key.startsWith('photos/') || !/\.(jpe?g|png|webp|gif|avif)$/i.test(Key)) continue;
    const thumb = Key.replace(/^photos\//, 'thumbs/');

    if (record.eventName.startsWith('ObjectRemoved')) {
      await s3.send(new DeleteObjectCommand({ Bucket, Key: thumb }));
      continue;
    }
    const photo = await s3.send(new GetObjectCommand({ Bucket, Key }));
    const Body = await sharp(await photo.Body.transformToByteArray())
      .rotate()
      .resize(640, 640, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 70 })
      .toBuffer();
    await s3.send(new PutObjectCommand({
      Bucket, Key: thumb, Body, ContentType: 'image/webp', CacheControl: 'public, max-age=31536000',
    }));
  }
};
