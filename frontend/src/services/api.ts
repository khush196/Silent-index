import axios from 'axios'
import { ClusterSummary, ClusterDetail, Overview } from '../types'

const API_BASE = 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
})

export async function getOverview(): Promise<Overview> {
  const { data } = await api.get('/analytics/overview')
  return data
}

export async function getClusters(filters?: {
  silence_level?: string
  source?: string
  start_date?: string
  end_date?: string
}): Promise<ClusterSummary[]> {
  const params = new URLSearchParams()
  if (filters?.silence_level) params.append('silence_level', filters.silence_level)
  if (filters?.source) params.append('source', filters.source)
  if (filters?.start_date) params.append('start_date', filters.start_date)
  if (filters?.end_date) params.append('end_date', filters.end_date)
  
  const { data } = await api.get(`/analytics/clusters?${params}`)
  return data
}

export async function getClusterDetail(clusterId: string): Promise<ClusterDetail> {
  const { data } = await api.get(`/analytics/clusters/${clusterId}`)
  return data
}

export async function getSources(): Promise<string[]> {
  const { data } = await api.get('/analytics/sources')
  return data.sources
}

export async function loadSampleData(): Promise<{ message: string }> {
  const { data } = await api.post('/complaints/load-sample')
  return data
}

export async function getComplaintCount(): Promise<number> {
  const { data } = await api.get('/complaints/count')
  return data.count
}

export async function resetData(): Promise<void> {
  await api.delete('/complaints/reset')
}
