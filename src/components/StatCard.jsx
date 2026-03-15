export default function StatCard({ title, value }) {
  return (
    <div style={styles.card}>
      <div style={styles.title}>{title}</div>
      <div style={styles.value}>{value}</div>
    </div>
  );
}

const styles = {
  card: {
    background: "#111",
    padding: "16px",
    borderRadius: "12px",
    color: "white",
    minWidth: "160px",
  },
  title: {
    fontSize: "12px",
    opacity: 0.7,
  },
  value: {
    fontSize: "22px",
    fontWeight: "bold",
    marginTop: "6px",
  },
};