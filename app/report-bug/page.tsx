'use client'

import { useState } from 'react'

export default function ReportBugPage() {
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md bg-white rounded-lg shadow-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Thank You!</h2>
          <p className="text-gray-700 mb-6">
            Your bug report has been noted. We'll review it and make improvements as soon as possible.
          </p>
          <a href="/decks" className="text-blue-600 hover:text-blue-800">
            Back to Decks
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Report a Bug</h1>
          <p className="text-gray-700 mb-6">
            Found an error in one of the decks? Let us know and we'll fix it!
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">
                Which deck?
              </label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded text-gray-900"
                placeholder="e.g., Radicals by Frequency"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">
                What's the problem?
              </label>
              <textarea
                required
                rows={6}
                className="w-full px-3 py-2 border border-gray-300 rounded text-gray-900"
                placeholder="Describe the issue in detail..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">
                Your email (optional)
              </label>
              <input
                type="email"
                className="w-full px-3 py-2 border border-gray-300 rounded text-gray-900"
                placeholder="your.email@mail.mil"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-3 px-4 rounded hover:bg-blue-700 font-semibold"
            >
              Submit Bug Report
            </button>
          </form>

          <div className="mt-6 pt-6 border-t">
            <p className="text-sm text-gray-600">
              <strong>Quick contact:</strong> You can also email bugs directly to{' '}
              <a href="mailto:dli.anki@example.com" className="text-blue-600">
                dli.anki@example.com
              </a>
            </p>
          </div>

          <div className="mt-4">
            <a href="/decks" className="text-blue-600 hover:text-blue-800">
              ← Back to Decks
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}