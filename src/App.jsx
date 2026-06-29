import React, { useEffect, useState } from "react";
import { api, clearSession, getToken, getUser, imageUrl, setSession } from "./api.js";
import logo from "./assets/images/logo.png";

const emptyImage = (url, alt = "") => ({ url, alt, isPrimary: false, caption: "" });

const emptyHotel = {
  name: "",
  hotelType: "Hotel",
  description: "",
  shortDescription: "",
  address: "",
  city: "",
  district: "",
  state: "Andhra Pradesh",
  pincode: "",
  googleMapLink: "",
  latitude: "",
  longitude: "",
  contactPerson: "",
  phone: "",
  email: "",
  website: "",
  checkInTime: "12:00",
  checkOutTime: "11:00",
  amenities: ["WiFi", "Parking"],
  services: [],
  parkingAvailable: true,
  wifiAvailable: true,
  acAvailable: true,
  nonAcAvailable: true,
  restaurant: { available: false, name: "", description: "", cuisine: "", timings: "", photos: [] },
  images: [],
  roomCategories: [],
  packages: [],
  ownerDetails: { name: "", phone: "", email: "", alternatePhone: "", address: "" },
  vendorAccount: { name: "", email: "", phone: "", password: "" },
  approvalStatus: "pending",
  approvalNotes: "",
  active: true,
  published: false,
  featured: false,
  subscription: { plan: "basic", status: "trial", startDate: "", endDate: "", notes: "" },
  tags: [],
};

const emptyRoom = {
  name: "",
  roomType: "Deluxe Room",
  occupancy: 2,
  bedType: "Queen",
  roomSize: "",
  acType: "AC",
  pricePerNight: 0,
  discountPrice: 0,
  taxDetails: "",
  amenities: [],
  photos: [],
  active: true,
};

const emptyPackage = {
  name: "",
  description: "",
  price: 0,
  validityStart: "",
  validityEnd: "",
  photos: [],
  active: true,
};

const fallbackImage =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80";

function safeImage(url) {
  return imageUrl(url) || fallbackImage;
}

export default function App() {
  const [token, setToken] = useState(getToken());
  const [user, setUser] = useState(getUser());
  const [active, setActive] = useState("dashboard");
  const [error, setError] = useState("");

  if (!token) {
    return <Login onLogin={(session) => { setSession(session); setToken(session.token); setUser(session.user); }} />;
  }

  const nav =
    user?.role === "vendor"
      ? [
          { id: "dashboard", label: "Dashboard", group: "Workspace" },
          { id: "listings", label: "My Hotel Profile", group: "Hotel Management" },
          { id: "media", label: "Photos & Rooms", group: "Hotel Management" },
          { id: "reservations", label: "Reservations", group: "Operations" },
        ]
      : [
          { id: "dashboard", label: "Command Center", group: "Workspace" },
          { id: "enrollment", label: "New Vendor Enrollment", group: "Vendor Onboarding" },
          { id: "listings", label: "Hotel Listings", group: "Vendor Onboarding" },
          { id: "approvals", label: "Approvals Queue", group: "Controls" },
          { id: "subscriptions", label: "Subscriptions", group: "Controls" },
          { id: "media", label: "Photos, Rooms & Packages", group: "Content" },
          { id: "reservations", label: "Stay Reservations", group: "Operations" },
          { id: "content", label: "Public Page Content", group: "Website" },
        ];
  const activeItem = nav.find((item) => item.id === active) || nav[0];

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <img src={logo} alt="Andhra Yatri" />
        </div>
        {groupNav(nav).map(([group, items]) => (
          <div className="nav-group" key={group}>
            <span>{group}</span>
            {items.map((item) => (
              <button className={active === item.id ? "active" : ""} onClick={() => setActive(item.id)} key={item.id}>
                {item.label}
              </button>
            ))}
          </div>
        ))}
        <button
          className="logout"
          onClick={() => {
            clearSession();
            setToken("");
            setUser(null);
          }}
        >
          Logout
        </button>
      </aside>
      <main className="workspace">
        <header className="topbar">
          <div>
            <p>AndhraYatri.com Hotels & Stays</p>
            <h1>{activeItem.label}</h1>
          </div>
          <span className="status-pill">{user?.name} - {user?.role}</span>
        </header>
        {error && <div className="error">{error}</div>}
        {active === "dashboard" && <Dashboard onError={setError} />}
        {["enrollment", "listings", "approvals", "subscriptions", "media"].includes(active) && (
          <Hotels onError={setError} user={user} mode={active} />
        )}
        {active === "reservations" && <Reservations onError={setError} />}
        {active === "content" && user?.role === "admin" && <ContentEditor onError={setError} />}
      </main>
    </div>
  );
}

function Login({ onLogin }) {
  const [form, setForm] = useState({ email: "admin@andhrayatri.com", password: "AndhraYatri@12345" });
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    try {
      const session = await api("/auth/login", { method: "POST", body: JSON.stringify(form) });
      onLogin(session);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <span className="logo-mark">AY</span>
        <h1>Hotels & Stays Console</h1>
        <p>Enroll stay hotels, manage subscriptions, and prepare listings for AndhraYatri.com.</p>
        {error && <div className="error">{error}</div>}
        <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" />
        <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password" type="password" />
        <button>Sign in</button>
      </form>
    </main>
  );
}

function Dashboard({ onError }) {
  const [data, setData] = useState({ stats: {}, latestReservations: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/dashboard").then(setData).catch((err) => onError(err.message)).finally(() => setLoading(false));
  }, [onError]);

  if (loading) return <Skeleton title="Loading dashboard" />;

  return (
    <>
      <section className="page-intro">
        <div>
          <p>Stay vendor lifecycle</p>
          <h2>Enroll vendors, verify profiles, activate subscriptions, and publish hotel pages from one place.</h2>
        </div>
        <div className="intro-steps">
          <span>Enroll</span>
          <span>Verify</span>
          <span>Subscribe</span>
          <span>Publish</span>
        </div>
      </section>
      <section className="stats-grid">
        <Stat label="Hotels" value={data.stats.hotels || 0} />
        <Stat label="Pending Approval" value={data.stats.pendingApprovals || 0} />
        <Stat label="Published" value={data.stats.publishedHotels || 0} />
        <Stat label="Active Subscriptions" value={data.stats.activeSubscriptions || 0} />
      </section>
      <section className="ops-grid">
        <article className="ops-card">
          <strong>Vendor enrollment checklist</strong>
          <p>Owner identity, contact numbers, hotel profile, room categories, pricing, photos and subscription fields are collected before approval.</p>
        </article>
        <article className="ops-card">
          <strong>Publishing controls</strong>
          <p>Listings publish only after admin approval, active status and trial or active subscription.</p>
        </article>
        <article className="ops-card">
          <strong>Vendor permissions</strong>
          <p>Vendor users can update only their own hotel profile, rooms, photos, packages and restaurant service details.</p>
        </article>
      </section>
      <section className="panel">
        <h2>Latest stay requests</h2>
        <DataTable
          columns={["Guest", "Hotel", "Date", "Status"]}
          rows={data.latestReservations.map((r) => [
            r.guestName,
            r.property?.name || "-",
            new Date(r.date).toLocaleString(),
            r.status,
          ])}
        />
        {!data.latestReservations.length && <EmptyState title="No reservations yet" text="Stay enquiries and booking requests will appear here." />}
      </section>
    </>
  );
}

function Hotels({ onError, user, mode }) {
  const isAdmin = user?.role === "admin";
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyHotel);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => api("/properties").then((data) => setItems(data.properties)).catch((err) => onError(err.message)).finally(() => setLoading(false));
  useEffect(() => {
    load();
  }, []);

  const canPublish = form.approvalStatus === "approved" && form.active && ["trial", "active"].includes(form.subscription?.status);
  const showEditor = mode === "enrollment" || !!editingId;
  const filteredItems = items.filter((item) => {
    if (mode === "approvals") return ["pending", "rejected"].includes(item.approvalStatus);
    if (mode === "subscriptions") return !["active", "trial"].includes(item.subscription?.status || "trial") || item.subscription?.plan;
    if (mode === "media") return true;
    return true;
  });
  const counts = {
    total: items.length,
    pending: items.filter((item) => item.approvalStatus === "pending").length,
    published: items.filter((item) => item.published).length,
    subscription: items.filter((item) => ["trial", "active"].includes(item.subscription?.status || "trial")).length,
  };

  async function save(event) {
    event.preventDefault();
    const payload = {
      ...form,
      vendorAccount: isAdmin ? form.vendorAccount : undefined,
      published: form.published && (isAdmin || canPublish),
    };
    try {
      if (editingId) await api(`/properties/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      else await api("/properties", { method: "POST", body: JSON.stringify(payload) });
      setForm(emptyHotel);
      setEditingId("");
      load();
    } catch (err) {
      onError(err.message);
    }
  }

  async function updateHotel(item, patch) {
    const payload = {
      ...item,
      ...patch,
      owner: item.owner?._id || item.owner,
      ownerDetails: item.ownerDetails || {},
      restaurant: item.restaurant || emptyHotel.restaurant,
      roomCategories: item.roomCategories || [],
      packages: item.packages || [],
      images: item.images || [],
      vendorAccount: undefined,
    };
    try {
      await api(`/properties/${item._id}`, { method: "PUT", body: JSON.stringify(payload) });
      load();
    } catch (err) {
      onError(err.message);
    }
  }

  async function remove(id) {
    if (!confirm("Delete this hotel listing?")) return;
    await api(`/properties/${id}`, { method: "DELETE" });
    load();
  }

  async function uploadImage(file, apply) {
    if (!file) return;
    const data = new FormData();
    data.append("image", file);
    const res = await api("/uploads", { method: "POST", body: data });
    apply(emptyImage(res.image.url, form.name));
  }

  function addRoom() {
    setForm({ ...form, roomCategories: [...(form.roomCategories || []), { ...emptyRoom }] });
  }

  function updateRoom(index, patch) {
    const rooms = [...(form.roomCategories || [])];
    rooms[index] = { ...rooms[index], ...patch };
    setForm({ ...form, roomCategories: rooms });
  }

  function addPackage() {
    setForm({ ...form, packages: [...(form.packages || []), { ...emptyPackage }] });
  }

  function updatePackage(index, patch) {
    const packages = [...(form.packages || [])];
    packages[index] = { ...packages[index], ...patch };
    setForm({ ...form, packages });
  }

  return (
    <>
    <section className="page-intro">
      <div>
        <p>{modeLabel(mode)}</p>
        <h2>{modeDescription(mode, isAdmin)}</h2>
      </div>
      <div className="intro-steps">
        <span>{counts.total} hotels</span>
        <span>{counts.pending} pending</span>
        <span>{counts.published} live</span>
        <span>{counts.subscription} subscribed</span>
      </div>
    </section>
    <div className="split-layout wide">
      {showEditor ? <section className="panel">
        <h2>{editingId ? "Edit complete hotel profile" : "Register a new stay hotel vendor"}</h2>
        <p className="panel-note">This captures the information required for vendor onboarding, later public hotel detail pages, and mobile app display.</p>
        <form className="form-grid" onSubmit={save}>
          <Field label="Hotel name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required />
          <label><span>Hotel type</span><select value={form.hotelType} onChange={(e) => setForm({ ...form, hotelType: e.target.value })}>
            {["Hotel", "Resort", "Lodge", "Homestay", "Guest House"].map((item) => <option key={item}>{item}</option>)}
          </select></label>
          <Field label="City" value={form.city} onChange={(value) => setForm({ ...form, city: value })} required />
          <Field label="District" value={form.district} onChange={(value) => setForm({ ...form, district: value })} />
          <Field label="State" value={form.state} onChange={(value) => setForm({ ...form, state: value })} />
          <Field label="Pincode" value={form.pincode} onChange={(value) => setForm({ ...form, pincode: value })} />
          <Field label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} required />
          <Field label="Email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} />
          <Field label="Contact person" value={form.contactPerson} onChange={(value) => setForm({ ...form, contactPerson: value })} />
          <Field label="Website" value={form.website} onChange={(value) => setForm({ ...form, website: value })} />
          <Field label="Check-in time" type="time" value={form.checkInTime} onChange={(value) => setForm({ ...form, checkInTime: value })} />
          <Field label="Check-out time" type="time" value={form.checkOutTime} onChange={(value) => setForm({ ...form, checkOutTime: value })} />
          <Field label="Google map link" value={form.googleMapLink} onChange={(value) => setForm({ ...form, googleMapLink: value })} />
          <Field label="Latitude" type="number" value={form.latitude || ""} onChange={(value) => setForm({ ...form, latitude: value })} />
          <Field label="Longitude" type="number" value={form.longitude || ""} onChange={(value) => setForm({ ...form, longitude: value })} />
          <label className="full"><span>Address</span><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
          <label className="full"><span>Description</span><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <Field className="full" label="Amenities, comma separated" value={(form.amenities || []).join(", ")} onChange={(value) => setForm({ ...form, amenities: splitText(value) })} />
          <Field className="full" label="Services, comma separated" value={(form.services || []).join(", ")} onChange={(value) => setForm({ ...form, services: splitText(value) })} />
          <div className="toggle-row full">
            <Check label="Parking" checked={form.parkingAvailable} onChange={(value) => setForm({ ...form, parkingAvailable: value })} />
            <Check label="WiFi" checked={form.wifiAvailable} onChange={(value) => setForm({ ...form, wifiAvailable: value })} />
            <Check label="AC" checked={form.acAvailable} onChange={(value) => setForm({ ...form, acAvailable: value })} />
            <Check label="Non-AC" checked={form.nonAcAvailable} onChange={(value) => setForm({ ...form, nonAcAvailable: value })} />
          </div>

          <SectionTitle title="Owner and vendor login" />
          <Field label="Owner name" value={form.ownerDetails?.name || ""} onChange={(value) => setForm({ ...form, ownerDetails: { ...form.ownerDetails, name: value } })} />
          <Field label="Owner phone" value={form.ownerDetails?.phone || ""} onChange={(value) => setForm({ ...form, ownerDetails: { ...form.ownerDetails, phone: value } })} />
          <Field label="Owner email" value={form.ownerDetails?.email || ""} onChange={(value) => setForm({ ...form, ownerDetails: { ...form.ownerDetails, email: value } })} />
          <Field label="Alternate phone" value={form.ownerDetails?.alternatePhone || ""} onChange={(value) => setForm({ ...form, ownerDetails: { ...form.ownerDetails, alternatePhone: value } })} />
          {isAdmin && (
            <>
              <Field label="Vendor login email" value={form.vendorAccount?.email || ""} onChange={(value) => setForm({ ...form, vendorAccount: { ...form.vendorAccount, email: value } })} />
              <Field label="Temporary password" value={form.vendorAccount?.password || ""} onChange={(value) => setForm({ ...form, vendorAccount: { ...form.vendorAccount, password: value } })} />
            </>
          )}

          <SectionTitle title="Hotel photos" />
          <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files[0], (img) => setForm({ ...form, images: [{ ...img, isPrimary: !form.images?.length }, ...(form.images || [])] }))} />
          <PhotoStrip images={form.images} />

          <SectionTitle title="Room categories and pricing" />
          {(form.roomCategories || []).map((room, index) => (
            <div className="nested-editor full" key={index}>
              <Field label="Category name" value={room.name} onChange={(value) => updateRoom(index, { name: value })} />
              <Field label="Room type" value={room.roomType} onChange={(value) => updateRoom(index, { roomType: value })} />
              <Field label="Occupancy" type="number" value={room.occupancy} onChange={(value) => updateRoom(index, { occupancy: value })} />
              <Field label="Bed type" value={room.bedType} onChange={(value) => updateRoom(index, { bedType: value })} />
              <Field label="Room size" value={room.roomSize} onChange={(value) => updateRoom(index, { roomSize: value })} />
              <label><span>AC type</span><select value={room.acType} onChange={(e) => updateRoom(index, { acType: e.target.value })}>
                {["AC", "Non-AC", "Both"].map((item) => <option key={item}>{item}</option>)}
              </select></label>
              <Field label="Price per night" type="number" value={room.pricePerNight} onChange={(value) => updateRoom(index, { pricePerNight: value })} />
              <Field label="Discount price" type="number" value={room.discountPrice} onChange={(value) => updateRoom(index, { discountPrice: value })} />
              <Field className="full" label="Tax details" value={room.taxDetails} onChange={(value) => updateRoom(index, { taxDetails: value })} />
              <Field className="full" label="Room amenities" value={(room.amenities || []).join(", ")} onChange={(value) => updateRoom(index, { amenities: splitText(value) })} />
              <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files[0], (img) => updateRoom(index, { photos: [img, ...(room.photos || [])] }))} />
              <button type="button" className="ghost-btn" onClick={() => setForm({ ...form, roomCategories: form.roomCategories.filter((_, i) => i !== index) })}>Remove room</button>
              <PhotoStrip images={room.photos} />
            </div>
          ))}
          <button type="button" className="ghost-btn" onClick={addRoom}>Add room category</button>

          <SectionTitle title="Restaurant service, if available" />
          <Check className="full" label="Restaurant available" checked={form.restaurant?.available} onChange={(value) => setForm({ ...form, restaurant: { ...form.restaurant, available: value } })} />
          {form.restaurant?.available && (
            <>
              <Field label="Restaurant name" value={form.restaurant.name} onChange={(value) => setForm({ ...form, restaurant: { ...form.restaurant, name: value } })} />
              <Field label="Cuisine" value={form.restaurant.cuisine} onChange={(value) => setForm({ ...form, restaurant: { ...form.restaurant, cuisine: value } })} />
              <Field label="Timings" value={form.restaurant.timings} onChange={(value) => setForm({ ...form, restaurant: { ...form.restaurant, timings: value } })} />
              <label className="full"><span>Restaurant description</span><textarea value={form.restaurant.description} onChange={(e) => setForm({ ...form, restaurant: { ...form.restaurant, description: e.target.value } })} /></label>
              <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files[0], (img) => setForm({ ...form, restaurant: { ...form.restaurant, photos: [img, ...(form.restaurant.photos || [])] } }))} />
              <PhotoStrip images={form.restaurant.photos} />
            </>
          )}

          <SectionTitle title="Packages and offers" />
          {(form.packages || []).map((pkg, index) => (
            <div className="nested-editor full" key={index}>
              <Field label="Package name" value={pkg.name} onChange={(value) => updatePackage(index, { name: value })} />
              <Field label="Package price" type="number" value={pkg.price} onChange={(value) => updatePackage(index, { price: value })} />
              <Field label="Valid from" type="date" value={toDateInput(pkg.validityStart)} onChange={(value) => updatePackage(index, { validityStart: value })} />
              <Field label="Valid to" type="date" value={toDateInput(pkg.validityEnd)} onChange={(value) => updatePackage(index, { validityEnd: value })} />
              <label className="full"><span>Description</span><textarea value={pkg.description} onChange={(e) => updatePackage(index, { description: e.target.value })} /></label>
              <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files[0], (img) => updatePackage(index, { photos: [img, ...(pkg.photos || [])] }))} />
              <button type="button" className="ghost-btn" onClick={() => setForm({ ...form, packages: form.packages.filter((_, i) => i !== index) })}>Remove package</button>
              <PhotoStrip images={pkg.photos} />
            </div>
          ))}
          <button type="button" className="ghost-btn" onClick={addPackage}>Add package</button>

          {isAdmin && (
            <>
              <SectionTitle title="Approval, subscription, publishing" />
              <label><span>Approval status</span><select value={form.approvalStatus} onChange={(e) => setForm({ ...form, approvalStatus: e.target.value })}>
                {["draft", "pending", "approved", "rejected"].map((item) => <option key={item}>{item}</option>)}
              </select></label>
              <label><span>Subscription plan</span><select value={form.subscription?.plan || "basic"} onChange={(e) => setForm({ ...form, subscription: { ...form.subscription, plan: e.target.value } })}>
                {["free", "basic", "premium", "enterprise"].map((item) => <option key={item}>{item}</option>)}
              </select></label>
              <label><span>Subscription status</span><select value={form.subscription?.status || "trial"} onChange={(e) => setForm({ ...form, subscription: { ...form.subscription, status: e.target.value } })}>
                {["trial", "active", "expired", "paused", "cancelled"].map((item) => <option key={item}>{item}</option>)}
              </select></label>
              <Field label="Subscription start" type="date" value={toDateInput(form.subscription?.startDate)} onChange={(value) => setForm({ ...form, subscription: { ...form.subscription, startDate: value } })} />
              <Field label="Subscription end" type="date" value={toDateInput(form.subscription?.endDate)} onChange={(value) => setForm({ ...form, subscription: { ...form.subscription, endDate: value } })} />
              <Check label="Active listing" checked={form.active} onChange={(value) => setForm({ ...form, active: value })} />
              <Check label="Featured" checked={form.featured} onChange={(value) => setForm({ ...form, featured: value })} />
            </>
          )}
          <Check className="full" label="Published on Hotels & Stays" checked={form.published} onChange={(value) => setForm({ ...form, published: value })} />
          <label className="full"><span>Approval notes</span><textarea value={form.approvalNotes || ""} onChange={(e) => setForm({ ...form, approvalNotes: e.target.value })} disabled={!isAdmin} /></label>
          {!canPublish && <div className="hint full">Publishing requires admin approval, an active listing, and trial or active subscription.</div>}
          <button>{editingId ? "Update hotel" : "Enroll hotel"}</button>
          {editingId && <button type="button" className="ghost-btn" onClick={() => { setEditingId(""); setForm(emptyHotel); }}>Cancel edit</button>}
        </form>
      </section> : <section className="panel">
        <h2>{modePanelTitle(mode, isAdmin)}</h2>
        {mode === "listings" && (
          <RegistryTable
            hotels={filteredItems}
            onEdit={(item) => {
              setEditingId(item._id);
              setForm({ ...emptyHotel, ...item, vendorAccount: { name: "", email: "", phone: "", password: "" } });
            }}
            onToggle={(item, patch) => updateHotel(item, patch)}
            isAdmin={isAdmin}
          />
        )}
        {mode === "approvals" && (
          <ApprovalQueue
            hotels={filteredItems}
            onEdit={(item) => {
              setEditingId(item._id);
              setForm({ ...emptyHotel, ...item, vendorAccount: { name: "", email: "", phone: "", password: "" } });
            }}
            onAction={(item, patch) => updateHotel(item, patch)}
          />
        )}
        {mode === "subscriptions" && (
          <SubscriptionRegister
            hotels={filteredItems}
            onEdit={(item) => {
              setEditingId(item._id);
              setForm({ ...emptyHotel, ...item, vendorAccount: { name: "", email: "", phone: "", password: "" } });
            }}
            onChange={(item, subscription) => updateHotel(item, { subscription })}
          />
        )}
        {mode === "media" && (
          <MediaRegister
            hotels={filteredItems}
            onEdit={(item) => {
              setEditingId(item._id);
              setForm({ ...emptyHotel, ...item, vendorAccount: { name: "", email: "", phone: "", password: "" } });
            }}
          />
        )}
        {!["listings", "approvals", "subscriptions", "media"].includes(mode) && (
          <EmptyState title="Select your hotel" text="Choose your assigned hotel from the list to update profile, rooms, photos, pricing, packages or restaurant details." />
        )}
      </section>}

      <section className="panel">
        <h2>{listTitle(mode, isAdmin)}</h2>
        {loading && <Skeleton title="Loading hotels" />}
        {!loading && !filteredItems.length && <EmptyState title="No hotels here yet" text={isAdmin ? "Use New Vendor Enrollment to create a complete stay hotel profile." : "Your hotel will appear here after admin enrollment."} />}
        <div className="cards-list">
          {filteredItems.map((item) => (
            <article className="mini-card hotel-card" key={item._id}>
              <img src={safeImage(item.images?.[0]?.url)} alt="" />
              <div>
                <strong>{item.name}</strong>
                <p>{item.hotelType} - {item.city}</p>
                <small>{item.approvalStatus} - {item.published ? "published" : "unpublished"} - {item.subscription?.status || "trial"}</small>
              </div>
              <div className="row-actions">
                <button onClick={() => {
                  setEditingId(item._id);
                  setForm({ ...emptyHotel, ...item, vendorAccount: { name: "", email: "", phone: "", password: "" } });
                }}>Edit</button>
                {mode === "approvals" && isAdmin && <button onClick={() => updateHotel(item, { approvalStatus: "approved", active: true })}>Approve</button>}
                {mode === "subscriptions" && isAdmin && <button onClick={() => updateHotel(item, { subscription: { ...(item.subscription || {}), status: "active" } })}>Activate</button>}
                {isAdmin && <button className="danger" onClick={() => remove(item._id)}>Delete</button>}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
    </>
  );
}

function RegistryTable({ hotels, onEdit, onToggle, isAdmin }) {
  if (!hotels.length) return <EmptyState title="No hotel listings yet" text="Enrolled hotels will appear here with owner, location, approval, subscription and publishing state." />;

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Hotel</th>
            <th>Owner</th>
            <th>Location</th>
            <th>Approval</th>
            <th>Subscription</th>
            <th>Published</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {hotels.map((hotel) => (
            <tr key={hotel._id}>
              <td><strong>{hotel.name}</strong><small>{hotel.hotelType}</small></td>
              <td>{hotel.ownerDetails?.name || hotel.owner?.name || "-"}</td>
              <td>{hotel.city}{hotel.district ? `, ${hotel.district}` : ""}</td>
              <td><StatusBadge value={hotel.approvalStatus} /></td>
              <td>{hotel.subscription?.plan || "basic"} / {hotel.subscription?.status || "trial"}</td>
              <td>{hotel.published ? "Live" : "Hidden"}</td>
              <td className="table-actions">
                <button onClick={() => onEdit(hotel)}>Open</button>
                {isAdmin && <button onClick={() => onToggle(hotel, { published: !hotel.published })}>{hotel.published ? "Unpublish" : "Publish"}</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ApprovalQueue({ hotels, onEdit, onAction }) {
  if (!hotels.length) return <EmptyState title="No approvals waiting" text="Pending and rejected listings will appear here for verification." />;

  return (
    <div className="workflow-list">
      {hotels.map((hotel) => (
        <article className="workflow-card" key={hotel._id}>
          <img src={safeImage(hotel.images?.[0]?.url)} alt="" />
          <div>
            <div className="workflow-head">
              <strong>{hotel.name}</strong>
              <StatusBadge value={hotel.approvalStatus} />
            </div>
            <p>{hotel.city} - {hotel.hotelType} - Owner: {hotel.ownerDetails?.name || hotel.owner?.name || "-"}</p>
            <ul>
              <li>{hotel.roomCategories?.length || 0} room categories</li>
              <li>{hotel.images?.length || 0} hotel photos</li>
              <li>Restaurant {hotel.restaurant?.available ? "available" : "not available"}</li>
              <li>Subscription {hotel.subscription?.status || "trial"}</li>
            </ul>
            <div className="row-actions">
              <button onClick={() => onAction(hotel, { approvalStatus: "approved", approvalNotes: "Approved by admin", active: true })}>Approve</button>
              <button className="ghost-btn" onClick={() => onEdit(hotel)}>Review full profile</button>
              <button className="danger" onClick={() => onAction(hotel, { approvalStatus: "rejected", published: false })}>Reject</button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function SubscriptionRegister({ hotels, onEdit, onChange }) {
  if (!hotels.length) return <EmptyState title="No subscription records yet" text="Every enrolled hotel will show its plan, dates and subscription state here." />;

  return (
    <div className="subscription-grid">
      {hotels.map((hotel) => (
        <article className="subscription-card" key={hotel._id}>
          <div>
            <strong>{hotel.name}</strong>
            <p>{hotel.ownerDetails?.name || hotel.owner?.name || "-"} - {hotel.city}</p>
          </div>
          <label>
            <span>Plan</span>
            <select value={hotel.subscription?.plan || "basic"} onChange={(e) => onChange(hotel, { ...(hotel.subscription || {}), plan: e.target.value })}>
              {["free", "basic", "premium", "enterprise"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span>Status</span>
            <select value={hotel.subscription?.status || "trial"} onChange={(e) => onChange(hotel, { ...(hotel.subscription || {}), status: e.target.value })}>
              {["trial", "active", "expired", "paused", "cancelled"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <p className="sub-note">Start: {toDateInput(hotel.subscription?.startDate) || "-"} | End: {toDateInput(hotel.subscription?.endDate) || "-"}</p>
          <button onClick={() => onEdit(hotel)}>Edit dates and notes</button>
        </article>
      ))}
    </div>
  );
}

function MediaRegister({ hotels, onEdit }) {
  if (!hotels.length) return <EmptyState title="No media records yet" text="Hotels, room categories, restaurant photos and packages will be tracked here." />;

  return (
    <div className="media-grid">
      {hotels.map((hotel) => (
        <article className="media-card" key={hotel._id}>
          <img src={safeImage(hotel.images?.[0]?.url)} alt="" />
          <div>
            <strong>{hotel.name}</strong>
            <p>{hotel.images?.length || 0} hotel photos</p>
            <p>{hotel.roomCategories?.length || 0} room categories with {(hotel.roomCategories || []).reduce((sum, room) => sum + (room.photos?.length || 0), 0)} room photos</p>
            <p>{hotel.packages?.length || 0} packages / offers</p>
            <p>{hotel.restaurant?.photos?.length || 0} restaurant photos</p>
            <button onClick={() => onEdit(hotel)}>Manage media and rooms</button>
          </div>
        </article>
      ))}
    </div>
  );
}

function StatusBadge({ value }) {
  return <span className={`status-badge ${value || "draft"}`}>{value || "draft"}</span>;
}

function Reservations({ onError }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = () => api("/reservations").then((data) => setItems(data.reservations)).catch((err) => onError(err.message)).finally(() => setLoading(false));
  useEffect(() => {
    load();
  }, []);

  async function setStatus(id, status) {
    await api(`/reservations/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
    load();
  }

  return (
    <section className="panel">
      <h2>Stay enquiries and reservations</h2>
      {loading && <Skeleton title="Loading reservations" />}
      {!loading && !items.length && <EmptyState title="No reservations yet" text="Public hotel booking requests will show here with status controls." />}
      <div className="reservation-list">
        {items.map((item) => (
          <article className="reservation-row" key={item._id}>
            <div>
              <strong>{item.guestName}</strong>
              <p>{item.property?.name} - {item.kind} - {new Date(item.date).toLocaleDateString()} {item.time}</p>
            </div>
            <select value={item.status} onChange={(e) => setStatus(item._id, e.target.value)}>
              <option value="new">New</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
              <option value="completed">Completed</option>
            </select>
          </article>
        ))}
      </div>
    </section>
  );
}

function ContentEditor({ onError }) {
  const [form, setForm] = useState({ title: "", subtitle: "" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api("/content")
      .then((data) => {
        const hero = data.content.find((item) => item.key === "hotelsStaysHero");
        if (hero) setForm({ title: hero.title, subtitle: hero.subtitle });
      })
      .catch((err) => onError(err.message));
  }, [onError]);

  async function save(event) {
    event.preventDefault();
    await api("/content/hotelsStaysHero", { method: "PUT", body: JSON.stringify(form) });
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  }

  return (
    <section className="panel">
      <h2>Hotels & Stays public hero</h2>
      <form className="form-grid" onSubmit={save}>
        <Field label="Hero title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} />
        <label className="full"><span>Hero subtitle</span><textarea value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></label>
        <button>Save content</button>
        {saved && <div className="success">Saved. The public Hotels & Stays API can use this content.</div>}
      </form>
    </section>
  );
}

function Field({ label, value, onChange, type = "text", required = false, className = "" }) {
  return (
    <label className={className}>
      <span>{label}</span>
      <input type={type} value={value ?? ""} onChange={(e) => onChange(e.target.value)} required={required} />
    </label>
  );
}

function Check({ label, checked, onChange, className = "" }) {
  return (
    <label className={`check ${className}`}>
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function SectionTitle({ title }) {
  return <h3 className="section-title">{title}</h3>;
}

function PhotoStrip({ images = [] }) {
  if (!images.length) return null;
  return (
    <div className="image-preview full">
      {images.map((img, index) => <img src={safeImage(img.url)} alt="" key={`${img.url}-${index}`} />)}
    </div>
  );
}

function EmptyState({ title, text }) {
  return <div className="empty-state"><strong>{title}</strong><p>{text}</p></div>;
}

function Skeleton({ title }) {
  return <div className="skeleton"><span>{title}</span><i /><i /><i /></div>;
}

function Stat({ label, value }) {
  return <article className="stat-card"><span>{label}</span><strong>{value}</strong></article>;
}

function DataTable({ columns, rows }) {
  return (
    <table>
      <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody>
    </table>
  );
}

function splitText(value) {
  return String(value || "").split(",").map((item) => item.trim()).filter(Boolean);
}

function titleCase(value) {
  return value.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

function toDateInput(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function groupNav(nav) {
  return nav.reduce((groups, item) => {
    const existing = groups.find(([group]) => group === item.group);
    if (existing) existing[1].push(item);
    else groups.push([item.group, [item]]);
    return groups;
  }, []);
}

function modeLabel(mode) {
  return {
    enrollment: "Vendor enrollment",
    listings: "Hotel master data",
    approvals: "Admin approval workflow",
    subscriptions: "Subscription management",
    media: "Photos, rooms and packages",
  }[mode] || "Hotel management";
}

function modeDescription(mode, isAdmin) {
  if (!isAdmin) return "Update your assigned hotel information, room pricing, photos, packages and restaurant service details.";
  return {
    enrollment: "Create the vendor login and capture full hotel, owner, room, pricing, subscription and approval details.",
    listings: "Review every stay hotel profile that can later power AndhraYatri.com and the mobile app.",
    approvals: "Approve, reject, activate, deactivate, publish or unpublish listings after profile verification.",
    subscriptions: "Track vendor plans, active dates, expiry states and subscription notes.",
    media: "Maintain hotel photos, room category photos, restaurant photos and package images.",
  }[mode] || "Manage the Hotels & Stays vendor system.";
}

function listTitle(mode, isAdmin) {
  if (!isAdmin) return "My assigned hotel listings";
  return {
    enrollment: "Recently enrolled hotels",
    listings: "All hotel vendor listings",
    approvals: "Listings waiting for approval action",
    subscriptions: "Subscription register",
    media: "Hotel media and room content",
  }[mode] || "Hotel vendor listings";
}

function modePanelTitle(mode, isAdmin) {
  if (!isAdmin) return "Vendor profile workspace";
  return {
    listings: "Hotel registry and publishing controls",
    approvals: "Verification checklist and approval actions",
    subscriptions: "Plan, billing status and validity controls",
    media: "Photo, room and package content audit",
  }[mode] || "Hotel management workspace";
}
