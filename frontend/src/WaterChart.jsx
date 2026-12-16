import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

function WaterChart() {
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getMeasurements = async () => {
      try {
        const response = await fetch(
          "http://localhost:3000/api/measurements"
        );

        if (!response.ok) {
          throw new Error("Erreur API");
        }

        const result = await response.json();

        const formattedData = result
          .slice()
          .reverse()
          .map((item) => ({
            date: new Date(item.createdAt).toLocaleTimeString(),
            waterLevel: item.waterLevel
          }));

        setMeasurements(formattedData);
      } catch (error) {
        console.error("Erreur graphique :", error);
      } finally {
        setLoading(false);
      }
    };

    getMeasurements();

    const interval = setInterval(getMeasurements, 5000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <p>Chargement du graphique...</p>;
  }

  return (
    <section className="control">
      <h2>Water Level Evolution</h2>
      <p>Evolution du niveau d'eau en fonction du temps</p>

      {measurements.length === 0 ? (
        <p>Aucune mesure disponible</p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={measurements}>
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="date" />

            <YAxis
              domain={[0, 100]}
              label={{
                value: "Water Level (%)",
                angle: -90,
                position: "insideLeft"
              }}
            />

            <Tooltip />
            <Legend />

            <Line
              type="monotone"
              dataKey="waterLevel"
              name="Water Level (%)"
              stroke="#2563eb"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}

export default WaterChart;
