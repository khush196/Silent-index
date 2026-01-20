import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from 'recharts'
import { getOverview, getClusters, getSources, loadSampleData, getComplaintCount } from '../services/api'
import { ClusterSummary, Overview } from '../types'

export default function Dashboard() {
  const navigate = useNavigate()
  const [overview, setOverview] = useState<Overview | null>(null)
  const [clusters, setClusters] = useState<ClusterSummary[]>([])
  const [sources, setSources] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [silenceLevel, setSilenceLevel] = useState('')
  const [source, setSource] = useState('')
  const [dataLoaded, setDataLoaded] = useState(false)

  useEffect(() => {
    checkAndLoadData()
  }, [])

  useEffect(() => {
    if (dataLoaded) {
      fetchData()
    }
  }, [silenceLevel, source, dataLoaded])

  async function checkAndLoadData() {
    try {
      const count = await getComplaintCount()
      if (count === 0) {
        await loadSampleData()
      }
      setDataLoaded(true)
    } catch (err) {
      setError('Failed to connect to backend. Make sure the API is running.')
      setLoading(false)
    }
  }

  async function fetchData() {
    setLoading(true)
    setError(null)
    try {
      const [overviewData, clustersData, sourcesData] = await Promise.all([
        getOverview(),
        getClusters({ silence_level: silenceLevel || undefined, source: source || undefined }),
        getSources()
      ])
      setOverview(overviewData)
      setClusters(clustersData)
      setSources(sourcesData)
    } catch (err) {
      setError('Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  const getSilenceLevelColor = (level: string) => {
    switch (level) {
      case 'High': return '#DC2626'
      case 'Medium': return '#F59E0B'
      case 'Low': return '#22C55E'
      default: return '#6B7280'
    }
  }

  const silenceBySource = sources.map(s => {
    const sourceClsuters = clusters.filter(c => c.sources.includes(s))
    const avgScore = sourceClsuters.length > 0 
      ? sourceClsuters.reduce((sum, c) => sum + c.silence_score, 0) / sourceClsuters.length 
      : 0
    return { name: s.replace('_', ' '), score: Math.round(avgScore), color: avgScore > 50 ? '#DC2626' : '#F59E0B' }
  })

  const topClusters = clusters.slice(0, 8)

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <p className="text-red-700">{error}</p>
        <p className="text-sm text-red-500 mt-2">Ensure backend is running on port 8000.</p>
      </div>
    )
  }

  if (loading || !overview) {
    return <div className="text-center py-12"><p className="text-slate-500">Loading analysis...</p></div>
  }

  const totalResponses = overview.total_responses || 0
  const silenceRate = overview.total_complaints > 0 
    ? ((overview.total_complaints - totalResponses) / overview.total_complaints * 100).toFixed(1)
    : '0'

  const needleAngle = Math.min((overview.high_silence_count / Math.max(clusters.length, 1)) * 180, 180)

  return (
    <div className="min-h-screen bg-white p-6">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900" style={{ fontFamily: 'Georgia, serif' }}>
            Silence Index - Public Issue Tracker Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-1 max-w-4xl">
            This dashboard identifies public issues that are repeatedly reported but systematically ignored. 
            Key metrics include silence score, response rates, and complaint clustering analysis.
          </p>
        </div>
        <div className="w-12 h-12 bg-slate-700 rounded-br-3xl flex items-center justify-center">
          <div className="w-6 h-6 bg-amber-400 rounded-full"></div>
        </div>
      </div>

      {/* Top Stats Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-700 text-white p-4 rounded">
          <div className="text-sm font-medium opacity-90">Total Complaints</div>
          <div className="text-4xl font-bold mt-2">{overview.total_complaints}</div>
        </div>
        <div className="bg-emerald-600 text-white p-4 rounded">
          <div className="text-sm font-medium opacity-90">Total Responses</div>
          <div className="text-4xl font-bold mt-2">{totalResponses}</div>
        </div>
        <div className="bg-red-600 text-white p-4 rounded">
          <div className="text-sm font-medium opacity-90">Silence Rate</div>
          <div className="text-4xl font-bold mt-2">{silenceRate}%</div>
        </div>
        <div className="bg-amber-500 text-white p-4 rounded">
          <div className="text-sm font-medium opacity-90">High Silence Issues</div>
          <div className="text-4xl font-bold mt-2">{overview.high_silence_count}</div>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex gap-4 mb-4">
        <select 
          value={silenceLevel} 
          onChange={(e) => setSilenceLevel(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded text-sm"
        >
          <option value="">All Silence Levels</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <select 
          value={source} 
          onChange={(e) => setSource(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded text-sm"
        >
          <option value="">All Sources</option>
          {sources.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Issues Table */}
        <div className="border border-gray-300 rounded overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-700 text-white">
                <th className="p-2 text-left font-medium">Issue</th>
                <th className="p-2 text-center font-medium">Reports</th>
                <th className="p-2 text-center font-medium">Responses</th>
                <th className="p-2 text-center font-medium">Silence Score</th>
                <th className="p-2 text-center font-medium">Level</th>
              </tr>
            </thead>
            <tbody>
              {topClusters.map((cluster, index) => (
                <tr 
                  key={cluster.cluster_id} 
                  className={`${index % 2 === 0 ? 'bg-gray-50' : 'bg-white'} hover:bg-blue-50 cursor-pointer`}
                  onClick={() => navigate(`/cluster/${cluster.cluster_id}`)}
                >
                  <td className="p-2 text-blue-600 font-medium truncate max-w-xs" title={cluster.representative_text}>
                    {cluster.representative_text.slice(0, 40)}...
                  </td>
                  <td className="p-2 text-center">{cluster.complaint_count}</td>
                  <td className="p-2 text-center">{cluster.response_count}</td>
                  <td className="p-2 text-center">
                    <span className="inline-flex items-center gap-2">
                      {cluster.silence_score.toFixed(0)}
                      <span 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: getSilenceLevelColor(cluster.silence_level) }}
                      ></span>
                    </span>
                  </td>
                  <td className="p-2 text-center">
                    <span 
                      className="px-2 py-1 rounded text-xs font-medium text-white"
                      style={{ backgroundColor: getSilenceLevelColor(cluster.silence_level) }}
                    >
                      {cluster.silence_level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Silence Score by Source */}
        <div className="border border-gray-300 rounded p-4">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Avg Silence Score <span className="text-gray-500">- by Source</span>
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={silenceBySource} barSize={50}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={{ stroke: '#E5E7EB' }} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fontSize: 11 }} axisLine={{ stroke: '#E5E7EB' }} />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {silenceBySource.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-2 gap-4 mt-4">
        {/* Left: Severity Gauge + Distribution */}
        <div className="border border-gray-300 rounded p-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Overall Severity</h3>
              <div className="flex flex-col items-center">
                <svg viewBox="0 0 200 120" className="w-48 h-28">
                  <path d="M 20 100 A 80 80 0 0 1 60 35" fill="none" stroke="#22C55E" strokeWidth="20" />
                  <path d="M 60 35 A 80 80 0 0 1 100 20" fill="none" stroke="#84CC16" strokeWidth="20" />
                  <path d="M 100 20 A 80 80 0 0 1 140 35" fill="none" stroke="#F59E0B" strokeWidth="20" />
                  <path d="M 140 35 A 80 80 0 0 1 180 100" fill="none" stroke="#DC2626" strokeWidth="20" />
                  <g transform={`rotate(${needleAngle - 90}, 100, 100)`}>
                    <polygon points="100,25 95,100 105,100" fill="#1F2937" />
                    <circle cx="100" cy="100" r="8" fill="#1F2937" />
                  </g>
                </svg>
                <p className="text-center text-gray-700 mt-2">
                  High Severity: <span className="font-bold">{((overview.high_silence_count / Math.max(clusters.length, 1)) * 100).toFixed(0)}%</span>
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Distribution by Level</h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={[
                      { name: 'High', count: overview.high_silence_count },
                      { name: 'Medium', count: overview.medium_silence_count },
                      { name: 'Low', count: overview.low_silence_count },
                    ]} 
                    layout="vertical" 
                    barSize={20}
                  >
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={60} />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      <Cell fill="#DC2626" />
                      <Cell fill="#F59E0B" />
                      <Cell fill="#22C55E" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Key Metrics */}
        <div className="border border-gray-300 rounded p-4">
          <h3 className="text-lg font-semibold text-gray-800 mb-6 text-center">KEY METRICS</h3>
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-gray-700">Avg Response Delay (days)</p>
              <span className="text-4xl font-bold text-emerald-600">
                {overview.avg_response_delay_days?.toFixed(1) || 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-gray-700">Issues with No Response</p>
              <span className="text-4xl font-bold text-red-600">
                {clusters.filter(c => c.response_count === 0).length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-gray-700">Total Issue Clusters</p>
              <span className="text-4xl font-bold text-slate-700">
                {clusters.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <p className="text-center text-xs text-gray-400 mt-6">
        Silence Score = (Complaints × Avg Response Delay) ÷ (Responses + 1) • Higher scores indicate systematically ignored issues
      </p>
    </div>
  )
}
