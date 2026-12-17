import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import useLoad from '../hooks/useLoad';
import { useLive } from '../hooks/LiveProvider';
import {
  getDemographics, getDwell, getFootfall, getOccupancySeries,
} from '../api/analytics';
import { formatDwell } from '../api/normalize';
import StatCard, { Delta } from '../components/StatCard';
import { DemographicsChart, GenderDonut, OccupancyChart } from '../components/Charts';

// Today so far, and the same window yesterday (for the comparison indicators).
function windows() {
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const yStart = new Date(start); yStart.setDate(yStart.getDate() - 1);
  const yEnd = new Date(now); yEnd.setDate(yEnd.getDate() - 1);
  return { today: [start, now], yesterday: [yStart, yEnd] };
}

function ChartState({ state, empty, children }) {
  if (state.loading) return <div className="skeleton skeleton--chart" />;
  if (state.error) return <p className="err-inline">Couldn't load this chart. {state.error.message}</p>;
  if (empty) return <p className="empty">No data for today yet.</p>;
  return children;
}

export default function Dashboard() {
  const [tick, setTick] = useState(0);
  const w = useMemo(windows, [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const { live } = useLive();

  const occ = useLoad(() => getOccupancySeries(...w.today), [tick]);
  const foot = useLoad(() => getFootfall(...w.today), [tick]);
  const footY = useLoad(() => getFootfall(...w.yesterday), [tick]);
  const dwell = useLoad(() => getDwell(...w.today), [tick]);
  const dwellY = useLoad(() => getDwell(...w.yesterday), [tick]);
  const demo = useLoad(() => getDemographics(...w.today), [tick]);

  // Points pushed by the socket since the last fetch.
  const [livePoints, setLivePoints] = useState([]);
  useEffect(() => { setLivePoints([]); }, [tick]);
  useEffect(() => {
    if (live) setLivePoints((p) => [...p, { t: live.at, value: live.value }].slice(-500));
  }, [live]);

  const series = useMemo(() => [...(occ.data || []), ...livePoints], [occ.data, livePoints]);
  const current = live?.value ?? (occ.data?.length ? occ.data[occ.data.length - 1].value : null);

  return (
    <div className="grid">
      <div className="toolbar">
        <p className="muted">Today so far, compared with the same hours yesterday.</p>
        <button className="btn btn--ghost" onClick={() => setTick((t) => t + 1)}>
          <RefreshCw size={16} />Refresh
        </button>
      </div>

      <section className="card hero">
        <div className="hero__figure">
          <h2 className="card__label">Live occupancy</h2>
          {occ.loading && current == null ? <div className="skeleton skeleton--num" />
            : <p className="hero__value">{current == null ? '–' : Math.round(current)}</p>}
          <p className="muted">
            {live?.zone ? `People inside ${live.zone} right now` : 'People inside right now'}
          </p>
        </div>
        <div className="hero__chart">
          <ChartState state={occ} empty={!series.length}>
            <OccupancyChart data={series} />
          </ChartState>
        </div>
      </section>

      <StatCard label="Today's footfall" value={foot.data ?? '–'} loading={foot.loading} error={foot.error}>
        <Delta current={foot.data} previous={footY.data} />
      </StatCard>

      <StatCard
        label="Average dwell time"
        value={dwell.data?.label ?? formatDwell(dwell.data?.minutes)}
        loading={dwell.loading}
        error={dwell.error}
      >
        <Delta current={dwell.data?.minutes} previous={dwellY.data?.minutes} />
      </StatCard>

      <section className="card span-wide">
        <h2 className="card__label">Average male and female visitors inside, by hour</h2>
        <div className="chart chart--md">
          <ChartState state={demo} empty={!demo.data?.series.length}>
            <DemographicsChart data={demo.data?.series} />
          </ChartState>
        </div>
      </section>

      <section className="card span-donut">
        <h2 className="card__label">Gender split today</h2>
        <div className="chart chart--md">
          <ChartState state={demo} empty={!(demo.data?.male + demo.data?.female)}>
            <GenderDonut male={demo.data?.male || 0} female={demo.data?.female || 0} />
          </ChartState>
        </div>
      </section>
    </div>
  );
}
