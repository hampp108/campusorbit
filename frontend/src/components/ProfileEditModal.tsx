import React, { useEffect, useRef, useState } from 'react';
import { Camera, RotateCcw, Trash2, Upload, ZoomIn } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PrimaryButton, SecondaryButton } from './Button';
import { Modal } from './Modal';
import { StudentAvatar } from './StudentAvatar';
import { FormInput } from './UiPrimitives';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

const DEPARTMENTS = [
  'Computer Science',
  'Electronics & Communication',
  'Information Science',
  'Electrical Engineering',
  'Mechanical Engineering',
];

const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

export const ProfileEditModal: React.FC = () => {
  const {
    user,
    profileModalOpen,
    setProfileModalOpen,
    updateProfile,
    uploadProfilePhoto,
    removeProfilePhoto,
    addToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email || '');
  const [department, setDepartment] = useState(user.department);
  const [semester, setSemester] = useState(user.semester);
  const [threshold, setThreshold] = useState(user.attendanceThreshold);

  const [rawImageSrc, setRawImageSrc] = useState<string | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [photoError, setPhotoError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profileModalOpen) return;
    setName(user.name);
    setEmail(user.email || '');
    setDepartment(user.department);
    setSemester(user.semester);
    setThreshold(user.attendanceThreshold);
    setRawImageSrc(null);
    setPhotoRemoved(false);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setPhotoError('');
  }, [profileModalOpen, user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      setPhotoError('Unsupported file type. Please choose a PNG, JPG, or WEBP image.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setPhotoError(
        `File is too large (${(file.size / (1024 * 1024)).toFixed(2)} MB). Maximum allowed size is 2 MB.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawImageSrc(reader.result);
        setPhotoRemoved(false);
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
      }
    };
    reader.onerror = () => {
      setPhotoError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const renderCroppedDataUrl = (src: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }

        const baseScale = Math.max(size / img.width, size / img.height);
        const finalScale = baseScale * zoom;
        const drawW = img.width * finalScale;
        const drawH = img.height * finalScale;
        const dx = (size - drawW) / 2 + (offsetX / 100) * (size * 0.45);
        const dy = (size - drawH) / 2 + (offsetY / 100) * (size * 0.45);

        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, dx, dy, drawW, drawH);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.onerror = () => reject(new Error('Failed to load selected image for preview.'));
      img.src = src;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast({ type: 'error', title: 'Name is required' });
      return;
    }

    setSaving(true);
    try {
      if (rawImageSrc) {
        const cropped = await renderCroppedDataUrl(rawImageSrc);
        await uploadProfilePhoto(cropped);
      } else if (photoRemoved && user.avatarUrl) {
        await removeProfilePhoto();
      }

      await updateProfile({
        name: name.trim(),
        email: email.trim(),
        department,
        semester,
        attendanceThreshold: threshold,
      });

      setProfileModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save profile changes.';
      setPhotoError(msg);
      addToast({
        type: 'error',
        title: 'Save failed',
        description: msg,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePhotoClick = () => {
    setRawImageSrc(null);
    setPhotoRemoved(true);
    setPhotoError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const hasVisiblePhoto = Boolean(rawImageSrc || (!photoRemoved && user.avatarUrl));

  return (
    <Modal
      open={profileModalOpen}
      onClose={() => setProfileModalOpen(false)}
      title="Edit Student Profile & Photo"
      description={`Manage photo and academic details for ${user.name} (USN: ${user.usn}).`}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSave} className="space-y-5">
        {/* Photo Upload & Circular Crop Preview */}
        <div className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            {/* Circular Preview */}
            <div className="relative w-28 h-28 rounded-full overflow-hidden border-2 border-[#FF8A00]/65 bg-[#15181D] shrink-0 shadow-md flex items-center justify-center">
              {rawImageSrc ? (
                <img
                  src={rawImageSrc}
                  alt="New profile preview"
                  className="w-full h-full object-cover pointer-events-none select-none"
                  style={{
                    transform: `scale(${zoom}) translate(${offsetX * 0.45}%, ${offsetY * 0.45}%)`,
                    transformOrigin: 'center center',
                  }}
                />
              ) : photoRemoved ? (
                <StudentAvatar
                  name={name || user.name}
                  avatarUrl=""
                  sizeClass="w-28 h-28"
                  textSizeClass="text-2xl"
                />
              ) : (
                <StudentAvatar
                  name={name || user.name}
                  avatarUrl={user.avatarUrl}
                  sizeClass="w-28 h-28"
                  textSizeClass="text-2xl"
                />
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Choose new profile photo"
                className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#FF8A00] text-white flex items-center justify-center shadow-md hover:bg-[#FF6A2A] transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
              <div>
                <p className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0]">
                  Profile Photo
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  PNG, JPG, or WEBP up to 2 MB. Updates sidebar, header, profile, and chat immediately.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <SecondaryButton
                  type="button"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{rawImageSrc ? 'Choose Another' : 'Upload Photo'}</span>
                </SecondaryButton>

                {hasVisiblePhoto && (
                  <button
                    type="button"
                    onClick={handleRemovePhotoClick}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#D94343] border border-[#E94F4F]/30 hover:bg-[#E94F4F]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove photo</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Simple Zoom / Position Crop Controls when new image is loaded */}
          {rawImageSrc && (
            <div className="mt-4 pt-4 border-t border-[#E6E2D8] dark:border-[#242933] space-y-3">
              <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#171717] dark:text-[#F8F6F0]">
                  <ZoomIn className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
                  <span>Adjust Circular Crop</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setOffsetX(0);
                    setOffsetY(0);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[#FF8A00] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  <span className="block mb-1">Zoom ({zoom.toFixed(1)}x)</span>
                  <input
                    type="range"
                    min={1}
                    max={2.4}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-[#FF8A00]"
                  />
                </label>
                <label className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  <span className="block mb-1">Horizontal</span>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    step={2}
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="w-full accent-[#FF8A00]"
                  />
                </label>
                <label className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  <span className="block mb-1">Vertical</span>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    step={2}
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="w-full accent-[#FF8A00]"
                  />
                </label>
              </div>
            </div>
          )}

          {photoError && (
            <p role="alert" className="mt-3 text-xs font-medium text-[#D94343] dark:text-[#F87171]">
              {photoError}
            </p>
          )}
        </div>

        {/* Profile Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <FormInput
            label="College Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[#171717] dark:text-[#F8F6F0]">
              Branch / Department
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#111318] text-[#171717] dark:text-[#F8F6F0] focus:border-[#FF8A00] focus:outline-none"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[#171717] dark:text-[#F8F6F0]">
              Semester
            </label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#111318] text-[#171717] dark:text-[#F8F6F0] focus:border-[#FF8A00] focus:outline-none"
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <FormInput
            label="Attendance Goal (%)"
            type="number"
            min={50}
            max={95}
            value={threshold}
            onChange={(e) => setThreshold(Math.max(50, Math.min(95, Number(e.target.value) || 75)))}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E6E2D8] dark:border-[#242933]">
          <SecondaryButton
            type="button"
            onClick={() => setProfileModalOpen(false)}
            disabled={saving}
          >
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" loading={saving}>
            Save Profile Changes
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
};
