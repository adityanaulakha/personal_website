import { useEffect, useState } from 'react';
import { HiOutlineArrowUpRight } from 'react-icons/hi2';
import snapshot from '../data/github-activity.json';
import { calendarWeeks, normalizeContributions, summarizeContributions } from '../lib/githubActivity';

const username = 'adityanaulakha';
const publicApi = `https://github-contributions-api.jogruber.de/v4/${username}?y=last`;
const monthFormat = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });
const asDate = (date) => new Date(`${date}T00:00:00Z`);
const daysLabel = (days) => `${days} ${days === 1 ? 'day' : 'days'}`;

export default function GitHubActivity() {
  const [days, setDays] = useState(snapshot);
  const [source, setSource] = useState('snapshot');

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    fetch(publicApi, { signal: controller.signal, credentials: 'omit' })
      .then((response) => {
        if (!response.ok) throw new Error('Contribution data unavailable');
        return response.json();
      })
      .then((data) => {
        const normalized = normalizeContributions(data.contributions);
        if (normalized && normalized.at(-1).date >= snapshot.at(-1).date && !controller.signal.aborted) {
          setDays(normalized);
          setSource('live');
        }
      })
      .catch(() => { /* Keep the dated, real public snapshot on network errors. */ })
      .finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); controller.abort(); };
  }, []);

  const { total, current, longest, best } = summarizeContributions(days);
  const stats = [
    { label: 'Contributions', value: total.toLocaleString('en-US') },
    { label: 'Current streak', value: daysLabel(current) },
    { label: 'Longest streak', value: daysLabel(longest) },
    { label: 'Best day', value: best.toLocaleString('en-US') },
  ];
  const weeks = calendarWeeks(days);
  const months = weeks.map((week, i) => {
    const day = week.find(Boolean);
    const month = monthFormat.format(asDate(day.date));
    const prevDay = weeks[i - 1]?.find(Boolean);
    // A short first month would collide with the immediately following label.
    if (i === 0 && weeks[1]?.find(Boolean) && month !== monthFormat.format(asDate(weeks[1].find(Boolean).date))) return '';
    return !prevDay || month !== monthFormat.format(asDate(prevDay.date)) ? month : '';
  });

  const grid = { left: 36, top: 24, step: 18, cell: 14 };
  const viewWidth = grid.left + weeks.length * grid.step - 4;
  const viewHeight = grid.top + 7 * grid.step - 4;

  return (
    <div className="hairline overflow-hidden rounded-xl border bg-bg-elevated">
      <div className="hairline flex items-center justify-between gap-3 border-b px-4 py-3 text-sm sm:px-5">
        <span className="text-fg-muted">Last 12 months</span>
        <a className="group inline-flex items-center gap-1.5 text-fg-muted transition-colors hover:text-fg" href={`https://github.com/${username}`} target="_blank" rel="noopener noreferrer">
          <span className="link-slide">GitHub profile</span><HiOutlineArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
      <dl className="github-activity-stats grid grid-cols-2 sm:grid-cols-4">
        {stats.map(({ label, value }) => (
          <div key={label} className="hairline px-4 py-4 sm:px-3">
            <dt className="text-[10px] font-medium uppercase tracking-[0.08em] text-fg-muted">{label}</dt>
            <dd className="mt-1 text-xl font-semibold leading-tight tabular-nums text-fg sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="hairline border-t px-3 py-4 sm:px-4">
        <div className="github-activity-scroll overflow-x-auto pb-2" tabIndex={0} role="region" aria-label="GitHub contribution calendar, scroll for more weeks">
          <svg
            className="github-activity-calendar"
            viewBox={`0 0 ${viewWidth} ${viewHeight}`}
            role="img"
            aria-label={`${total} contributions over the last twelve months, longest streak ${longest} days`}
          >
            {[['Mon', 1], ['Wed', 3], ['Fri', 5]].map(([label, row]) => (
              <text key={label} className="github-activity-axis" x="0" y={grid.top + row * grid.step + grid.cell / 2} dominantBaseline="central">{label}</text>
            ))}
            {weeks.map((week, i) => {
              const x = grid.left + i * grid.step;
              return (
                <g key={week.find(Boolean).date}>
                  {months[i] && <text className="github-activity-axis" x={x} y="13">{months[i]}</text>}
                  {week.map((day, row) => day && (
                    <rect
                      key={day.date}
                      className={`github-activity-day level-${day.level}`}
                      x={x}
                      y={grid.top + row * grid.step}
                      width={grid.cell}
                      height={grid.cell}
                      rx="3"
                    >
                      <title>{`${day.count} ${day.count === 1 ? 'contribution' : 'contributions'} on ${dateFormat.format(asDate(day.date))}`}</title>
                    </rect>
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-fg-subtle">
          <span>{source === 'live' ? 'Public GitHub activity' : `Snapshot · ${dateFormat.format(asDate(days.at(-1).date))}`}</span>
          <span className="flex items-center gap-1.5" aria-label="Less to more contributions">Less{[0, 1, 2, 3, 4].map((level) => <span key={level} aria-hidden="true" className={`github-activity-day level-${level} h-2.5 w-2.5`} />)}More</span>
        </div>
      </div>
    </div>
  );
}
