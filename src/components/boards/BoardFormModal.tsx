import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';

interface BoardFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialValues?: {
    title: string;
    description: string;
    is_private: boolean;
  };
  onSubmit: (values: { title: string; description: string; is_private: boolean }) => void;
  mode?: 'create' | 'edit';
}

export function BoardFormModal({
  isOpen,
  onClose,
  initialValues,
  onSubmit,
  mode = 'create',
}: BoardFormModalProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [isPrivate, setIsPrivate] = useState(initialValues?.is_private ?? false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialValues?.title ?? '');
      setDescription(initialValues?.description ?? '');
      setIsPrivate(initialValues?.is_private ?? false);
      setError('');
    }
  }, [isOpen, initialValues]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Board title is required.');
      return;
    }
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      is_private: isPrivate,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'create' ? 'Create Board' : 'Edit Board'}
      subtitle="Organize your saved Pins into focused collections."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Board Name"
          placeholder='e.g. "My Dream Bedroom"'
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError('');
          }}
          error={error}
        />
        <Textarea
          label="Description (optional)"
          placeholder="What is this board about?"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-canvas p-3.5">
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border text-accent focus:ring-accent"
          />
          <div>
            <span className="block text-sm font-semibold text-ink">Keep this board private</span>
            <span className="block text-xs text-muted">
              Only you can see private boards and their saved Pins.
            </span>
          </div>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{mode === 'create' ? 'Create Board' : 'Save Changes'}</Button>
        </div>
      </form>
    </Modal>
  );
}
