import { useEffect, useState } from "react";

function Icon({ name }) {
  const paths = {
    bookings: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5",
    hotel: "M2 21h20M5 21V3h14v18M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-6h4v6",
    rooms: "M2 19V9a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10M2 17h20M2 13h20M6 13v-3h4v3m4 0v-3h4v3",
    customers: "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M16 4a3.5 3.5 0 0 1 0 7m1 3a5 5 0 0 1 5 5v2"
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}

export default function App() {
  const [page, setPage] = useState("rooms");
  return <>
    <header><nav>
      <strong><Icon name="hotel" /> Hotel Manager</strong>
      {["rooms", "customers", "bookings"].map(name =>
        <button key={name} aria-pressed={page === name} onClick={() => setPage(name)}>
          <Icon name={name} />{name}
        </button>
      )}
    </nav></header>
    {page === "bookings" ? <Bookings /> : <Directory key={page} page={page} />}
  </>;
}

async function request(url, method = "GET", data) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const result = await response.json().catch(() => {
    throw new Error("Check that the hotel backend is running on port 3000.");
  });
  if (!response.ok) throw new Error(result.message || "Request failed");
  return result;
}

function Bookings() {
  const [rooms, setRooms] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    Promise.all([request("/api/rooms"), request("/api/customers"), request("/api/bookings")])
      .then(([rooms, customers, bookings]) => {
        setRooms(rooms.filter(room => room.status === "available"));
        setCustomers(customers);
        setBookings(bookings);
      })
      .catch(err => setError(err.message))
      .finally(() => setBusy(false));
  }, []);

  async function createBooking(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    data.numberOfGuests = Number(data.numberOfGuests);
    setBusy(true);
    setError("");
    try {
      const booking = await request("/api/bookings", "POST", data);
      setBookings([booking, ...bookings]);
      form.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelBooking(id) {
    if (!window.confirm("Cancel this booking?")) return;
    setBusy(true);
    setError("");
    try {
      const updated = await request("/api/bookings/" + id + "/cancel", "PUT");
      setBookings(bookings.map(b => b._id === id ? updated : b));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <main>
    <h1>Bookings</h1>
    {error && <p role="alert">{error}</p>}
    <div className="layout">
      <form onSubmit={createBooking}>
        <h2>New booking</h2>
        <fieldset disabled={busy}>
          <label className="full">Customer
            <select name="customerId" required>
              <option value="">{customers.length ? "Select customer" : "Add a customer first"}</option>
              {customers.map(c => <option key={c._id} value={c._id}>{c.customerName} · {c.phone}</option>)}
            </select>
          </label>
          <label className="full">Room
            <select name="roomId" required>
              <option value="">{rooms.length ? "Select room" : "No available rooms"}</option>
              {rooms.map(r => <option key={r._id} value={r._id}>{r.roomNumber} · ₹{r.pricePerNight}/night · Max {r.capacity}</option>)}
            </select>
          </label>
          <label>Check-in<input type="date" name="checkInDate" required /></label>
          <label>Check-out<input type="date" name="checkOutDate" required /></label>
          <label className="full">Guests<input type="number" name="numberOfGuests" min="1" defaultValue="1" required /></label>
          <button className="primary full" disabled={!rooms.length || !customers.length}>Create booking</button>
        </fieldset>
      </form>
      <section>
        <h2>All bookings <span>{bookings.length}</span></h2>
        {!bookings.length && !error && <div className="empty"><Icon name="bookings" />{busy ? "Loading…" : "No bookings yet"}</div>}
        {bookings.map(b => <article key={b._id}>
          <div>
            <b>{b.customerId?.customerName || "Deleted customer"}</b>
            <span className={b.bookingStatus === "Cancelled" ? "maintenance" : ""}>{b.bookingStatus}</span>
            <p>Room {b.roomId?.roomNumber || "removed"} · Guests {b.numberOfGuests} · ₹{b.totalAmount.toLocaleString("en-IN")}</p>
            <small>{b.checkInDate.slice(0, 10)} to {b.checkOutDate.slice(0, 10)}</small>
          </div>
          {b.bookingStatus === "Confirmed" && <div className="actions">
            <button disabled={busy} onClick={() => cancelBooking(b._id)}>Cancel booking</button>
          </div>}
        </article>)}
      </section>
    </div>
  </main>;
}

function Directory({ page }) {
  const rooms = page === "rooms";
  const item = rooms ? "room" : "customer";
  const api = "/api/" + page;
  const [records, setRecords] = useState([]);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    request(api).then(setRecords).catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [api]);

  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    if (rooms) {
      data.pricePerNight = Number(data.pricePerNight);
      data.capacity = Number(data.capacity);
      data.amenities = data.amenities.split(",").map(s => s.trim()).filter(Boolean);
    }
    setBusy(true);
    setError("");
    try {
      if (edit) {
        const updated = await request(api + "/" + edit._id, "PUT", data);
        setRecords(records.map(row => row._id === edit._id ? updated : row));
        setEdit(null);
      } else {
        const added = await request(api, "POST", data);
        setRecords([...records, added]);
        form.reset();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(row) {
    const name = rooms ? "room " + row.roomNumber : row.customerName;
    if (!window.confirm("Delete " + name + "?")) return;
    setBusy(true);
    setError("");
    try {
      await request(api + "/" + row._id, "DELETE");
      setRecords(records.filter(r => r._id !== row._id));
      if (edit?._id === row._id) setEdit(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <main>
    <h1>{rooms ? "Rooms" : "Customers"}</h1>
    {error && <p role="alert">{error}</p>}
    <div className="layout">
      <form key={edit?._id || "new"} onSubmit={save}>
        <h2>{edit ? "Edit " : "Add "}{item}</h2>
        <fieldset disabled={busy || loading}>
          {rooms ? <>
            <label>Room number<input name="roomNumber" required placeholder="101" defaultValue={edit?.roomNumber} /></label>
            <label>Room type<select name="roomType" defaultValue={edit?.roomType}>
              <option value="single">Single</option><option value="double">Double</option><option value="triple">Triple</option>
            </select></label>
            <label>Price per night (₹)<input name="pricePerNight" type="number" min="0" step="0.01" required placeholder="1500" defaultValue={edit?.pricePerNight} /></label>
            <label>Capacity<input name="capacity" type="number" min="1" required defaultValue={edit?.capacity ?? 1} /></label>
            <label className="full">Amenities (comma-separated)<input name="amenities" placeholder="WiFi, AC, TV" defaultValue={edit?.amenities?.join(", ")} /></label>
            <label className="full">Status<select name="status" defaultValue={edit?.status}>
              <option value="available">Available</option><option value="maintenance">Maintenance</option>
            </select></label>
          </> : <>
            <label className="full">Full name<input name="customerName" required defaultValue={edit?.customerName} /></label>
            <label className="full">Email<input type="email" name="email" required defaultValue={edit?.email} /></label>
            <label className="full">Phone<input type="tel" name="phone" required defaultValue={edit?.phone} /></label>
            <label className="full">Address<input name="address" required defaultValue={edit?.address} /></label>
            <label className="full">ID proof type<select name="idProofType" defaultValue={edit?.idProofType}>
              <option>Aadhaar</option><option>Passport</option><option>Driving Licence</option>
            </select></label>
          </>}
          <button className="primary full">{edit ? "Save changes" : "+ Add " + item}</button>
          {edit && <button type="button" className="full" onClick={() => {setEdit(null); setError("");}}>Cancel</button>}
        </fieldset>
      </form>
      <section>
        <h2>All {page} <span>{records.length}</span></h2>
        {loading ? <p>Loading…</p> : !records.length && !error &&
          <div className="empty"><Icon name={page} /><b>No {page} yet</b>Use the form to add your first {item}.</div>}
        {records.map(row => <article key={row._id}>
          {rooms ? <div>
            <b>Room {row.roomNumber}</b> <span className={row.status}>{row.status}</span>
            <p>{row.roomType} · Capacity {row.capacity} · ₹{row.pricePerNight.toLocaleString("en-IN")} / night</p>
            <small>{row.amenities?.join(", ")}</small>
          </div> : <div>
            <b>{row.customerName}</b>
            <p>{row.email} · {row.phone}</p>
            <small>{row.address} · {row.idProofType}</small>
          </div>}
          <div className="actions">
            <button disabled={busy} onClick={() => {
              setEdit(row);
              setError("");
              window.scrollTo(0, 0);
            }}>Edit</button>
            <button disabled={busy} onClick={() => remove(row)}>Delete</button>
          </div>
        </article>)}
      </section>
    </div>
  </main>;
}
