"use client"

import { useEffect, useState } from 'react'
import { supabase } from '@/app/utils/supabase'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    checkUser()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-900">Loading...</div>
      </div>
    )
  }

  if (user) {
    router.push('/decks')
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">DLI Anki Decks</h1>
          <p className="text-xl text-gray-700">Enhanced Mandarin Chinese study materials for Defense Language Institute students</p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">What's Inside</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Complete Curriculum Coverage</h3>
              <p className="text-gray-700">All DLI Mandarin vocabulary, grammar, and listening exercises</p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Frequency-Based Learning</h3>
              <p className="text-gray-700">Characters ranked by actual usage - learn what matters first</p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Always Updated</h3>
              <p className="text-gray-700">Get notifications when decks are improved</p>
            </div>
          </div>
        </div>

        <div className="flex gap-4 justify-center mb-8">
          <a href="/auth/signup" className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">
            Get Started
          </a>
          <a href="/auth/login" className="px-8 py-3 bg-white text-blue-600 font-semibold rounded-lg border-2 border-blue-600 hover:bg-blue-50">
            Log In
          </a>
        </div>

        <div className="text-center text-gray-600">
          <p>Created by DLI students, for DLI students</p>
        </div>
      </div>
    </div>
  )
}
