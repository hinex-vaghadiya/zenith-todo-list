import React, { useState, useEffect } from 'react';
import { Doughnut, Bar } from 'react-chartjs-2';
import { 
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title 
} from 'chart.js';
import { 
  TrendingDown, Award, Flame, Compass, Hourglass, Brain, RefreshCcw, Sparkles 
} from 'lucide-react';
import { api } from '../../utils/api';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const DashboardView = ({ user, tasks }) => {
  const [heatmap, setHeatmap] = useState([]);
  const [punctuality, setPunctuality] = useState(null);
  const [focusStats, setFocusStats] = useState(null);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const [hMap, pMetrics, fStats, listIns] = await Promise.all([
          api.analytics.getHeatmap(),
          api.analytics.getPunctuality(),
          api.analytics.getFocusStats(),
          api.analytics.getInsights()
        ]);
        setHeatmap(hMap);
        setPunctuality(pMetrics);
        setFocusStats(fStats);
        setInsights(listIns);
      } catch (err) {
        console.error('[Analytics Load Error]:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [tasks]);

  const renderYearlyHeatmap = () => {
    const year = selectedYear;
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31);
    const daysInYear = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
    
    // Pad the beginning so the grid aligns with days of the week (Sun=0)
    const startDayOfWeek = startDate.getDay();
    const paddingDays = startDayOfWeek;
    
    const gridCells = [];
    
    // Empty cells for padding
    for (let i = 0; i < paddingDays; i++) {
      gridCells.push(<div key={`pad-${i}`} className="heatmap-cell" style={{ visibility: 'hidden' }}></div>);
    }
    
    const monthLabels = [];
    let currentMonth = -1;
    
    // Actual days
    for (let i = 0; i < daysInYear; i++) {
      // Create date at noon to avoid timezone shift issues
      const d = new Date(year, 0, i + 1, 12, 0, 0);
      const dStr = d.toISOString().split('T')[0];
      const month = d.getMonth();
      
      if (month !== currentMonth) {
        // Calculate the column index (each week is a column)
        const totalCellsSoFar = gridCells.length;
        const colIndex = Math.floor(totalCellsSoFar / 7);
        monthLabels.push({ monthName: d.toLocaleString('default', { month: 'short' }), colIndex });
        currentMonth = month;
      }
      
      const loggedDay = heatmap.find(item => item.date === dStr);
      const pct = loggedDay ? loggedDay.percentage : 0;
      const count = loggedDay ? loggedDay.completedCount : 0;
      
      let intensity = 0;
      if (pct > 0 && pct <= 25) intensity = 1;
      else if (pct > 25 && pct <= 50) intensity = 2;
      else if (pct > 50 && pct <= 75) intensity = 3;
      else if (pct > 75) intensity = 4;
      
      gridCells.push(
        <div
          key={dStr}
          className="heatmap-cell"
          data-intensity={intensity}
          title={`${d.toDateString()}: ${pct}% (${count} habits completed)`}
        />
      );
    }

    return (
      <div className="yearly-heatmap-wrapper">
        <div style={{ position: 'relative', height: '16px', marginLeft: '30px', marginBottom: '4px' }}>
          {monthLabels.map((lbl, idx) => (
            <span key={idx} className="yearly-heatmap-month-label" style={{ position: 'absolute', left: `${lbl.colIndex * 16}px` }}>
              {lbl.monthName}
            </span>
          ))}
        </div>
        
        <div className="yearly-heatmap-body">
          <div className="yearly-heatmap-days">
            <span className="yearly-heatmap-day-label" style={{ visibility: 'hidden' }}>Sun</span>
            <span className="yearly-heatmap-day-label">Mon</span>
            <span className="yearly-heatmap-day-label" style={{ visibility: 'hidden' }}>Tue</span>
            <span className="yearly-heatmap-day-label">Wed</span>
            <span className="yearly-heatmap-day-label" style={{ visibility: 'hidden' }}>Thu</span>
            <span className="yearly-heatmap-day-label">Fri</span>
            <span className="yearly-heatmap-day-label" style={{ visibility: 'hidden' }}>Sat</span>
          </div>
          <div className="yearly-heatmap-grid">
            {gridCells}
          </div>
        </div>
      </div>
    );
  };

  const doughnutData = {
    labels: ['On-Time', 'Late', 'Overdue'],
    datasets: [{
      data: [punctuality?.summary?.onTime || 0, punctuality?.summary?.late || 0, punctuality?.summary?.overdue || 0],
      backgroundColor: ['#10b981', '#f59e0b', '#f43f5e'],
      borderColor: ['rgba(0,0,0,0.5)'],
      borderWidth: 2,
    }]
  };

  const barData = {
    labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    datasets: [{
      label: 'Focus Minutes',
      data: focusStats?.weeklyDistribution || [0, 0, 0, 0, 0, 0, 0],
      backgroundColor: 'rgba(147, 51, 234, 0.8)',
      borderRadius: 4
    }]
  };

  const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8' } } } };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-full gap-4 text-primary">
      <RefreshCcw size={32} style={{ animation: 'spin 1s linear infinite' }} />
      <span style={{ fontWeight: '600', fontSize: '14px' }}>Compiling Data Matrix...</span>
      <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
    </div>
  );

  return (
    <div className="bento-grid">
      
      {/* 1. Heatmap Span Full Width */}
      <div className="bento-card col-12">
        <div className="flex justify-between items-center mb-6">
          <h3 className="flex items-center gap-2 font-bold text-white text-sm uppercase">
            <TrendingDown size={16} color="var(--primary-light)" />
            Yearly Consistency Matrix
          </h3>
          <select 
            value={selectedYear} 
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="form-input" 
            style={{ width: '100px', padding: '6px 12px', fontSize: '12px' }}
          >
            {[2024, 2025, 2026, 2027].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        {renderYearlyHeatmap()}
      </div>

      {/* 2. Stats Squares */}
      <div className="bento-card col-12 lg-col-6 xl-col-3" style={{ justifyContent: 'space-between' }}>
        <span className="flex items-center gap-2 font-bold text-sm uppercase" style={{ color: 'var(--text-secondary)' }}>
          <Compass size={16} color="var(--cyan)" /> Punctuality Score
        </span>
        <div className="mt-4">
          <span className="font-outfit text-white" style={{ fontSize: '40px', fontWeight: '800' }}>{punctuality?.summary?.punctualityScore || 100}%</span>
        </div>
      </div>

      <div className="bento-card col-12 lg-col-6 xl-col-3" style={{ justifyContent: 'space-between' }}>
        <span className="flex items-center gap-2 font-bold text-sm uppercase" style={{ color: 'var(--text-secondary)' }}>
          <Hourglass size={16} color="var(--primary-light)" /> Avg Delay Days
        </span>
        <div className="mt-4">
          <span className="font-outfit text-white" style={{ fontSize: '40px', fontWeight: '800' }}>{punctuality?.summary?.averageDelayDays || 0}d</span>
        </div>
      </div>

      {/* 3. Doughnut Chart */}
      <div className="bento-card col-12 xl-col-6" style={{ gridRow: 'span 2' }}>
        <h3 className="flex items-center gap-2 font-bold text-white mb-4 text-sm uppercase">
          <Award size={16} color="var(--primary-light)" /> Journey Distribution
        </h3>
        <div style={{ position: 'relative', minHeight: '250px', flex: 1 }}>
          <Doughnut data={doughnutData} options={chartOptions} />
        </div>
      </div>

      {/* 4. Bar Chart */}
      <div className="bento-card col-12 xl-col-6" style={{ gridRow: 'span 2' }}>
        <h3 className="flex items-center gap-2 font-bold text-white mb-4 text-sm uppercase">
          <Flame size={16} color="var(--primary-light)" /> Focus Velocity
        </h3>
        <div style={{ position: 'relative', minHeight: '250px', flex: 1 }}>
          <Bar data={barData} options={chartOptions} />
        </div>
      </div>

      {/* 5. Insights Feed */}
      <div className="bento-card col-12">
        <h3 className="flex items-center gap-2 font-bold text-white mb-4 text-sm uppercase">
          <Brain size={16} color="var(--primary-light)" /> AI Insights Engine
        </h3>
        <div className="flex flex-col gap-4">
          {insights.map((ins, idx) => (
            <div key={idx} style={{ padding: '16px', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)' }}>
              <h4 className="flex items-center gap-2 font-bold text-white mb-2" style={{ fontSize: '14px' }}>
                <Sparkles size={16} color="var(--primary-light)" /> {ins.title}
              </h4>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>{ins.description}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default DashboardView;
