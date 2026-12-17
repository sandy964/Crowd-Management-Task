import {
  Area, AreaChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

export const COLORS = { signal: '#0F8B8D', male: '#3B5BA9', female: '#C9477A', grid: '#E3E8EC', axis: '#6B7B88' };
const hm = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const axis = { stroke: COLORS.axis, fontSize: 12, tickLine: false, axisLine: false };

function TimeAxis() {
  return <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={hm} {...axis} minTickGap={40} />;
}

export function OccupancyChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="occ" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.signal} stopOpacity={0.28} />
            <stop offset="100%" stopColor={COLORS.signal} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={COLORS.grid} vertical={false} />
        <TimeAxis />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip labelFormatter={hm} formatter={(v) => [v, 'People inside']} />
        <Area type="monotone" dataKey="value" stroke={COLORS.signal} strokeWidth={2} fill="url(#occ)" isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DemographicsChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke={COLORS.grid} vertical={false} />
        <TimeAxis />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip labelFormatter={hm} />
        <Legend iconType="plainline" />
        <Line type="monotone" name="Male" dataKey="male" stroke={COLORS.male} strokeWidth={2} dot={false} isAnimationActive={false} />
        <Line type="monotone" name="Female" dataKey="female" stroke={COLORS.female} strokeWidth={2} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function GenderDonut({ male, female }) {
  const data = [{ name: 'Male', value: male }, { name: 'Female', value: female }];
  const total = male + female;
  return (
    <div className="donut">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
            <Cell fill={COLORS.male} /><Cell fill={COLORS.female} />
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
      <div className="donut__legend">
        {data.map((d, i) => (
          <p key={d.name}>
            <span className="swatch" style={{ background: i ? COLORS.female : COLORS.male }} />
            {d.name} <strong>{total ? Math.round((d.value / total) * 100) : 0}%</strong>
          </p>
        ))}
      </div>
    </div>
  );
}
