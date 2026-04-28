// Reusable Summary Card Component
const SummaryCard = ({ title, amount, type, icon }) => {
  const getTypeColor = () => {
    switch (type) {
      case 'income': return '#10b981';
      case 'expense': return '#ef4444';
      case 'balance': return '#3b82f6';
      default: return '#6b7280';
    }
  };

  return (
    <div style={styles.summaryCard}>
      <div style={styles.cardHeader}>
        <span style={styles.cardTitle}>{title}</span>
        <span style={{ ...styles.cardIcon, backgroundColor: getTypeColor() + '20', color: getTypeColor() }}>
          {icon}
        </span>
      </div>
      <div style={{ ...styles.cardAmount, color: getTypeColor() }}>
        {amount}
      </div>
    </div>
  );
};

// Pie Chart Component for Category Breakdown
const CategoryPieChart = ({ data }) => {
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];
  
  if (!data || data.length === 0) {
    return <div style={styles.noData}>No expense data to display</div>;
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);
  
  return (
    <div style={styles.chartContainer}>
      <h3 style={styles.chartTitle}>Category Breakdown</h3>
      <div style={styles.pieWrapper}>
        <svg viewBox="0 0 200 200" style={styles.pieSvg}>
          {data.map((item, index) => {
            const startAngle = data.slice(0, index).reduce((sum, d) => sum + (d.value / total) * 360, 0);
            const endAngle = startAngle + (item.value / total) * 360;
            const largeArc = (item.value / total) * 360 > 180 ? 1 : 0;
            
            const start = polarToCartesian(100, 100, 80, startAngle);
            const end = polarToCartesian(100, 100, 80, endAngle);
            
            return (
              <path
                key={item.name}
                d={`M 100 100 L ${start.x} ${start.y} A 80 80 0 ${largeArc} 1 ${end.x} ${end.y} Z`}
                fill={colors[index % colors.length]}
                style={styles.pieSlice}
              />
            );
          })}
          <circle cx="100" cy="100" r="50" fill="white" />
        </svg>
        <div style={styles.pieLegend}>
          {data.map((item, index) => (
            <div key={item.name} style={styles.legendItem}>
              <span style={{ ...styles.legendColor, backgroundColor: colors[index % colors.length] }} />
              <span style={styles.legendLabel}>{item.name}</span>
              <span style={styles.legendValue}>{Math.round((item.value / total) * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Line Chart Component for Monthly Trend
const MonthlyTrendChart = ({ data }) => {
  if (!data || data.length === 0) {
    return <div style={styles.noData}>No expense data to display</div>;
  }

  const maxAmount = Math.max(...data.map(d => d.amount));
  const height = 150;
  const width = 400;
  const padding = 40;

  const points = data.map((item, index) => {
    const x = padding + (index / (data.length - 1)) * (width - padding * 2);
    const y = height - padding - (item.amount / maxAmount) * (height - padding * 2);
    return { x, y, ...item };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div style={styles.chartContainer}>
      <h3 style={styles.chartTitle}>Monthly Trend</h3>
      <svg viewBox={`0 0 ${width} ${height}`} style={styles.lineSvg}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
          <line
            key={i}
            x1={padding}
            y1={padding + (height - padding * 2) * ratio}
            x2={width - padding}
            y2={padding + (height - padding * 2) * ratio}
            stroke="#e5e7eb"
            strokeWidth="1"
          />
        ))}
        {/* Line */}
        <path
          d={pathD}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Area under line */}
        <path
          d={`${pathD} L ${points[points.length - 1]?.x || width - padding} ${height - padding} L ${padding} ${height - padding} Z`}
          fill="url(#gradient)"
          opacity="0.2"
        />
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Points */}
        {points.map((point, i) => (
          <g key={i}>
            <circle cx={point.x} cy={point.y} r="5" fill="#3b82f6" stroke="white" strokeWidth="2" />
            <text x={point.x} y={height - 10} textAnchor="middle" fontSize="10" fill="#6b7280">
              {point.month}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

// Helper function for pie chart
function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  };
}