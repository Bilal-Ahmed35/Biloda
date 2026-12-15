import type { Board } from '@/types/database';

export interface BoardWithPreview extends Board {
  pin_count: number;
  preview_images: string[];
  pin_ids: string[];
}
