interface Props {
  level: 'Low' | 'Medium' | 'High'
}

export default function SilenceBadge({ level }: Props) {
  const colors = {
    Low: 'bg-green-100 text-green-800',
    Medium: 'bg-yellow-100 text-yellow-800',
    High: 'bg-red-100 text-red-800'
  }
  
  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${colors[level]}`}>
      {level}
    </span>
  )
}
