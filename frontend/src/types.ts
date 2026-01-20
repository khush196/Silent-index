export interface Complaint {
  id: string
  text: string
  timestamp: string
  source: string
  response_text: string | null
  response_timestamp: string | null
  has_response: boolean
  response_delay_days: number | null
}

export interface ClusterSummary {
  cluster_id: string
  representative_text: string
  complaint_count: number
  response_count: number
  avg_response_delay_days: number | null
  silence_score: number
  silence_level: 'Low' | 'Medium' | 'High'
  sources: string[]
  date_range: {
    earliest: string
    latest: string
  }
}

export interface ClusterDetail extends ClusterSummary {
  complaints: Complaint[]
}

export interface Overview {
  total_complaints: number
  total_responses: number
  total_clusters: number
  high_silence_count: number
  medium_silence_count: number
  low_silence_count: number
  avg_response_rate: number
  avg_response_delay_days: number | null
}
