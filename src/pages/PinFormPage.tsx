import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { UploadCloud, ArrowLeft } from 'lucide-react';
import { PIN_CATEGORIES, ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { validateImageFile } from '@/lib/validators';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { pinService } from '@/services/pin.service';
import { boardService } from '@/services/board.service';
import { storageService } from '@/services/storage.service';
import type { BoardWithPreview } from '@/types/board';
import { AppShell } from '@/components/layout/AppShell';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';

export function PinFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, isConfigured } = useAuth();
  const { pins: demoPins, boards: demoBoards, createPin: createDemoPin, updatePin: updateDemoPin } =
    useDemoState();

  const existingDemoPin =
    !isConfigured && mode === 'edit' ? demoPins.find((p) => p.id === id) : undefined;

  const [liveBoards, setLiveBoards] = useState<BoardWithPreview[]>([]);
  const [title, setTitle] = useState(existingDemoPin?.title ?? '');
  const [description, setDescription] = useState(existingDemoPin?.description ?? '');
  const [category, setCategory] = useState(existingDemoPin?.category ?? PIN_CATEGORIES[0]);
  const [tagsText, setTagsText] = useState(existingDemoPin?.tags.join(', ') ?? '');
  const [destinationUrl, setDestinationUrl] = useState(existingDemoPin?.destination_url ?? '');
  const [imageUrl, setImageUrl] = useState(existingDemoPin?.image_url ?? '');
  const [imagePath, setImagePath] = useState<string | null>(existingDemoPin?.image_path ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(existingDemoPin?.image_url ?? '');
  const [selectedBoardId, setSelectedBoardId] = useState('');
  const [isPrivate, setIsPrivate] = useState(existingDemoPin?.is_private ?? false);
  const [isLoadingInitial, setIsLoadingInitial] = useState(
    Boolean(isConfigured && mode === 'edit'),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isConfigured || !user) return;
    boardService
      .listUserBoards(user.id, true)
      .then((rows) => {
        setLiveBoards(rows);
      })
      .catch(() => {});
  }, [isConfigured, user]);

  useEffect(() => {
    if (!isConfigured || mode !== 'edit' || !id) return;
    let active = true;
    setIsLoadingInitial(true);
    pinService
      .getById(id)
      .then((pin) => {
        if (!active || !pin) return;
        if (user && pin.user_id !== user.id) {
          showToast('You can only edit your own Pins.', 'error');
          navigate(`/pin/${pin.id}`);
          return;
        }
        setTitle(pin.title);
        setDescription(pin.description ?? '');
        setCategory(pin.category);
        setTagsText(pin.tags.join(', '));
        setDestinationUrl(pin.destination_url ?? '');
        setImageUrl(pin.image_url);
        setPreviewUrl(pin.image_url);
        setImagePath(pin.image_path);
        setIsPrivate(pin.is_private);
      })
      .catch((err) => {
        if (active) setError(normalizeError(err).message);
      })
      .finally(() => {
        if (active) setIsLoadingInitial(false);
      });
    return () => {
      active = false;
    };
  }, [isConfigured, mode, id, user, navigate, showToast]);

  const boards = isConfigured ? liveBoards : demoBoards;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      validateImageFile(file, 'pin');
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPreviewUrl(reader.result);
          if (!isConfigured) {
            setImageUrl(reader.result);
          }
          setError('');
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError(normalizeError(err).message);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Pin title is required.');
      return;
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    if (!isConfigured) {
      if (!imageUrl.trim()) {
        setError('Please upload an image or provide a valid image URL.');
        return;
      }
      if (mode === 'edit' && existingDemoPin) {
        updateDemoPin(existingDemoPin.id, {
          title: title.trim(),
          description: description.trim(),
          category,
          tags,
          destination_url: destinationUrl.trim() || null,
          image_url: imageUrl.trim(),
          is_private: isPrivate,
        });
        showToast('Pin updated', 'success');
        navigate(`/pin/${existingDemoPin.id}`);
        return;
      }
      const created = createDemoPin({
        title: title.trim(),
        description: description.trim(),
        category,
        tags,
        destination_url: destinationUrl.trim() || null,
        image_url: imageUrl.trim(),
        is_private: isPrivate,
        boardId: selectedBoardId || undefined,
      });
      showToast('Pin created in local preview state', 'success');
      navigate(`/pin/${created.id}`);
      return;
    }

    if (!user) {
      setError('You must be logged in to publish Pins.');
      return;
    }

    if (!selectedFile && !imageUrl.trim()) {
      setError('Please upload an image file or paste an image URL.');
      return;
    }

    setIsSubmitting(true);
    try {
      const targetBoard = boards.find((b) => b.id === selectedBoardId);
      const effectivePrivate = isPrivate || Boolean(targetBoard?.is_private);

      let finalImageUrl = imageUrl.trim();
      let finalImagePath = imagePath;

      if (selectedFile) {
        const uploaded = await storageService.uploadPinImage(
          user.id,
          selectedFile,
          effectivePrivate,
        );
        finalImageUrl = uploaded.publicUrl;
        finalImagePath = uploaded.path;
      } else if (effectivePrivate && finalImagePath) {
        finalImageUrl = `private://${finalImagePath}`;
      }

      if (mode === 'edit' && id) {
        const updated = await pinService.updatePin(id, user.id, {
          title: title.trim(),
          description: description.trim() || null,
          category,
          tags,
          destination_url: destinationUrl.trim() || null,
          image_url: finalImageUrl,
          image_path: finalImagePath,
          is_private: effectivePrivate,
        });
        showToast('Pin updated', 'success');
        navigate(`/pin/${updated.id}`);
        return;
      }

      const created = await pinService.createPin(user.id, {
        title: title.trim(),
        description: description.trim() || null,
        category,
        tags,
        destination_url: destinationUrl.trim() || null,
        image_url: finalImageUrl,
        image_path: finalImagePath,
        is_private: effectivePrivate,
      });

      if (selectedBoardId) {
        await boardService.addPinToBoard(selectedBoardId, created.id, user.id);
      }

      showToast('Pin published!', 'success');
      navigate(`/pin/${created.id}`);
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingInitial) {
    return (
      <AppShell>
        <div className="mx-auto max-w-4xl">
          <div className="h-[460px] rounded-3xl skeleton-shimmer" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-sm font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
          <div className="border-b border-border pb-4">
            <h1 className="font-display text-2xl font-extrabold text-ink">
              {mode === 'edit' ? 'Edit Pin' : 'Create Pin'}
            </h1>
            <p className="mt-1 text-xs text-muted">
              {isConfigured
                ? 'Uploaded images are stored securely in Supabase Storage (pins / private-pins).'
                : 'Upload an image or paste an image URL.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-8 md:grid-cols-12">
            {/* Image Upload / Preview */}
            <div className="space-y-3 md:col-span-5">
              <label className="flex min-h-[320px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-canvas p-4 text-center transition-colors hover:border-ink/40">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Pin preview"
                    className="max-h-[360px] w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="space-y-2">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-ink-secondary">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-ink">Choose a file to upload</p>
                    <p className="text-xs text-muted">PNG, JPG, WEBP, or GIF up to 10 MB</p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <Input
                label="Or paste image URL"
                placeholder="https://images.unsplash.com/..."
                value={selectedFile ? '' : imageUrl}
                onChange={(e) => {
                  setSelectedFile(null);
                  setImageUrl(e.target.value);
                  setPreviewUrl(e.target.value);
                }}
              />
            </div>

            {/* Metadata Form */}
            <div className="space-y-4 md:col-span-7">
              <Input
                label="Title"
                placeholder="Add a descriptive title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <Textarea
                label="Description"
                placeholder="Tell everyone what your Pin is about..."
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {PIN_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>

                {mode === 'create' ? (
                  <Select
                    label="Save to Board"
                    value={selectedBoardId}
                    onChange={(e) => setSelectedBoardId(e.target.value)}
                  >
                    <option value="">None</option>
                    {boards.map((board) => (
                      <option key={board.id} value={board.id}>
                        {board.title} {board.is_private ? '(Private)' : ''}
                      </option>
                    ))}
                  </Select>
                ) : null}
              </div>

              <Input
                label="Tags (comma-separated)"
                placeholder="japandi, oak, bedroom, minimalist"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />

              <Input
                label="Destination URL (optional)"
                type="url"
                placeholder="https://example.com/article"
                value={destinationUrl}
                onChange={(e) => setDestinationUrl(e.target.value)}
              />

              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="h-4 w-4 rounded border-border text-accent focus:ring-accent"
                />
                <span>Keep this Pin private (uses private storage &amp; hidden from public feeds)</span>
              </label>

              {error ? <p className="text-xs font-medium text-accent">{error}</p> : null}

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" onClick={() => navigate(ROUTES.HOME)}>
                  Cancel
                </Button>
                <Button type="submit" size="lg" isLoading={isSubmitting}>
                  {mode === 'edit' ? 'Save Changes' : 'Publish Pin'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
