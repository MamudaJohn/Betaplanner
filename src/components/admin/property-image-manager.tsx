"use client";

import { useState, useTransition, useRef } from "react";
import type { PropertyImage } from "@/db/schema";
import { Spinner } from "@/components/ui";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import {  ArrowDownIcon,  ArrowUpIcon,  EyeIcon,  PlusIcon,  TrashIcon,} from "@/components/icons";
import {  addImageByUrlAction,  deletePropertyImageAction,  reorderImageAction,  setMainImageAction,  uploadPropertyImagesAction,} from "@/lib/actions/admin-properties";
import { PhotoEditor } from "./photo-editor";
import { SubmitButton } from "../submit-button";

const PRESET_SAMPLE_PHOTOS = [
  { label: "Living Room", url: "https://images.pexels.com/photos/7546551/pexels-photo-7546551.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200", alt: "Bright open-plan living room" },
  { label: "Master Bedroom", url: "https://images.pexels.com/photos/7214473/pexels-photo-7214473.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200", alt: "Spacious master bedroom" },
  { label: "Modern Kitchen", url: "https://images.pexels.com/photos/6492395/pexels-photo-6492395.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200", alt: "Fitted kitchen with appliances" },
  { label: "Townhouse Exterior", url: "https://images.pexels.com/photos/34715004/pexels-photo-34715004.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200", alt: "Classic London townhouse exterior" },
  { label: "Bathroom", url: "https://images.pexels.com/photos/7534543/pexels-photo-7534543.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200", alt: "Contemporary bathroom suite" },
];

export function PropertyImageManager({  propertyId,  propertyTitle,  images,}: {
  propertyId: string;
  propertyTitle: string;
  images: PropertyImage[];
}) {
  const [tab, setTab] = useState<"upload" | "url" | "presets">("upload");


  // const [selectedFiles, setSelectedFiles] = useState<{ file: File; preview: string }[]>([]);
  // const [dragActive, setDragActive] = useState(false);
  // const [isPending, startTransition] = useTransition();
  // const fileInputRef = useRef<HTMLInputElement>(null);

  // const handleFiles = (files: FileList | File[]) => {
  //   const list = Array.from(files).filter(
  //     (f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|avif)$/i.test(f.name)
  //   );
  //   const newItems = list.map((file) => ({
  //     file,
  //     preview: URL.createObjectURL(file),
  //   }));
  //   setSelectedFiles((prev) => [...prev, ...newItems]);
  // };

  // const removeSelected = (index: number) => {
  //   setSelectedFiles((prev) => {
  //     const copy = [...prev];
  //     URL.revokeObjectURL(copy[index].preview);
  //     copy.splice(index, 1);
  //     return copy;
  //   });
  // };

  // const handleUploadSubmit = (e: React.FormEvent<HTMLFormElement>) => {
  //   e.preventDefault();
  //   if (selectedFiles.length === 0) return;
  //   const formData = new FormData(e.currentTarget);
  //   formData.delete("images");
  //   selectedFiles.forEach((item) => {
  //     formData.append("images", item.file);
  //   });
  //   formData.set("propertyId", propertyId);
  //   startTransition(async () => {
  //     await uploadPropertyImagesAction(propertyId, formData);
  //     setSelectedFiles([]);
  //     if (fileInputRef.current) fileInputRef.current.value = "";
  //   });
  // };

  const [isPending, startTransition] = useTransition();


  const handleUrlSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("propertyId", propertyId);
    startTransition(async () => {
      await addImageByUrlAction(propertyId, formData);
      (e.target as HTMLFormElement).reset();
    });
  };

  const handleAddPreset = (preset: { url: string; alt: string }) => {
    const formData = new FormData();
    formData.set("propertyId", propertyId);
    formData.append("url", preset.url);
    formData.append("altText", preset.alt);
    startTransition(async () => {
      await addImageByUrlAction(propertyId, formData);
    });
  };

  return (
    <div className="space-y-6">
      {/* Upload & Add Box */}
      <div className="rounded-card border border-line bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div>
            <h2 className="font-serif text-lg font-medium text-ink">Add photographs</h2>
            <p className="mt-0.5 text-xs text-muted">
              Add photographs to showcase this property on the website.
            </p>
          </div>
          {/* Tab Selector */}
          <div className="flex rounded-md border border-line bg-stone-soft p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTab("upload")}
              className={`rounded px-3 py-1.5 transition-colors ${
                tab === "upload" ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              Upload files
            </button>
            <button
              type="button"
              onClick={() => setTab("url")}
              className={`rounded px-3 py-1.5 transition-colors ${
                tab === "url" ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              Paste image URL
            </button>
            <button
              type="button"
              onClick={() => setTab("presets")}
              className={`rounded px-3 py-1.5 transition-colors ${
                tab === "presets" ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              Sample photos
            </button>
          </div>
        </div>

        {/* Tab 1: File Upload & Drag-and-Drop */}
        {/*{tab === "upload" && (
          <form
            action={uploadPropertyImagesAction.bind(null, propertyId)}
            onSubmit={handleUploadSubmit}
            encType="multipart/form-data"
            className="mt-5 space-y-4"
          >
            <input type="hidden" name="propertyId" value={propertyId} />
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
              }}
              className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
                dragActive
                  ? "border-brass-deep bg-brass-soft/30"
                  : "border-line bg-stone-soft/40 hover:border-brass/60 hover:bg-stone-soft"
              }`}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-soft text-brass-deep">
                <PlusIcon className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-medium text-ink">
                Click to browse files or drag &amp; drop photos here
              </p>
              <p className="mt-1 text-xs text-muted">
                Supports JPG, PNG, WebP, GIF, AVIF (up to 10 MB each, select multiple)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                name="images"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) handleFiles(e.target.files);
                }}
              />
            </div>

            {/* Selected files previews }
            {selectedFiles.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Ready to upload ({selectedFiles.length} photo{selectedFiles.length === 1 ? "" : "s"}):
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {selectedFiles.map((item, idx) => (
                    <div key={idx} className="group relative aspect-[4/3] rounded-md overflow-hidden border border-line bg-stone-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element }
                      <img src={item.preview} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSelected(idx);
                        }}
                        className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-danger"
                        title="Remove photo"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                      <p className="absolute bottom-0 inset-x-0 truncate bg-ink/75 px-1.5 py-0.5 text-[0.65rem] text-white">
                        {item.file.name}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-ink px-5 py-2 text-sm font-medium text-white hover:bg-ink-soft disabled:opacity-50"
                  >
                    {isPending ? (
                      <>
                        <Spinner className="h-4 w-4" />
                        Uploading…
                      </>
                    ) : (
                      `Upload ${selectedFiles.length} photograph${selectedFiles.length === 1 ? "" : "s"}`
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedFiles([])}
                    className="text-xs text-muted hover:text-ink underline"
                  >
                    Clear selection
                  </button>
                </div>
              </div>
            )}
          </form>
        )}*/}

        {tab === "upload" && (
          <form
            action={uploadPropertyImagesAction.bind(null, propertyId)}
            className="mt-5 space-y-4"
          >
            <PhotoEditor
              key={images.map(image => image.id).join(",")}
              name="images"
              limit={15}
            />
            <SubmitButton pendingText="Uploading…">
              Upload photographs
            </SubmitButton>
          </form>
        )}

        {/* Tab 2: Add by URL */}
        {tab === "url" && (
          <form
            action={addImageByUrlAction.bind(null, propertyId)}
            onSubmit={handleUrlSubmit}
            className="mt-5 space-y-4"
          >
            <input type="hidden" name="propertyId" value={propertyId} />
            <div>
              <label htmlFor="url-input" className="block text-xs font-semibold uppercase tracking-wider text-muted">
                Image Web URL
              </label>
              <input
                id="url-input"
                name="url"
                type="url"
                required
                placeholder="https://images.pexels.com/photos/..."
                className="mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
              />
            </div>
            <div>
              <label htmlFor="alt-input" className="block text-xs font-semibold uppercase tracking-wider text-muted">
                Description / Caption (optional)
              </label>
              <input
                id="alt-input"
                name="altText"
                type="text"
                placeholder={`e.g. ${propertyTitle} living room`}
                className="mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
              />
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-ink px-5 py-2 text-sm font-medium text-white hover:bg-ink-soft disabled:opacity-50"
            >
              {isPending ? <Spinner className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
              Add image to property
            </button>
          </form>
        )}

        {/* Tab 3: Presets */}
        {tab === "presets" && (
          <div className="mt-5 space-y-3">
            <p className="text-xs text-muted">
              Click any sample architectural photo to add it directly to this property listing:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {PRESET_SAMPLE_PHOTOS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isPending}
                  onClick={() => handleAddPreset(preset)}
                  className="group flex flex-col overflow-hidden rounded-md border border-line bg-white text-left shadow-sm hover:border-brass-deep hover:shadow-md transition-all"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-stone-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preset.url}
                      alt={preset.alt}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium text-ink group-hover:text-brass-deep truncate">
                      + Add {preset.label}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Gallery Section */}
      <div className="rounded-card border border-line bg-card p-6 shadow-soft">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div>
            <h2 className="font-serif text-lg font-medium text-ink">
              Current Gallery ({images.length})
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              The main photo appears on search cards and as the hero image.
            </p>
          </div>
        </div>

        {images.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-line bg-stone-soft/30 p-8 text-center">
            <p className="font-serif text-base font-medium text-ink">No photographs uploaded yet</p>
            <p className="mt-1 text-xs text-muted">
              Use the upload box above to add your first photo.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((image, index) => (
              <div
                key={image.id}
                className={`flex flex-col rounded-lg border overflow-hidden bg-white shadow-sm transition-all ${
                  image.isMain ? "border-brass-deep ring-2 ring-brass/30" : "border-line"
                }`}
              >
                {/* Photo container */}
                <div className="relative aspect-[4/3] w-full bg-stone-soft overflow-hidden group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.url}
                    alt={image.altText || "Property photograph"}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute left-2.5 top-2.5">
                    {image.isMain ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-brass">
                        ⭐ Main photo
                      </span>
                    ) : (
                      <span className="rounded-full bg-black/60 px-2 py-0.5 text-[0.65rem] font-medium text-white">
                        #{index + 1}
                      </span>
                    )}
                  </div>
                  <a
                    href={image.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute right-2.5 top-2.5 hidden group-hover:flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white"
                    title="View full size"
                  >
                    <EyeIcon className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Details & Actions */}
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <p className="truncate text-xs text-muted font-medium" title={image.altText || "No caption"}>
                    {image.altText || "No description"}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-line/60 pt-2.5">
                    <div>
                      {!image.isMain && (
                        <form action={setMainImageAction.bind(null, image.id)}>
                          <button
                            type="submit"
                            className="rounded border border-line bg-stone-soft/50 px-2 py-1 text-xs font-medium text-ink hover:bg-stone-soft transition-colors"
                          >
                            Set as main
                          </button>
                        </form>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <form action={reorderImageAction.bind(null, image.id, "up")}>
                        <button
                          type="submit"
                          disabled={index === 0}
                          aria-label="Move photo left/up"
                          className="rounded border border-line bg-white p-1 text-ink hover:bg-stone-soft disabled:opacity-30"
                          title="Move earlier"
                        >
                          <ArrowUpIcon className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <form action={reorderImageAction.bind(null, image.id, "down")}>
                        <button
                          type="submit"
                          disabled={index === images.length - 1}
                          aria-label="Move photo right/down"
                          className="rounded border border-line bg-white p-1 text-ink hover:bg-stone-soft disabled:opacity-30"
                          title="Move later"
                        >
                          <ArrowDownIcon className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <ConfirmSubmit
                        action={deletePropertyImageAction.bind(null, image.id)}
                        message="Remove this image from the property?"
                        className="rounded border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </ConfirmSubmit>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
