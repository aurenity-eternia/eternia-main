import { useEffect, useState } from "react";
import { api } from "../../api";

const EMPTY_TESTIMONIAL = {
  name: "",
  role: "",
  avatar_url: "",
  image_url: "",
  quote: "",
  sort_order: 0,
  is_active: true,
};

const EMPTY_GALLERY_ITEM = {
  image_url: "",
  title: "",
  category: "",
  caption: "",
  sort_order: 0,
  is_active: true,
};

const fieldStyle = {
  display: "grid",
  gap: 6,
  fontSize: "0.82rem",
  fontWeight: 650,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: "1px solid #ded5eb",
  borderRadius: 10,
  background: "#fff",
  font: "inherit",
};

function ContentFormField({ label, value, onChange, multiline = false, ...props }) {
  const Control = multiline ? "textarea" : "input";
  return (
    <label style={fieldStyle}>
      {label}
      <Control
        style={multiline ? { ...inputStyle, minHeight: 100, resize: "vertical" } : inputStyle}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
    </label>
  );
}

export default function LandingContentTab({ notify }) {
  const [testimonials, setTestimonials] = useState([]);
  const [galleryItems, setGalleryItems] = useState([]);
  const [testimonialForm, setTestimonialForm] = useState(EMPTY_TESTIMONIAL);
  const [galleryForm, setGalleryForm] = useState(EMPTY_GALLERY_ITEM);
  const [editingTestimonial, setEditingTestimonial] = useState("");
  const [editingGalleryItem, setEditingGalleryItem] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState("");

  async function loadContent() {
    try {
      const [testimonialResult, galleryResult] = await Promise.all([
        api("/admin/landing-content/testimonials"),
        api("/admin/landing-content/gallery"),
      ]);
      setTestimonials(testimonialResult.testimonials || []);
      setGalleryItems(galleryResult.items || []);
    } catch (error) {
      notify?.(error.message || "Failed to load landing page content.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      api("/admin/landing-content/testimonials"),
      api("/admin/landing-content/gallery"),
    ])
      .then(([testimonialResult, galleryResult]) => {
        if (!active) return;
        setTestimonials(testimonialResult.testimonials || []);
        setGalleryItems(galleryResult.items || []);
        setLoadError("");
      })
      .catch((error) => {
        if (active) setLoadError(error.message || "Failed to load landing page content.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function uploadImage(event, kind, setForm, field) {
    const file = event.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append("kind", kind);
    body.append("image", file);
    try {
      const result = await api("/admin/landing-content/media", { method: "POST", body });
      setForm((current) => ({ ...current, [field]: result.url }));
      notify?.("Image uploaded.");
    } catch (error) {
      notify?.(error.message || "Image upload failed.");
    } finally {
      event.target.value = "";
    }
  }

  function editTestimonial(item) {
    setEditingTestimonial(item.id);
    setTestimonialForm({
      name: item.name,
      role: item.role,
      avatar_url: item.avatar_url,
      image_url: item.image_url,
      quote: item.quote,
      sort_order: item.sort_order,
      is_active: item.is_active,
    });
  }

  function editGalleryItem(item) {
    setEditingGalleryItem(item.id);
    setGalleryForm({
      image_url: item.image_url,
      title: item.title,
      category: item.category,
      caption: item.caption,
      sort_order: item.sort_order,
      is_active: item.is_active,
    });
  }

  async function saveTestimonial(event) {
    event.preventDefault();
    setSaving("testimonial");
    try {
      await api(
        editingTestimonial
          ? `/admin/landing-content/testimonials/${editingTestimonial}`
          : "/admin/landing-content/testimonials",
        {
          method: editingTestimonial ? "PUT" : "POST",
          body: JSON.stringify({ ...testimonialForm, sort_order: Number(testimonialForm.sort_order) }),
        }
      );
      setTestimonialForm(EMPTY_TESTIMONIAL);
      setEditingTestimonial("");
      await loadContent();
      notify?.("Testimonial saved.");
    } catch (error) {
      notify?.(error.message || "Could not save testimonial.");
    } finally {
      setSaving("");
    }
  }

  async function saveGalleryItem(event) {
    event.preventDefault();
    setSaving("gallery");
    try {
      await api(
        editingGalleryItem
          ? `/admin/landing-content/gallery/${editingGalleryItem}`
          : "/admin/landing-content/gallery",
        {
          method: editingGalleryItem ? "PUT" : "POST",
          body: JSON.stringify({ ...galleryForm, sort_order: Number(galleryForm.sort_order) }),
        }
      );
      setGalleryForm(EMPTY_GALLERY_ITEM);
      setEditingGalleryItem("");
      await loadContent();
      notify?.("Gallery item saved.");
    } catch (error) {
      notify?.(error.message || "Could not save gallery item.");
    } finally {
      setSaving("");
    }
  }

  async function deleteItem(type, item) {
    if (!window.confirm(`Delete "${type === "testimonial" ? item.name : item.title}"?`)) return;
    try {
      await api(`/admin/landing-content/${type === "testimonial" ? "testimonials" : "gallery"}/${item.id}`, {
        method: "DELETE",
      });
      await loadContent();
      notify?.("Landing content deleted.");
    } catch (error) {
      notify?.(error.message || "Could not delete landing content.");
    }
  }

  const sectionStyle = {
    background: "#fff",
    border: "1px solid #e8def3",
    borderRadius: 18,
    padding: 22,
    marginBottom: 20,
  };
  const gridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: 14,
  };
  const listStyle = {
    display: "grid",
    gap: 10,
    marginTop: 22,
  };
  const itemStyle = {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: 12,
    border: "1px solid #eee8f5",
    borderRadius: 14,
    flexWrap: "wrap",
  };
  const buttonStyle = {
    padding: "8px 12px",
    border: "1px solid #ddd2eb",
    borderRadius: 9,
    background: "#fff",
    color: "#321154",
    fontWeight: 650,
    cursor: "pointer",
  };

  return (
    <div style={{ padding: "12px 0 32px", color: "#201331" }}>
      <h1 style={{ margin: "0 0 6px" }}>Landing page content</h1>
      <p style={{ margin: "0 0 20px", color: "#6b5d7d" }}>
        Edit testimonials and gallery cards shown on the public landing page.
      </p>
      {loading && <p>Loading saved content…</p>}
      {loadError && <p role="alert" style={{ color: "#b42318" }}>{loadError}</p>}

      <section style={sectionStyle}>
        <h2>{editingTestimonial ? "Edit testimonial" : "Add testimonial"}</h2>
        <form onSubmit={saveTestimonial}>
          <div style={gridStyle}>
            <ContentFormField label="Name" required maxLength={120} value={testimonialForm.name} onChange={(value) => setTestimonialForm({ ...testimonialForm, name: value })} />
            <ContentFormField label="Role" required maxLength={180} value={testimonialForm.role} onChange={(value) => setTestimonialForm({ ...testimonialForm, role: value })} />
            <ContentFormField label="Avatar image URL" required value={testimonialForm.avatar_url} onChange={(value) => setTestimonialForm({ ...testimonialForm, avatar_url: value })} />
            <label style={fieldStyle}>Upload avatar<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => uploadImage(event, "testimonial-avatar", setTestimonialForm, "avatar_url")} /></label>
            <ContentFormField label="Card image URL" required value={testimonialForm.image_url} onChange={(value) => setTestimonialForm({ ...testimonialForm, image_url: value })} />
            <label style={fieldStyle}>Upload card image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => uploadImage(event, "testimonial-image", setTestimonialForm, "image_url")} /></label>
            <ContentFormField label="Quote" multiline required maxLength={1200} value={testimonialForm.quote} onChange={(value) => setTestimonialForm({ ...testimonialForm, quote: value })} />
            <ContentFormField label="Display order" type="number" min="0" max="10000" required value={testimonialForm.sort_order} onChange={(value) => setTestimonialForm({ ...testimonialForm, sort_order: value })} />
            <label style={{ ...fieldStyle, display: "flex", alignItems: "center", gap: 9 }}>
              <input type="checkbox" checked={testimonialForm.is_active} onChange={(event) => setTestimonialForm({ ...testimonialForm, is_active: event.target.checked })} />
              Visible on landing page
            </label>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button type="submit" style={buttonStyle} disabled={saving === "testimonial"}>{saving === "testimonial" ? "Saving…" : "Save testimonial"}</button>
            {editingTestimonial && <button type="button" style={buttonStyle} onClick={() => { setEditingTestimonial(""); setTestimonialForm(EMPTY_TESTIMONIAL); }}>Cancel</button>}
          </div>
        </form>
        <div style={listStyle}>
          {testimonials.map((item) => (
            <article key={item.id} style={itemStyle}>
              <img src={item.avatar_url} alt="" style={{ width: 52, height: 52, borderRadius: "50%", objectFit: "cover" }} />
              <div style={{ flex: "1 1 250px" }}>
                <strong>{item.name}</strong> · {item.role}
                <p style={{ margin: "4px 0 0", color: "#6b5d7d" }}>{item.quote}</p>
              </div>
              <span>{item.is_active ? "Visible" : "Hidden"} · order {item.sort_order}</span>
              <button type="button" style={buttonStyle} onClick={() => editTestimonial(item)}>Edit</button>
              <button type="button" style={buttonStyle} onClick={() => deleteItem("testimonial", item)}>Delete</button>
            </article>
          ))}
          {!loading && testimonials.length === 0 && <p>No testimonials yet.</p>}
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>{editingGalleryItem ? "Edit gallery item" : "Add gallery item"}</h2>
        <form onSubmit={saveGalleryItem}>
          <div style={gridStyle}>
            <ContentFormField label="Image URL" required value={galleryForm.image_url} onChange={(value) => setGalleryForm({ ...galleryForm, image_url: value })} />
            <label style={fieldStyle}>Upload image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => uploadImage(event, "gallery", setGalleryForm, "image_url")} /></label>
            <ContentFormField label="Title" required maxLength={160} value={galleryForm.title} onChange={(value) => setGalleryForm({ ...galleryForm, title: value })} />
            <ContentFormField label="Category" required maxLength={80} value={galleryForm.category} onChange={(value) => setGalleryForm({ ...galleryForm, category: value })} />
            <ContentFormField label="Caption" multiline required maxLength={1200} value={galleryForm.caption} onChange={(value) => setGalleryForm({ ...galleryForm, caption: value })} />
            <ContentFormField label="Display order" type="number" min="0" max="10000" required value={galleryForm.sort_order} onChange={(value) => setGalleryForm({ ...galleryForm, sort_order: value })} />
            <label style={{ ...fieldStyle, display: "flex", alignItems: "center", gap: 9 }}>
              <input type="checkbox" checked={galleryForm.is_active} onChange={(event) => setGalleryForm({ ...galleryForm, is_active: event.target.checked })} />
              Visible on landing page
            </label>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button type="submit" style={buttonStyle} disabled={saving === "gallery"}>{saving === "gallery" ? "Saving…" : "Save gallery item"}</button>
            {editingGalleryItem && <button type="button" style={buttonStyle} onClick={() => { setEditingGalleryItem(""); setGalleryForm(EMPTY_GALLERY_ITEM); }}>Cancel</button>}
          </div>
        </form>
        <div style={listStyle}>
          {galleryItems.map((item) => (
            <article key={item.id} style={itemStyle}>
              <img src={item.image_url} alt="" style={{ width: 88, height: 60, borderRadius: 9, objectFit: "cover" }} />
              <div style={{ flex: "1 1 250px" }}>
                <strong>{item.title}</strong> · {item.category}
                <p style={{ margin: "4px 0 0", color: "#6b5d7d" }}>{item.caption}</p>
              </div>
              <span>{item.is_active ? "Visible" : "Hidden"} · order {item.sort_order}</span>
              <button type="button" style={buttonStyle} onClick={() => editGalleryItem(item)}>Edit</button>
              <button type="button" style={buttonStyle} onClick={() => deleteItem("gallery", item)}>Delete</button>
            </article>
          ))}
          {!loading && galleryItems.length === 0 && <p>No gallery items yet.</p>}
        </div>
      </section>
    </div>
  );
}
