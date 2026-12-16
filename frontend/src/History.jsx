import { useEffect, useState } from "react";

function History() {
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:3000/api/measurements")
      .then((response) => response.json())
      .then((data) => setMeasurements(data))
      .catch((error) => console.log("Erreur :", error))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="control">
      <h2>Measurement History</h2>

      {loading ? (
        <p>Loading...</p>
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
                  {new Date(item.createdAt).toLocaleString()}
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
