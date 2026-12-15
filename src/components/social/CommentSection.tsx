import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2 } from 'lucide-react';
import type { PinComment } from '@/types/pin';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { socialService } from '@/services/social.service';
import { UserAvatar } from '@/components/ui/UserAvatar';

export function CommentSection({ pinId }: { pinId: string }) {
  const { user, profile, isConfigured } = useAuth();
  const {
    comments: demoComments,
    currentUser: demoUser,
    addComment: addDemoComment,
    deleteComment: deleteDemoComment,
  } = useDemoState();
  const { showToast } = useToast();

  const [liveComments, setLiveComments] = useState<PinComment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isConfigured) return;
    let active = true;
    setIsLoading(true);
    socialService
      .listComments(pinId)
      .then((rows) => {
        if (active) setLiveComments(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pinId, isConfigured]);

  const pinComments = isConfigured
    ? liveComments
    : demoComments.filter((c) => c.pin_id === pinId);

  const activeUserId = isConfigured ? user?.id : demoUser.id;
  const activeAvatar = isConfigured ? profile?.avatar_url : demoUser.avatar_url;
  const activeUsername = isConfigured
    ? (profile?.username ?? user?.email ?? 'you')
    : demoUser.username;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;

    if (!isConfigured) {
      addDemoComment(pinId, text);
      setText('');
      showToast('Comment posted', 'success');
      return;
    }

    if (!user) {
      showToast('Please log in to comment.', 'info');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await socialService.addComment(user.id, pinId, text);
      setLiveComments((prev) => [created, ...prev]);
      setText('');
      showToast('Comment posted', 'success');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!isConfigured) {
      deleteDemoComment(commentId);
      showToast('Comment deleted', 'info');
      return;
    }
    if (!user) return;
    try {
      await socialService.deleteComment(commentId, user.id);
      setLiveComments((prev) => prev.filter((c) => c.id !== commentId));
      showToast('Comment deleted', 'info');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  return (
    <div className="border-t border-border pt-5">
      <h3 className="font-display text-sm font-bold text-ink">
        Comments ({pinComments.length})
      </h3>

      <div className="mt-3 max-h-60 space-y-3 overflow-y-auto pr-1">
        {isLoading ? (
          <p className="text-xs text-muted">Loading comments...</p>
        ) : pinComments.length === 0 ? (
          <p className="text-xs text-muted">No comments yet. Start the conversation below.</p>
        ) : (
          pinComments.map((comment) => (
            <div key={comment.id} className="flex items-start gap-2.5">
              <Link to={`/profile/${comment.author.username}`}>
                <UserAvatar
                  src={comment.author.avatar_url}
                  name={comment.author.full_name}
                  username={comment.author.username}
                  sizeClass="h-7 w-7 text-[11px]"
                />
              </Link>
              <div className="min-w-0 flex-1 rounded-2xl bg-surface-muted px-3.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/profile/${comment.author.username}`}
                    className="text-xs font-bold text-ink hover:underline"
                  >
                    {comment.author.full_name ?? comment.author.username}
                  </Link>
                  {comment.user_id === activeUserId ? (
                    <button
                      type="button"
                      onClick={() => void handleDelete(comment.id)}
                      aria-label="Delete comment"
                      className="text-muted hover:text-accent"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs text-ink-secondary">{comment.content}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {isConfigured && !user ? (
        <p className="mt-4 text-xs text-muted">
          <Link to={ROUTES.LOGIN} className="font-bold text-accent hover:underline">
            Log in
          </Link>{' '}
          to join the conversation.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
          <UserAvatar
            src={activeAvatar}
            username={activeUsername}
            sizeClass="h-8 w-8 text-xs"
          />
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a comment..."
            className="h-10 flex-1 rounded-pill border border-border bg-surface px-4 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none"
          />
          <button
            type="submit"
            disabled={!text.trim() || isSubmitting}
            aria-label="Post comment"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
