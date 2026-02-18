'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/app/utils/supabase'
import { useRouter } from 'next/navigation'

interface Deck {
  id: string
  name: string
  description: string
  category: string
  current_version: string
  download_count: number
  updated_at: string
  file_url: string
}

export default function DecksPage() {
  const [decks, setDecks] = useState<Deck[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  const [showNotifPopup, setShowNotifPopup] = useState(false)
  const [notifUpdates, setNotifUpdates] = useState(false)
  const [notifNewDecks, setNotifNewDecks] = useState(false)
  const [notifSaving, setNotifSaving] = useState(false)
  const [notifSaved, setNotifSaved] = useState(false)

  useEffect(() => {
    checkUser()
    fetchDecks()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/auth/login')
      return
    }
    setUser(user)
    await checkNotificationPrefs(user.id)
  }

  const checkNotificationPrefs = async (userId: string) => {
    const { data, error } = await supabase
      .from('notification_prefs')
      .select('notify_updates, notify_new_decks, has_responded')
      .eq('user_id', userId)
      .single()

    if (error || !data) {
      setShowNotifPopup(true)
    } else {
      setNotifUpdates(data.notify_updates)
      setNotifNewDecks(data.notify_new_decks)
    }
  }

  const fetchDecks = async () => {
    const { data, error } = await supabase
      .from('decks')
      .select('*')
      .order('category', { ascending: true })
      .order('name', { ascending: true })

    if (error) {
      console.error('Error fetching decks:', error)
    } else {
      setDecks(data || [])
    }
    setLoading(false)
  }

  const handleSaveNotificationPrefs = async () => {
    if (!user) return
    setNotifSaving(true)

    const { error } = await supabase
      .from('notification_prefs')
      .upsert(
        {
          user_id: user.id,
          email: user.email,
          notify_updates: notifUpdates,
          notify_new_decks: notifNewDecks,
          has_responded: true,
        },
        { onConflict: 'user_id' }
      )

    setNotifSaving(false)
    if (!error) {
      setNotifSaved(true)
      setTimeout(() => setShowNotifPopup(false), 1200)
    }
  }

  const handleDismissPopup = async () => {
    if (user) {
      await supabase.from('notification_prefs').upsert(
        {
          user_id: user.id,
          email: user.email,
          notify_updates: false,
          notify_new_decks: false,
          has_responded: true,
        },
        { onConflict: 'user_id' }
      )
    }
    setShowNotifPopup(false)
  }

  const handleDownload = async (deckId: string, deckName: string, version: string, fileUrl: string) => {
    try {
      await supabase.from('user_downloads').upsert(
        { user_id: user.id, deck_id: deckId, version_downloaded: version },
        { onConflict: 'user_id,deck_id' }
      )
      await supabase.rpc('increment_download_count', { deck_id: deckId })
      window.open(fileUrl, '_blank')
      fetchDecks()
    } catch (error) {
      console.error('Download error:', error)
      alert('Error downloading deck. Please try again.')
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-900">Loading decks...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {showNotifPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="text-3xl mb-3">🔔</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Stay in the loop!</h2>
            <p className="text-gray-600 text-sm mb-5">
              Would you like to receive email notifications? We'll send them to{' '}
              <span className="font-semibold text-gray-800">{user?.email}</span>
            </p>
            <div className="space-y-3 mb-6">
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 cursor-pointer"
                  checked={notifUpdates}
                  onChange={(e) => setNotifUpdates(e.target.checked)}
                />
                <div>
                  <p className="font-medium text-gray-900">Deck updates</p>
                  <p className="text-xs text-gray-500">Get notified when a deck you've downloaded has a new version.</p>
                </div>
              </label>
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 cursor-pointer"
                  checked={notifNewDecks}
                  onChange={(e) => setNotifNewDecks(e.target.checked)}
                />
                <div>
                  <p className="font-medium text-gray-900">New decks added</p>
                  <p className="text-xs text-gray-500">Get notified whenever a new deck is added to the collection.</p>
                </div>
              </label>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleSaveNotificationPrefs}
                disabled={notifSaving || notifSaved}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60 font-medium"
              >
                {notifSaved ? '✅ Saved!' : notifSaving ? 'Saving...' : 'Save preferences'}
              </button>
              <button
                onClick={handleDismissPopup}
                className="px-4 py-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg text-sm"
              >
                No thanks
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">DLI Anki Decks</h1>
          <div className="flex items-center gap-4">
            <a href="/dashboard" className="text-blue-600 hover:text-blue-800">My Dashboard</a>
            <a href="/admin" className="text-blue-600 hover:text-blue-800">Admin</a>
            <button onClick={() => setShowNotifPopup(true)} className="text-sm text-gray-500 hover:text-blue-600" title="Notification settings">🔔</button>
            <span className="text-sm text-gray-600">{user?.email}</span>
            <button onClick={handleLogout} className="text-sm text-blue-600 hover:text-blue-800">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Available Decks</h2>
          <p className="text-gray-700">Enhanced Anki decks for DLI Mandarin students</p>
        </div>

        {decks.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">No decks available yet. Check back soon!</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {decks.map((deck) => (
              <div key={deck.id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">{deck.name}</h3>
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">{deck.category}</span>
                </div>
                <p className="text-gray-700 text-sm mb-4">{deck.description || 'No description available'}</p>
                <div className="flex justify-between items-center text-sm text-gray-600 mb-4">
                  <span>Version {deck.current_version}</span>
                  <span>{deck.download_count} downloads</span>
                </div>
                <button
                  onClick={() => handleDownload(deck.id, deck.name, deck.current_version, deck.file_url)}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition-colors"
                >
                  Download
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-12 text-center text-gray-600">
          <p className="text-sm">
            Found a bug?{' '}
            <a href="/report-bug" className="text-blue-600 hover:text-blue-800">Report it here</a>
          </p>
        </div>
      </main>
    </div>
  )
}