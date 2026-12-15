import type { PinWithCreator } from '@/types/pin';
import { PinCard } from '@/components/pins/PinCard';

interface MasonryGridProps {
  pins: PinWithCreator[];
  likedPinIds?: string[];
  savedPinIds?: string[];
  onLikeChange?: (pinId: string, nextLiked: boolean) => void;
  onSavedChange?: () => void;
  onRemovePin?: (pinId: string) => void;
}

export function MasonryGrid({
  pins,
  likedPinIds,
  savedPinIds,
  onLikeChange,
  onSavedChange,
  onRemovePin,
}: MasonryGridProps) {
  return (
    <div className="columns-2 gap-4 sm:columns-3 md:columns-4 lg:columns-5 xl:columns-6">
      {pins.map((pin) => (
        <PinCard
          key={pin.id}
          pin={pin}
          isLiked={likedPinIds ? likedPinIds.includes(pin.id) : undefined}
          isSaved={savedPinIds ? savedPinIds.includes(pin.id) : undefined}
          onLikeChange={onLikeChange}
          onSavedChange={onSavedChange}
          onRemoveFromBoard={onRemovePin ? () => onRemovePin(pin.id) : undefined}
        />
      ))}
    </div>
  );
}
