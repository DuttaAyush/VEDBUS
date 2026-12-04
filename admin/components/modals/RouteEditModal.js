"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiData } from "@/lib/api";
import useResource from "@/lib/useResource";
import { Field, Notice, ResourceState } from "@/components/ui/AdminUI";
import AdminModal from "@/components/ui/AdminModal";

export default function RouteEditModal({
  isOpen = false,
  onClose,
  routeId,
  onUpdated,
}) {
  const id = isOpen ? routeId : "";
  const resource = useResource(
    useCallback(
      () =>
        id
          ? apiData(`/api/admin/routes/${id}`)
          : Promise.resolve(null),
      [id]
    )
  );
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(null);
    setError("");
  }, [id, isOpen]);

  const serverForm = useMemo(
    () =>
      resource.data
        ? {
            originCity: resource.data.originCity || "",
            destinationCity: resource.data.destinationCity || "",
            distanceKm: String(resource.data.distanceKm || ""),
            waypoints: Array.isArray(resource.data.waypoints)
              ? resource.data.waypoints.join(", ")
              : "",
          }
        : null,
    [resource.data]
  );

  const form = draft || serverForm;

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (
      form.originCity.trim().toLowerCase() ===
      form.destinationCity.trim().toLowerCase()
    ) {
      setError("Origin and destination must be different.");
      return;
    }
    try {
      setSaving(true);
      await apiData(`/api/admin/routes/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...form,
          distanceKm: Number(form.distanceKm),
          waypoints: form.waypoints
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean),
        }),
      });
      onUpdated?.();
      onClose?.();
    } catch (e) {
      setError(e.message || "Failed to update route");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Route"
      subtitle={id ? `Canonical route ID: ${id}` : "Route editor"}
      maxWidth="640px"
    >
      {error && <Notice error>{error}</Notice>}
      <ResourceState resource={resource}>
        {form && (
          <form onSubmit={submit} className="portal-card portal-grid">
            <Field label="Origin city">
              <input
                required
                value={form.originCity}
                onChange={(e) =>
                  setDraft({ ...form, originCity: e.target.value })
                }
              />
            </Field>
            <Field label="Destination city">
              <input
                required
                value={form.destinationCity}
                onChange={(e) =>
                  setDraft({ ...form, destinationCity: e.target.value })
                }
              />
            </Field>
            <Field label="Distance (km)">
              <input
                required
                type="number"
                min="1"
                value={form.distanceKm}
                onChange={(e) =>
                  setDraft({ ...form, distanceKm: e.target.value })
                }
              />
            </Field>
            <Field label="Intermediate stops (comma separated)">
              <input
                value={form.waypoints}
                onChange={(e) =>
                  setDraft({ ...form, waypoints: e.target.value })
                }
              />
            </Field>
            <div className="portal-actions">
              <button type="button" onClick={onClose}>
                Cancel
              </button>
              <button className="primary" disabled={saving}>
                {saving ? "Saving…" : "Save route"}
              </button>
            </div>
          </form>
        )}
      </ResourceState>
    </AdminModal>
  );
}
