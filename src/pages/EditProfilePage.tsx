import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload } from 'lucide-react';
import { normalizeError } from '@/lib/errors';
import { validateImageFile } from '@/lib/validators';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { profileService } from '@/services/profile.service';
import { storageService } from '@/services/storage.service';
import { AppShell } from '@/components/layout/AppShell';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { UserAvatar } from '@/components/ui/UserAvatar';

export function EditProfilePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, profile: liveProfile, isConfigured, refreshProfile } = useAuth();
  const { currentUser: demoUser, updateProfile: updateDemoProfile } = useDemoState();

  const activeProfile = isConfigured ? liveProfile : demoUser;

  const [fullName, setFullName] = useState(activeProfile?.full_name ?? '');
  const [username, setUsername] = useState(activeProfile?.username ?? '');
  const [bio, setBio] = useState(activeProfile?.bio ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(activeProfile?.website_url ?? '');
  const [avatarUrl, setAvatarUrl] = useState(activeProfile?.avatar_url ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [previewAvatar, setPreviewAvatar] = useState(activeProfile?.avatar_url ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleAvatarFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      validateImageFile(file, 'avatar');
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPreviewAvatar(reader.result);
          if (!isConfigured) setAvatarUrl(reader.result);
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
    const cleanUsername = username.trim();
    if (!cleanUsername) {
      setError('Username is required.');
      return;
    }

    if (!isConfigured) {
      updateDemoProfile({
        full_name: fullName.trim() || null,
        username: cleanUsername,
        bio: bio.trim() || null,
        website_url: websiteUrl.trim() || null,
        avatar_url: avatarUrl.trim() || null,
      });
      showToast('Profile updated', 'success');
      navigate(`/profile/${cleanUsername}`);
      return;
    }

    if (!user) return;
    setIsSubmitting(true);
    try {
      let finalAvatarUrl = avatarUrl.trim() || null;
      if (avatarFile) {
        const uploaded = await storageService.uploadAvatarImage(user.id, avatarFile);
        finalAvatarUrl = uploaded.publicUrl;
      }

      await profileService.updateProfile(user.id, {
        username: cleanUsername,
        full_name: fullName.trim() || null,
        bio: bio.trim() || null,
        website_url: websiteUrl.trim() || null,
        avatar_url: finalAvatarUrl,
      });
      await refreshProfile();
      showToast('Profile updated!', 'success');
      navigate(`/profile/${cleanUsername}`);
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-sm font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
          <h1 className="font-display text-2xl font-extrabold text-ink">Edit Profile</h1>
          <p className="mt-1 text-xs text-muted">
            Customize how your profile appears across BILODA.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <UserAvatar
                src={previewAvatar}
                name={fullName}
                username={username}
                sizeClass="h-16 w-16 text-xl"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-pill border border-border bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted">
                <Upload className="h-3.5 w-3.5" />
                Upload Avatar (max 5 MB)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarFile}
                  className="hidden"
                />
              </label>
            </div>

            <Input
              label="Or Avatar Image URL"
              placeholder="https://..."
              value={avatarFile ? '' : avatarUrl}
              onChange={(e) => {
                setAvatarFile(null);
                setAvatarUrl(e.target.value);
                setPreviewAvatar(e.target.value);
              }}
            />

            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <Textarea
              label="Bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
            <Input
              label="Website URL"
              type="url"
              placeholder="https://example.com"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
            />

            {error ? <p className="text-xs font-medium text-accent">{error}</p> : null}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={isSubmitting}>
                Save Profile
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
