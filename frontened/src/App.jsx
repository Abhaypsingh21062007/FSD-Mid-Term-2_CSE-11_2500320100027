import { useEffect, useState } from "react";

export default function App() {
  const [status, setStatus] = useState("Checking the backend...");

  useEffect(() => {
    fetch("/api/rooms")
      .then(response => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(rooms => setStatus("Total rooms: " + rooms.length))
      .catch(() => setStatus("Start the Express server on port 3000 and refresh."));
  }, []);

  return (
    <main>
      <small>FSD / MID-TERM 2</small>
      <h1>Hotel rooms</h1>
      <p role="status">{status}</p>
    </main>
  );
}
