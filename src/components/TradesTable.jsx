export default function TradesTable({ trades }) {
  return (
    <div style={{ marginTop: 20 }}>
      <h3>Recent Trades</h3>

      <table style={styles.table}>
        <thead>
          <tr>
            <th>Date</th>
            <th>Action</th>
            <th>Symbol</th>
            <th>Price</th>
            <th>PnL</th>
          </tr>
        </thead>

        <tbody>
          {trades.map((t, i) => (
            <tr key={i}>
              <td>{t.trade_date}</td>
              <td>{t.action}</td>
              <td>{t.symbol}</td>
              <td>{t.price?.toFixed?.(2)}</td>
              <td style={{ color: t.pnl >= 0 ? "lime" : "red" }}>
                {t.pnl?.toFixed?.(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles = {
  table: {
    width: "100%",
    borderCollapse: "collapse",
    color: "white",
  },
};