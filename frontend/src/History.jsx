import { useEffect, useState } from "react";

function History() {
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("aquaToken");

    if (!token) {
      setError("Please login first.");
      setLoading(false);
      return;
    }

    fetch("http://localhost:3000/api/measurements", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP Error: ${response.status}`);
        }

        return response.json();
      })
      .then((data) => {
        setMeasurements(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.log("Erreur History:", err);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="control">
      <h2>Measurement History</h2>

      {loading ? (
        <p>Loading...</p>
      ) : error ? (
        <p>{error}</p>
      ) : measurements.length === 0 ? (
        <p>No measurements available</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Water Level</th>
              <th>Pump</th>
              <th>Source</th>
              <th>Date</th>
            </tr>
          </thead>

          <tbody>
            {measurements.map((item) => (
              <tr key={item._id}>
                <td>{item.waterLevel}%</td>
                <td>{item.pumpState}</td>
                <td>{item.source}</td>
                <td>
                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleString()
                    : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default History;
