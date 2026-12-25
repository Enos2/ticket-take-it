// ==========================================
// FILE: frontend/src/pages/seller/EventGallery.tsx
// PURPOSE: Add photos and videos to an event by uploading or pasting links, put them in order, and remove them.
// ==========================================
import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Images } from "lucide-react";
import { Thumb } from "../../components/EventGallery";
import PhotoUpload from "../../components/seller/PhotoUpload";
import Alert from "../../components/ui/Alert";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { Field, SelectField } from "../../components/ui/Field";
import { PageSpinner } from "../../components/ui/Spinner";
import { api, errorMessage } from "../../lib/api";
import type { AddMediaPayload, MediaItem, MediaKind } from "../../lib/media";
import { useManagedEvent } from "../../lib/useManagedEvent";
import { useTitle } from "../../lib/useTitle";

const MAX_ITEMS = 20;

export default function EventGallery() {
  const { event } = useManagedEvent();
  useTitle(`${event.title} · Gallery`);

  const queryClient = useQueryClient();
  const key = ["seller-media", event.id];

  const [kind, setKind] = useState<MediaKind>("IMAGE");
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<MediaItem | null>(null);

  const query = useQuery({ queryKey: key, queryFn: () => api.get<MediaItem[]>(`/events/${event.id}/media/manage`) });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: key });
    void queryClient.invalidateQueries({ queryKey: ["media", event.id] }); // the public gallery
  }

  const add = useMutation({
    mutationFn: (payload: AddMediaPayload) => api.post<MediaItem>(`/events/${event.id}/media`, payload),
    onSuccess: () => {
      setUrl("");
      setCaption("");
      setFormError(null);
      setShowErrors(false);
      refresh();
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put(`/events/${event.id}/media/order`, { ids }),
    onSuccess: () => {
      setListError(null);
      refresh();
    },
    onError: (err) => setListError(errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/events/${event.id}/media/${id}`),
    onSuccess: () => {
      setRemoving(null);
      setListError(null);
      refresh();
    },
    onError: (err) => {
      setRemoving(null);
      setListError(errorMessage(err));
    },
  });

  if (query.isPending) return <PageSpinner />;

  if (query.isError) {
    return (
      <div className="space-y-4">
        <Alert>{errorMessage(query.error)}</Alert>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const items = query.data;
  const full = items.length >= MAX_ITEMS;
  const urlError = !/^https:\/\/\S+$/i.test(url.trim()) ? "Upload a photo or paste a link that starts with https://" : undefined;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (urlError) {
      setShowErrors(true);
      return;
    }
    setFormError(null);
    add.mutate({ kind, url: url.trim(), caption: caption.trim() || undefined });
  }

  function move(index: number, step: -1 | 1) {
    const ids = items.map((m) => m.id);
    const target = index + step;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutate(ids);
  }

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-bold text-fg">Photos and videos</h3>
        <p className="text-sm text-muted">
          Show buyers what to expect. Upload a photo, paste a link to one, or add a YouTube or Vimeo video. Up to {MAX_ITEMS} items. They appear on your event page in this order.
        </p>
      </div>

      <section>
        <h3 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">Add an item</h3>
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {formError ? <Alert>{formError}</Alert> : null}
            {full ? <Alert variant="info">The gallery is full. Remove an item to add another.</Alert> : null}

            <div className="grid gap-5 sm:grid-cols-3">
              <SelectField label="Type" value={kind} onChange={(e) => { setKind(e.target.value as MediaKind); setUrl(""); }}>
                <option value="IMAGE">Photo</option>
                <option value="VIDEO">Video (YouTube or Vimeo)</option>
              </SelectField>
              <div className="sm:col-span-2">
                <Field
                  label={kind === "IMAGE" ? "Link to the photo" : "Link to the video"}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://"
                  inputMode="url"
                  error={showErrors ? urlError : undefined}
                  hint={kind === "IMAGE" ? "Uploading a photo fills this in. Then press Add to gallery." : undefined}
                />
              </div>
            </div>

            {kind === "IMAGE" ? <PhotoUpload eventId={event.id} disabled={full} onUploaded={setUrl} /> : null}

            <Field label="Caption (optional)" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} />

            <Button type="submit" loading={add.isPending} disabled={full}>
              Add to gallery
            </Button>
          </form>
        </Card>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold tracking-widest text-gold uppercase">
          Your gallery ({items.length} of {MAX_ITEMS})
        </h3>

        {listError ? (
          <div className="mb-4">
            <Alert>{listError}</Alert>
          </div>
        ) : null}

        {items.length === 0 ? (
          <EmptyState icon={<Images className="size-6" aria-hidden="true" />} title="No photos or videos yet" text="Add your first one above." />
        ) : (
          <ul className="space-y-3">
            {items.map((item, index) => (
              <li key={item.id}>
                <Card className="flex items-center gap-4 p-3">
                  <Thumb item={item} className="aspect-4/3 w-28 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2">
                      <Badge>{item.kind === "VIDEO" ? "Video" : "Photo"}</Badge>
                      <span className="truncate text-sm text-fg">{item.caption ?? "No caption"}</span>
                    </p>
                    <p className="mt-1 truncate text-xs text-muted">{item.url}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button size="sm" variant="ghost" aria-label="Move up" disabled={index === 0 || reorder.isPending} onClick={() => move(index, -1)}>
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label="Move down" disabled={index === items.length - 1 || reorder.isPending} onClick={() => move(index, 1)}>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setRemoving(item)}>
                      Remove
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={removing !== null}
        title="Remove this item?"
        confirmLabel="Remove"
        danger
        loading={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing.id)}
        onCancel={() => setRemoving(null)}
      >
        <p>It will disappear from your event page. The picture or video itself is not deleted from where it is hosted.</p>
      </ConfirmDialog>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/seller/EventGallery.tsx
// ==========================================