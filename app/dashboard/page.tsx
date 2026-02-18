'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/app/utils/supabase'
import { useRouter } from 'next/navigation'

interface UserDeck {
  deck_id: string
  version_downloaded: string
  downloaded_at: string
  deck_name: string
  deck_description: string
  current_version: string
  file_url: string
  category: string
}

export default function DashboardPage() {
  const [userDecks, setUserDecks] = useState<UserDeck[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    checkUserAndFetchDecks()
  }, [])

  const checkUserAndFetchDecks = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/auth/login')
      return
    }
    setUser(user)
    await fetchUserDecks(user.id)
  }

  const fetchUserDecks = async (userId: string) => {
    const { data, error } = await supabase
      .from('user_downloads')
      .select(`
        deck_id,
        version_downloaded,
        downloaded_at,
        decks:deck_id (
          name,
          description,
          current_version,
          file_url,
          category
        )
      `)
      .eq('user_id', userId)

    if (error) {
      console.error('Error fetching user decks:', error)
    } else {
      const formatted = data?.map((item: any) => ({
        deck_id: item.deck_id,
        version_downloaded: item.version_downloaded,
        downloaded_at: item.downloaded_at,
        deck_name: item.decks.name,
        deck_description: item.decks.description,
        current_version: item.decks.current_version,
        file_url: item.decks.file_url,
        category: item.decks.category
      })) || []
      setUserDecks(formatted)
    }
    setLoading(false)
  }

  const handleRedownload = async (deckId: string, currentVersion: string, fileUrl: string) => {
    // Update version in database
    await supabase
      .from('user_downloads')
      .update({ version_downloaded: currentVersion })
      .eq('user_id', user.id)
      .eq('deck_id', deckId)

    // Trigger download
    window.open(fileUrl, '_blank')

    // Refresh the list
    await fetchUserDecks(user.id)
  }

  const hasUpdate = (downloaded: string, current: string) => {
    return downloaded !== current
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-900">Loading your decks...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
          <div className="flex gap-4">
            <a href="/decks" className="text-blue-600 hover:text-blue-800">Browse Decks</a>
            <span className="text-gray-600">{user?.email}</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Downloaded Decks</h2>

        {userDecks.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 mb-4">You haven't downloaded any decks yet.</p>
            <a href="/decks" className="text-blue-600 hover:text-blue-800">Browse available decks</a>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {userDecks.map((deck) => (
              <div key={deck.deck_id} className="bg-white rounded-lg shadow p-6">
                {hasUpdate(deck.version_downloaded, deck.current_version) && (
                  <div className="mb-3 px-3 py-1 bg-orange-100 text-orange-800 text-sm font-semibold rounded inline-block">
                    ⚠️ Update Available
                  </div>
                )}
                
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{deck.deck_name}</h3>
                <p className="text-sm text-gray-600 mb-4">{deck.deck_description}</p>
                
                <div className="text-sm text-gray-600 mb-4">
                  <p>Your version: {deck.version_downloaded}</p>
                  {hasUpdate(deck.version_downloaded, deck.current_version) && (
                    <p className="text-orange-600 font-semibold">Latest version: {deck.current_version}</p>
                  )}
                </div>

                {hasUpdate(deck.version_downloaded, deck.current_version) ? (
                  <button
                    onClick={() => handleRedownload(deck.deck_id, deck.current_version, deck.file_url)}
                    className="w-full bg-orange-600 text-white py-2 px-4 rounded hover:bg-orange-700"
                  >
                    Download Update
                  </button>
                ) : (
                  <button
                    onClick={() => window.open(deck.file_url, '_blank')}
                    className="w-full bg-gray-200 text-gray-700 py-2 px-4 rounded hover:bg-gray-300"
                  >
                    Re-download
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}