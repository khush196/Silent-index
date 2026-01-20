import { Link } from 'react-router-dom'

export default function Header() {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-slate-800 rounded flex items-center justify-center">
              <span className="text-white text-sm font-bold">SI</span>
            </div>
            <span className="text-xl font-semibold text-slate-800">Silence Index</span>
          </Link>
          <p className="text-sm text-slate-500">
            Detecting issues that are reported but ignored
          </p>
        </div>
      </div>
    </header>
  )
}
