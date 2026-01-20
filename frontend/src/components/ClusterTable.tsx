import { Link } from 'react-router-dom'
import { ClusterSummary } from '../types'
import SilenceBadge from './SilenceBadge'

interface Props {
  clusters: ClusterSummary[]
}

export default function ClusterTable({ clusters }: Props) {
  if (clusters.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
        <p className="text-slate-500">No clusters found matching your filters.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      <table className="w-full">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">Issue</th>
            <th className="text-center px-4 py-3 text-sm font-medium text-slate-600">Complaints</th>
            <th className="text-center px-4 py-3 text-sm font-medium text-slate-600">Responses</th>
            <th className="text-center px-4 py-3 text-sm font-medium text-slate-600">Avg Delay</th>
            <th className="text-center px-4 py-3 text-sm font-medium text-slate-600">Score</th>
            <th className="text-center px-4 py-3 text-sm font-medium text-slate-600">Level</th>
          </tr>
        </thead>
        <tbody>
          {clusters.map((cluster) => (
            <tr 
              key={cluster.cluster_id} 
              className="border-b border-slate-100 hover:bg-slate-50"
            >
              <td className="px-4 py-3">
                <Link 
                  to={`/cluster/${cluster.cluster_id}`}
                  className="text-slate-800 hover:text-blue-600"
                >
                  <p className="font-medium line-clamp-2">{cluster.representative_text}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {cluster.sources.join(', ')}
                  </p>
                </Link>
              </td>
              <td className="px-4 py-3 text-center text-slate-700">
                {cluster.complaint_count}
              </td>
              <td className="px-4 py-3 text-center text-slate-700">
                {cluster.response_count}
              </td>
              <td className="px-4 py-3 text-center text-slate-700">
                {cluster.avg_response_delay_days 
                  ? `${cluster.avg_response_delay_days.toFixed(1)}d` 
                  : '—'}
              </td>
              <td className="px-4 py-3 text-center font-mono text-sm">
                {cluster.silence_score.toFixed(1)}
              </td>
              <td className="px-4 py-3 text-center">
                <SilenceBadge level={cluster.silence_level} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
