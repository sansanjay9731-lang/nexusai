import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-nexus-900 via-nexus-800 to-nexus-700">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-white mb-4">Nexus</h1>
        <p className="text-xl text-nexus-200 mb-8">
          Autonomous AI Multi-Tenant SaaS Platform
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/login"
            className="px-6 py-3 bg-white text-nexus-800 font-semibold rounded-lg hover:bg-nexus-50 transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-6 py-3 bg-nexus-500 text-white font-semibold rounded-lg hover:bg-nexus-400 transition-colors"
          >
            Get Started
          </Link>
        </div>
      </div>
    </div>
  );
}
