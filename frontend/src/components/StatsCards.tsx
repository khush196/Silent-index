import { Overview } from '../types'

interface Props {
  data: Overview
}

export default function StatsCards({ data }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-white rounded-lg border border-slate-200 p-4">
        <p className="text-sm text-slate-500">Total Complaints</p>
        <p className="text-2xl font-semibold text-slate-800">{data.total_complaints}</p>
      </div>
      <div className="bg-white rounded-lg border border-slate-200 p-4">
        <p className="text-sm text-slate-500">Issue Clusters</p>
        <p className="text-2xl font-semibold text-slate-800">{data.total_clusters}</p>
      </div>
      <div className="bg-white rounded-lg border border-slate-200 p-4">
        <p className="text-sm text-slate-500">High Silence</p>
        <p className="text-2xl font-semibold text-red-600">{data.high_silence_count}</p>
      </div>
      <div className="bg-white rounded-lg border border-slate-200 p-4">
        <p className="text-sm text-slate-500">Response Rate</p>
        <p className="text-2xl font-semibold text-slate-800">
          {(data.avg_response_rate * 100).toFixed(1)}%
        </p>
      </div>
    </div>
  )
}
