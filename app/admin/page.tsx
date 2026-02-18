'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/app/utils/supabase'
import { useRouter } from 'next/navigation'

interface Deck {
  id: string
  name: string
  description: string
  current_version: string
}

export default function AdminPage() {
  const [user, setUser] = useState<any>(null)
  const [decks, setDecks] = useState<Deck[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [uploadProgress, setUploadProgress] = useState('')
  const router = useRouter()

  const [newDeckName, setNewDeckName] = useState('')
  const [newDeckDescription, setNewDeckDescription] = useState('')
  const [newDeckCategory, setNewDeckCategory] = useState('Core')
  const [newDeckVersion, setNewDeckVersion] = useState('1.0.0')
  const [newDeckFile, setNewDeckFile] = useState<File | null>(null)

  const [selectedDeck, setSelectedDeck] = useState('')
  const [updateVersion, setUpdateVersion] = useState('')
  const [updateChangelog, setUpdateChangelog] = useState('')
  const [updateFile, setUpdateFile] = useState<File | null>(null)

  useEffect(() => {
    checkUser()
    fetchDecks()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/auth/login')
    } else {
      setUser(user)
    }
  }

  const fetchDecks = async () => {
    const { data } = await supabase
      .from('decks')
      .select('id, name, description, current_version')
      .order('name')
    if (data) setDecks(data)
  }

  // Upload any file to Cloudflare R2 via presigned URL
  // File goes directly from browser to Cloudflare — Vercel never touches it
  const uploadToR2 = async (file: File, deckName: string): Promise<string> => {
    setUploadProgress(`☁️ Preparing upload for ${(file.size / 1024 / 1024).toFixed(1)}MB file...`)

    // Step 1: Ask our server for a presigned upload URL
    const res = await fetch('/api/r2-upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: file.name,
        deckName,
        contentType: 'application/octet-stream',
      }),
    })

    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || 'Failed to get upload URL')
    }

    const { presignedUrl, publicUrl } = await res.json()

    // Step 2: Upload directly from browser to Cloudflare R2
    setUploadProgress(`📦 Uploading to Cloudflare R2...`)

    const uploadRes = await fetch(presignedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: file,
    })

    if (!uploadRes.ok) {
      throw new Error(`Upload failed with status ${uploadRes.status}`)
    }

    setUploadProgress('✅ Upload complete!')
    return publicUrl
  }

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDeckFile) {
      setMessage('Please select a file')
      return
    }

    setLoading(true)
    setMessage('')
    setUploadProgress('')

    try {
      const fileUrl = await uploadToR2(newDeckFile, newDeckName)

      const { error: dbError } = await supabase.from('decks').insert({
        name: newDeckName,
        description: newDeckDescription,
        category: newDeckCategory,
        current_version: newDeckVersion,
        file_url: fileUrl,
      })

      if (dbError) throw dbError

      setMessage('✅ Deck created successfully!')
      setNewDeckName('')
      setNewDeckDescription('')
      setNewDeckVersion('1.0.0')
      setNewDeckFile(null)
      setUploadProgress('')
      const fileInput = document.querySelector('#new-deck-file') as HTMLInputElement
      if (fileInput) fileInput.value = ''

      fetchDecks()
    } catch (error: any) {
      setMessage(`❌ Error: ${error.message}`)
      setUploadProgress('')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateDeck = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDeck || !updateFile) {
      setMessage('Please select a deck and file')
      return
    }

    setLoading(true)
    setMessage('')
    setUploadProgress('')

    try {
      const selectedDeckData = decks.find((d) => d.id === selectedDeck)
      const deckName = selectedDeckData?.name || 'deck'

      const fileUrl = await uploadToR2(updateFile, deckName)

      const { error: updateError } = await supabase
        .from('decks')
        .update({
          current_version: updateVersion,
          file_url: fileUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedDeck)

      if (updateError) throw updateError

      const { error: versionError } = await supabase.from('deck_versions').insert({
        deck_id: selectedDeck,
        version: updateVersion,
        changelog: updateChangelog,
        file_url: fileUrl,
      })

      if (versionError) throw versionError

      setMessage('✅ Deck updated successfully! Email notifications will be sent to subscribers.')
      setSelectedDeck('')
      setUpdateVersion('')
      setUpdateChangelog('')
      setUpdateFile(null)
      setUploadProgress('')
      const fileInputs = document.querySelectorAll('input[type="file"]')
      fileInputs.forEach((input) => {
        (input as HTMLInputElement).value = ''
      })

      fetchDecks()
    } catch (error: any) {
      setMessage(`❌ Error: ${error.message}`)
      setUploadProgress('')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteDeck = async (deckId: string, deckName: string) => {
    if (!confirm(`Are you sure you want to delete "${deckName}"? This cannot be undone.`)) return

    setLoading(true)
    setMessage('')

    try {
      const { error } = await supabase.from('decks').delete().eq('id', deckId)
      if (error) throw error
      setDecks(decks.filter((d) => d.id !== deckId))
      setMessage(`✅ Deleted "${deckName}" successfully!`)
    } catch (error: any) {
      setMessage(`❌ Error: ${error.message}`)
      fetchDecks()
    } finally {
      setLoading(false)
    }
  }

  const handleEditName = async (deckId: string, currentName: string) => {
    const newName = prompt('Enter new deck name:', currentName)
    if (!newName || newName === currentName) return

    setLoading(true)
    try {
      const { error } = await supabase.from('decks').update({ name: newName }).eq('id', deckId)
      if (error) throw error
      setMessage('✅ Deck name updated!')
      fetchDecks()
    } catch (error: any) {
      setMessage(`❌ Error: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleEditDescription = async (deckId: string, currentDesc: string) => {
    const newDesc = prompt('Enter new description:', currentDesc || '')
    if (newDesc === null || newDesc === currentDesc) return

    setLoading(true)
    try {
      const { error } = await supabase
        .from('decks')
        .update({ description: newDesc })
        .eq('id', deckId)
      if (error) throw error
      setMessage('✅ Description updated!')
      fetchDecks()
    } catch (error: any) {
      setMessage(`❌ Error: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
          <div className="flex gap-4">
            <a href="/decks" className="text-blue-600 hover:text-blue-800">View Decks</a>
            <span className="text-gray-600">{user?.email}</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {message && (
          <div className={`mb-6 p-4 rounded ${message.includes('❌') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}

        {/* Create New Deck */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Create New Deck</h2>
          <form onSubmit={handleCreateDeck} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Deck Name</label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border rounded text-gray-900"
                value={newDeckName}
                onChange={(e) => setNewDeckName(e.target.value)}
                placeholder="e.g., Radicals by Frequency"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Description</label>
              <textarea
                className="w-full px-3 py-2 border rounded text-gray-900"
                rows={3}
                value={newDeckDescription}
                onChange={(e) => setNewDeckDescription(e.target.value)}
                placeholder="Brief description of the deck"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Category</label>
                <select
                  className="w-full px-3 py-2 border rounded text-gray-900"
                  value={newDeckCategory}
                  onChange={(e) => setNewDeckCategory(e.target.value)}
                >
                  <option value="Core">Core</option>
                  <option value="Supplemental">Supplemental</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Version</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border rounded text-gray-900"
                  value={newDeckVersion}
                  onChange={(e) => setNewDeckVersion(e.target.value)}
                  placeholder="1.0.0"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">
                Deck File (.apkg) — any size welcome 🎉
              </label>
              <input
                id="new-deck-file"
                type="file"
                accept=".apkg"
                required
                className="w-full text-gray-900"
                onChange={(e) => setNewDeckFile(e.target.files?.[0] || null)}
              />
              {newDeckFile && (
                <p className="text-xs text-gray-500 mt-1">
                  📁 {(newDeckFile.size / 1024 / 1024).toFixed(1)}MB — will upload to Cloudflare R2
                </p>
              )}
            </div>

            {uploadProgress && (
              <p className="text-sm text-blue-700 bg-blue-50 px-3 py-2 rounded">{uploadProgress}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Deck'}
            </button>
          </form>
        </div>

        {/* Update Existing Deck */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Update Existing Deck</h2>
          <form onSubmit={handleUpdateDeck} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Select Deck</label>
              <select
                required
                className="w-full px-3 py-2 border rounded text-gray-900"
                value={selectedDeck}
                onChange={(e) => setSelectedDeck(e.target.value)}
              >
                <option value="">Choose a deck...</option>
                {decks.map((deck) => (
                  <option key={deck.id} value={deck.id}>
                    {deck.name} (current: v{deck.current_version})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">New Version</label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border rounded text-gray-900"
                value={updateVersion}
                onChange={(e) => setUpdateVersion(e.target.value)}
                placeholder="2.0.0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Changelog</label>
              <textarea
                required
                className="w-full px-3 py-2 border rounded text-gray-900"
                rows={3}
                value={updateChangelog}
                onChange={(e) => setUpdateChangelog(e.target.value)}
                placeholder="What changed in this version?"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">
                Updated Deck File (.apkg) — any size welcome 🎉
              </label>
              <input
                id="update-deck-file"
                type="file"
                accept=".apkg"
                required
                className="w-full text-gray-900"
                onChange={(e) => setUpdateFile(e.target.files?.[0] || null)}
              />
              {updateFile && (
                <p className="text-xs text-gray-500 mt-1">
                  📁 {(updateFile.size / 1024 / 1024).toFixed(1)}MB — will upload to Cloudflare R2
                </p>
              )}
            </div>

            {uploadProgress && (
              <p className="text-sm text-blue-700 bg-blue-50 px-3 py-2 rounded">{uploadProgress}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Update Deck'}
            </button>
          </form>
        </div>

        {/* Manage Existing Decks */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Manage Existing Decks</h2>
          <div className="space-y-3">
            {decks.length === 0 ? (
              <p className="text-gray-600 text-center py-4">No decks yet. Create one above!</p>
            ) : (
              decks.map((deck) => (
                <div key={deck.id} className="border rounded p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{deck.name}</h3>
                      <p className="text-sm text-gray-600">v{deck.current_version}</p>
                      {deck.description && (
                        <p className="text-sm text-gray-700 mt-1">{deck.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleEditName(deck.id, deck.name)}
                      className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                      disabled={loading}
                    >
                      Edit Name
                    </button>
                    <button
                      onClick={() => handleEditDescription(deck.id, deck.description || '')}
                      className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                      disabled={loading}
                    >
                      Edit Description
                    </button>
                    <button
                      onClick={() => handleDeleteDeck(deck.id, deck.name)}
                      className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                      disabled={loading}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  )
}