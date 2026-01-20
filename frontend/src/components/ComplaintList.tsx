import { Complaint } from '../types'

interface Props {
  complaints: Complaint[]
}

export default function ComplaintList({ complaints }: Props) {
  return (
    <div className="space-y-3">
      {complaints.map((complaint) => (
        <div 
          key={complaint.id} 
          className="bg-slate-50 rounded-lg p-4 border border-slate-200"
        >
          <p className="text-slate-800">{complaint.text}</p>
          <div className="flex flex-wrap gap-4 mt-3 text-sm text-slate-500">
            <span>
              {new Date(complaint.timestamp).toLocaleDateString()}
            </span>
            <span className="px-2 py-0.5 bg-slate-200 rounded text-xs">
              {complaint.source}
            </span>
            {complaint.has_response ? (
              <span className="text-green-600">
                ✓ Response ({complaint.response_delay_days?.toFixed(1)} days)
              </span>
            ) : (
              <span className="text-red-500">No response</span>
            )}
          </div>
          {complaint.response_text && (
            <div className="mt-3 pl-4 border-l-2 border-green-300">
              <p className="text-sm text-slate-600">{complaint.response_text}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
