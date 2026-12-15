import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import type { BoardWithPreview } from '@/types/board';

export function BoardCard({ board }: { board: BoardWithPreview }) {
  const [img1, img2, img3] = board.preview_images;

  return (
    <Link to={`/boards/${board.id}`} className="group block">
      {/* Pinterest-style 3-tile collage cover */}
      <div className="grid h-48 grid-cols-3 gap-0.5 overflow-hidden rounded-2xl border border-border bg-surface-muted shadow-card transition-shadow duration-200 group-hover:shadow-card-hover">
        <div className="col-span-2 h-full bg-surface-muted">
          {img1 ? (
            <img
              src={img1}
              alt={board.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted">
              No Pins yet
            </div>
          )}
        </div>
        <div className="col-span-1 grid grid-rows-2 gap-0.5">
          <div className="bg-surface-muted">
            {img2 ? (
              <img src={img2} alt="" className="h-full w-full object-cover" />
            ) : null}
          </div>
          <div className="bg-surface-muted">
            {img3 ? (
              <img src={img3} alt="" className="h-full w-full object-cover" />
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-2.5 px-1">
        <div className="flex items-center gap-1.5">
          <h3 className="truncate font-display text-base font-bold text-ink group-hover:underline">
            {board.title}
          </h3>
          {board.is_private ? (
            <Lock className="h-3.5 w-3.5 shrink-0 text-muted" aria-label="Private board" />
          ) : null}
        </div>
        <p className="mt-0.5 text-xs text-muted">
          {board.pin_count} {board.pin_count === 1 ? 'Pin' : 'Pins'}
          {board.is_private ? ' · Private' : ''}
        </p>
      </div>
    </Link>
  );
}
