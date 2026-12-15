import { AppError } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { validateImageFile } from '@/lib/validators';

export type StorageBucket = 'pins' | 'private-pins' | 'avatars';

export interface UploadedImageResult {
  bucket: StorageBucket;
  path: string;
  /** Permanent URL for public buckets, or `private://<path>` marker for private-pins (never an expiring signed URL). */
  publicUrl: string;
  /** Freshly generated display URL (equals publicUrl for public buckets, signed URL for private-pins). */
  displayUrl: string;
}

export const PRIVATE_IMAGE_PREFIX = 'private://';

export const storageService = {
  async uploadPinImage(
    userId: string,
    file: File,
    isPrivate = false,
  ): Promise<UploadedImageResult> {
    validateImageFile(file, 'pin');
    const bucket: StorageBucket = isPrivate ? 'private-pins' : 'pins';
    return this.uploadToBucket(bucket, userId, file, !isPrivate);
  },

  async uploadAvatarImage(userId: string, file: File): Promise<UploadedImageResult> {
    validateImageFile(file, 'avatar');
    return this.uploadToBucket('avatars', userId, file, true);
  },

  async uploadToBucket(
    bucket: StorageBucket,
    userId: string,
    file: File,
    isPublic: boolean,
  ): Promise<UploadedImageResult> {
    if (!userId) {
      throw new AppError('Authentication required to upload files.', 'AUTH_ERROR', 401);
    }

    const client = getSupabaseClient();
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const objectPath = `${userId}/${safeName}`;

    const { error } = await client.storage.from(bucket).upload(objectPath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }

    if (isPublic) {
      const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
      return {
        bucket,
        path: objectPath,
        publicUrl: data.publicUrl,
        displayUrl: data.publicUrl,
      };
    }

    const signedUrl = await this.getSignedPinUrl(objectPath);
    return {
      bucket,
      path: objectPath,
      publicUrl: `${PRIVATE_IMAGE_PREFIX}${objectPath}`,
      displayUrl: signedUrl,
    };
  },

  async getSignedPinUrl(path: string, expiresInSeconds = 3600): Promise<string> {
    const client = getSupabaseClient();
    const { data, error } = await client.storage
      .from('private-pins')
      .createSignedUrl(path, expiresInSeconds);

    if (error || !data) {
      throw new AppError(
        error?.message ?? 'Unable to generate signed URL for private Pin.',
        'FORBIDDEN',
        403,
      );
    }
    return data.signedUrl;
  },

  async resolvePinImageUrl(imageUrl: string, imagePath: string | null, isPrivate: boolean): Promise<string> {
    if ((isPrivate || imageUrl.startsWith(PRIVATE_IMAGE_PREFIX)) && imagePath) {
      try {
        return await this.getSignedPinUrl(imagePath);
      } catch {
        return imageUrl;
      }
    }
    return imageUrl;
  },

  async deleteImage(bucket: StorageBucket, path: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client.storage.from(bucket).remove([path]);
    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
  },
};
