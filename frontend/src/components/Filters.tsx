interface Props {
  silenceLevel: string
  source: string
  sources: string[]
  onSilenceLevelChange: (value: string) => void
  onSourceChange: (value: string) => void
}

export default function Filters({
  silenceLevel,
  source,
  sources,
  onSilenceLevelChange,
  onSourceChange
}: Props) {
  return (
    <div className="flex flex-wrap gap-4 mb-6">
      <div>
        <label className="block text-sm text-slate-600 mb-1">Silence Level</label>
        <select
          value={silenceLevel}
          onChange={(e) => onSilenceLevelChange(e.target.value)}
          className="border border-slate-300 rounded px-3 py-2 text-sm bg-white"
        >
          <option value="">All Levels</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>
      <div>
        <label className="block text-sm text-slate-600 mb-1">Source</label>
        <select
          value={source}
          onChange={(e) => onSourceChange(e.target.value)}
          className="border border-slate-300 rounded px-3 py-2 text-sm bg-white"
        >
          <option value="">All Sources</option>
          {sources.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
    </div>
  )
}
