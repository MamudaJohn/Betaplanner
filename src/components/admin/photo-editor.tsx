"use client";

import { useEffect, useRef, useState } from "react";
import Cropper from "cropperjs";
import "cropperjs/dist/cropper.css";

function Thumbnail({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} alt={file.name} className="h-24 max-w-full object-contain" />;
}

export function PhotoEditor({ name, limit }: { name: string; limit: number }) {
  const root = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const cropper = useRef<Cropper | null>(null);
  const history = useRef<Cropper.Data[]>([]);

  const [queue, setQueue] = useState<File[]>([]);
  const [approved, setApproved] = useState<File[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const active = queue[0];

  // Only approved JPEGs are attached to the parent form.
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;

    function attach(event: FormDataEvent) {
      for (const file of approved) event.formData.append(name, file);
    }

    function guard(event: SubmitEvent) {
      if (active) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setError("Choose Use this photo or Discard before submitting.");
        root.current?.scrollIntoView({ block: "center" });
      }
    }

    form.addEventListener("formdata", attach);
    form.addEventListener("submit", guard, true);

    return () => {
      form.removeEventListener("formdata", attach);
      form.removeEventListener("submit", guard, true);
    };
  }, [active, approved, name]);

  useEffect(() => {
    const el = image.current;
    if (!el || !active) return;

    const url = URL.createObjectURL(active);
    let instance: Cropper | undefined;

    el.onload = () => {
      el.onload = null;
      instance = new Cropper(el, {
        viewMode: 1,
        minContainerWidth: 0,
        autoCropArea: 1,
        background: false,
        zoomable: false,
        cropstart: () => {
          if (instance) history.current.push(instance.getData());
        },
        ready: () => setReady(true),
      });
      cropper.current = instance;
    };

    el.onerror = () => {
      setError("This photo cannot be opened here. Try JPEG or PNG.");
    };

    el.src = url;

    return () => {
      el.onload = null;
      el.onerror = null;
      instance?.destroy();
      cropper.current = null;
      history.current = [];
      URL.revokeObjectURL(url);
    };
  }, [active]);

  function select(files: File[]) {
    if (approved.length + queue.length + files.length > limit) {
      setError(`Choose up to ${limit} photos in total. Remove a photo to make room.`);
      return;
    }

    setError("");
    setQueue(previous => [...previous, ...files]);
  }

  function advance() {
    setReady(false);
    setError("");
    setQueue(previous => previous.slice(1));
  }

  function applyCrop(editor: Cropper, data: Cropper.Data) {
    editor.clear().rotateTo(data.rotate ?? 0);

    const box = editor.getContainerData();
    const canvas = editor.getCanvasData();
    const ratio = Math.min(
      box.width / canvas.naturalWidth,
      box.height / canvas.naturalHeight,
    );
    const width = canvas.naturalWidth * ratio;
    const height = canvas.naturalHeight * ratio;

    editor.setCanvasData({
      width,
      height,
      left: (box.width - width) / 2,
      top: (box.height - height) / 2,
    });
    editor.crop().setData(data);
  }

  function rotate() {
    const editor = cropper.current;
    if (!editor) return;

    const old = editor.getData();
    history.current.push(old);

    applyCrop(editor, {
      ...old,
      rotate: ((old.rotate ?? 0) + 90) % 360,
      x: editor.getCanvasData().naturalHeight - old.y - old.height,
      y: old.x,
      width: old.height,
      height: old.width,
    });
  }

  function undo() {
    const previous = history.current.pop();
    if (previous && cropper.current) applyCrop(cropper.current, previous);
  }

  async function approve() {
    const editor = cropper.current;
    if (!editor || !active || busy) return;

    setBusy(true);
    try {
      const crop = editor.getData();
      const scale = Math.min(1, 2048 / Math.max(crop.width, crop.height));

      const canvas = editor.getCroppedCanvas({
        width: Math.max(1, Math.round(crop.width * scale)),
        height: Math.max(1, Math.round(crop.height * scale)),
        fillColor: "#fff",
        imageSmoothingQuality: "high",
      });

      const blob = await new Promise<Blob | null>(resolve => {
        canvas.toBlob(resolve, "image/jpeg", 0.85);
      });

      if (!blob || blob.type !== "image/jpeg" || blob.size > 5 * 1024 * 1024) {
        throw new Error("Cannot export under 5 MiB. Try a smaller crop.");
      }

      const filename = active.name.replace(/\.[^.]*$/, "") + ".jpg";
      const file = new File([blob], filename, { type: "image/jpeg" });

      setApproved(previous => [...previous, file]);
      advance();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Photo processing failed.");
    } finally {
      setBusy(false);
    }
  }

  const button = "rounded border px-3 py-2 text-sm disabled:opacity-50";

  return (
    <div
      ref={root}
      className="w-full min-w-0 max-w-full space-y-3 [contain:inline-size]"
      onDragOver={event => event.preventDefault()}
      onDrop={event => {
        event.preventDefault();
        select(Array.from(event.dataTransfer.files));
      }}
    >
        <div className="grid grid-cols-2 gap-2">
        <label
            className="relative flex min-h-12 min-w-0 cursor-pointer items-center
                    justify-center rounded-md border border-line bg-white px-2
                    text-center text-sm font-medium leading-tight text-ink
                    transition-colors hover:bg-stone-soft
                    focus-within:ring-2 focus-within:ring-brass"
        >
            Take photo
            <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(event) => {
                select(Array.from(event.target.files ?? []));
                event.target.value = "";
            }}
            />
        </label>

        <label
            className="relative flex min-h-12 min-w-0 cursor-pointer items-center
                    justify-center rounded-md border border-line bg-white px-2
                    text-center text-sm font-medium leading-tight text-ink
                    transition-colors hover:bg-stone-soft
                    focus-within:ring-2 focus-within:ring-brass"
        >
            Choose from gallery
            <input
            type="file"
            accept="image/*"
            multiple={limit > 1}
            className="sr-only"
            onChange={(event) => {
                select(Array.from(event.target.files ?? []));
                event.target.value = "";
            }}
            />
        </label>
        </div>

      {active && (
        <div className="space-y-2">
            <p className="break-all text-sm text-muted">
                {active.name} · {queue.length} awaiting review
            </p>

            <div className="relative isolate aspect-[4/3] max-h-80 w-full min-w-0 overflow-hidden rounded-md bg-stone-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    ref={image}
                    alt="Drag the crop handles to edit this photo"
                    className="block h-full w-full object-contain"
                />
            </div>
          <p className="text-sm">Drag the crop handles to trim the photo.</p>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button className={button} type="button" disabled={!ready || busy} onClick={rotate}>
              Rotate
            </button>
            <button className={button} type="button" disabled={!ready || busy} onClick={undo}>
              Undo
            </button>
            <button className={button} type="button" disabled={busy} onClick={advance}>
              Discard
            </button>
            <button className={button} type="button" disabled={!ready || busy} onClick={approve}>
              {busy ? "Processing…" : "Use this photo"}
            </button>
          </div>
        </div>
      )}

      {error && <p role="alert">{error}</p>}

      {approved.map((file, index) => (
        <div key={index} className="flex items-center gap-3">
          <Thumbnail file={file} />
          <span>{Math.ceil(file.size / 1024)} KiB · JPEG</span>
          <button
            className={button}
            type="button"
            onClick={() => setApproved(items => items.filter((_, i) => i !== index))}
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}