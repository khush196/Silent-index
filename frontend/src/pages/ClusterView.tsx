import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getClusterDetail } from '../services/api'
import { ClusterDetail } from '../types'
import SilenceBadge from '../components/SilenceBadge'
import ComplaintList from '../components/ComplaintList'

export default function ClusterView() {
  const { id } = useParams<{ id: string }>()
  const [cluster, setCluster] = useState<ClusterDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      fetchCluster(id)
    }
  }, [id])

  async function fetchCluster(clusterId: string) {
    setLoading(true)
    try {
      const data = await getClusterDetail(clusterId)
      setCluster(data)
    } catch (err) {
      setError('Cluster not found')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading...</div>
  }

  if (error || !cluster) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">{error}</p>
        <Link to="/" className="text-blue-600 hover:underline mt-4 inline-block">
          ← Back to Dashboard
        </Link>
      </div>
    )
  }

  return (
    <div>
      <Link to="/" className="text-blue-600 hover:underline text-sm mb-4 inline-block">
        ← Back to Dashboard
      </Link>
      
      <div className="bg-white rounded-lg border border-slate-200 p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-800">
              {cluster.representative_text}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Cluster ID: {cluster.cluster_id}
            </p>
          </div>
          <SilenceBadge level={cluster.silence_level} />
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div>
            <p className="text-sm text-slate-500">Complaints</p>
            <p className="text-xl font-semibold">{cluster.complaint_count}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Responses</p>
            <p className="text-xl font-semibold">{cluster.response_count}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Avg Delay</p>
            <p className="text-xl font-semibold">
              {cluster.avg_response_delay_days 
                ? `${cluster.avg_response_delay_days.toFixed(1)} days` 
                : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Silence Score</p>
            <p className="text-xl font-semibold font-mono">{cluster.silence_score.toFixed(1)}</p>
          </div>
        </div>
        
        <div className="mt-6 pt-4 border-t border-slate-200">
          <p className="text-sm text-slate-500">
            <strong>Sources:</strong> {cluster.sources.join(', ')}
          </p>
          <p className="text-sm text-slate-500">
            <strong>Date Range:</strong>{' '}
            {new Date(cluster.date_range.earliest).toLocaleDateString()} –{' '}
            {new Date(cluster.date_range.latest).toLocaleDateString()}
          </p>
        </div>
      </div>
      
      <div className="mb-6">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-amber-800 mb-2">Why This Issue is Flagged</h3>
          <ul className="text-sm text-amber-700 space-y-1">
            <li>
              • {cluster.complaint_count} semantically similar complaints grouped together
            </li>
            <li>
              • Only {cluster.response_count} out of {cluster.complaint_count} received a response 
              ({((cluster.response_count / cluster.complaint_count) * 100).toFixed(0)}% response rate)
            </li>
            {cluster.avg_response_delay_days && (
              <li>
                • Average response delay of {cluster.avg_response_delay_days.toFixed(1)} days
              </li>
            )}
            <li>
              • Issue persists across multiple reports over{' '}
              {Math.ceil(
                (new Date(cluster.date_range.latest).getTime() - 
                 new Date(cluster.date_range.earliest).getTime()) / 
                (1000 * 60 * 60 * 24)
              )} days
            </li>
          </ul>
        </div>
      </div>
      
      <h2 className="text-lg font-medium text-slate-700 mb-4">
        Related Complaints ({cluster.complaints.length})
      </h2>
      
      <ComplaintList complaints={cluster.complaints} />
    </div>
  )
}
